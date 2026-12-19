import {
  CancelledEventRecord,
  ChangeLogEntry,
  ConstraintAudit,
  FestivalEvent,
  LocationRef,
  ScheduledEvent,
  SlotVolunteerSummary,
  SolverInput,
  SolverOutput,
  TimeSlot,
  Venue,
} from "./types";

interface Placement {
  event: FestivalEvent;
  venue: Venue;
  slot: TimeSlot;
  locked: boolean;
  swappedReason?: string;
  budgetMoveReason?: string;
}

function formatINR(amount: number): string {
  return "₹" + amount.toLocaleString("en-IN");
}

function toLocationRef(venue: Venue, slot: TimeSlot): LocationRef {
  return {
    venue_id: venue.id,
    venue_name: venue.name,
    venue_code: venue.code,
    slot_id: slot.id,
    slot_label: slot.label,
  };
}

export function solveFestivalSchedule(input: SolverInput): SolverOutput {
  const disruptions = input.disruptions ?? {};
  const effectiveBudget =
    typeof disruptions.revised_budget === "number"
      ? disruptions.revised_budget
      : input.budget;
  const closedVenues = new Set(disruptions.closed_venue_ids ?? []);
  const cancelledIds = new Set(disruptions.cancelled_event_ids ?? []);
  const cancelledSpeakers = new Set(
    (disruptions.cancelled_speakers ?? []).map((s) => s.trim().toLowerCase())
  );
  const currentSlotOrder = disruptions.current_slot_order ?? 1;

  const slotsById = new Map<string, TimeSlot>();
  for (const s of input.slots) slotsById.set(s.id, s);

  const venuesById = new Map<string, Venue>();
  for (const v of input.venues) venuesById.set(v.id, v);

  const sortedSlots = [...input.slots].sort((a, b) => a.order - b.order);
  const venuesByCapAsc = [...input.venues].sort(
    (a, b) => a.capacity - b.capacity || a.cost - b.cost
  );

  // Baseline reference for change_log diffing
  const prevScheduleMap = new Map<
    string,
    { venue_id: string; slot_id: string }
  >();
  if (input.previous_schedule && input.previous_schedule.length > 0) {
    for (const item of input.previous_schedule) {
      prevScheduleMap.set(item.event_id, {
        venue_id: item.venue_id,
        slot_id: item.slot_id,
      });
    }
  } else {
    for (const ev of input.events) {
      prevScheduleMap.set(ev.id, {
        venue_id: ev.preferred_venue_id,
        slot_id: ev.preferred_slot_id,
      });
    }
  }

  // Occupancy key: `${venue_id}::${slot_id}`
  const occupied = new Map<string, Placement>();
  const slotVolunteers = new Map<string, number>();
  for (const s of input.slots) slotVolunteers.set(s.id, 0);

  const placements: Placement[] = [];
  const cancelledRecords: CancelledEventRecord[] = [];
  const cancelReasonMap = new Map<string, string>();

  const occKey = (venueId: string, slotId: string) => `${venueId}::${slotId}`;

  const placeEvent = (p: Placement) => {
    occupied.set(occKey(p.venue.id, p.slot.id), p);
    slotVolunteers.set(
      p.slot.id,
      (slotVolunteers.get(p.slot.id) ?? 0) + p.event.volunteers_required
    );
    placements.push(p);
  };

  const unplaceEvent = (p: Placement) => {
    occupied.delete(occKey(p.venue.id, p.slot.id));
    slotVolunteers.set(
      p.slot.id,
      (slotVolunteers.get(p.slot.id) ?? 0) - p.event.volunteers_required
    );
    const idx = placements.indexOf(p);
    if (idx !== -1) placements.splice(idx, 1);
  };

  const canPlace = (ev: FestivalEvent, venue: Venue, slot: TimeSlot): boolean => {
    if (closedVenues.has(venue.id)) return false;
    if (venue.capacity < ev.attendance) return false;
    if (occupied.has(occKey(venue.id, slot.id))) return false;
    const usedVols = slotVolunteers.get(slot.id) ?? 0;
    const limit = Math.min(slot.volunteerLimit, input.total_volunteers);
    if (usedVols + ev.volunteers_required > limit) return false;
    return true;
  };

  // Phase A: Lock completed events strictly in their original/previous slot & venue
  const upcomingEvents: FestivalEvent[] = [];
  for (const ev of input.events) {
    const prefSlot = slotsById.get(ev.preferred_slot_id) ?? sortedSlots[0];
    const isCompleted =
      ev.status === "completed" || prefSlot.order < currentSlotOrder;

    if (isCompleted) {
      const prev = prevScheduleMap.get(ev.id);
      const lockedVenue =
        venuesById.get(prev?.venue_id ?? ev.preferred_venue_id) ??
        input.venues[0];
      const lockedSlot =
        slotsById.get(prev?.slot_id ?? ev.preferred_slot_id) ?? sortedSlots[0];
      placeEvent({
        event: ev,
        venue: lockedVenue,
        slot: lockedSlot,
        locked: true,
      });
    } else {
      upcomingEvents.push(ev);
    }
  }

  // Phase B: Filter explicitly cancelled events (e.g. speaker withdrawal)
  const schedulableUpcoming: FestivalEvent[] = [];
  for (const ev of upcomingEvents) {
    const speakerCancelled =
      ev.speaker_name &&
      cancelledSpeakers.has(ev.speaker_name.trim().toLowerCase());
    if (cancelledIds.has(ev.id) || speakerCancelled) {
      const origVenue =
        venuesById.get(ev.preferred_venue_id) ?? input.venues[0];
      const origSlot =
        slotsById.get(ev.preferred_slot_id) ?? sortedSlots[0];
      const reason = speakerCancelled
        ? `Keynote speaker "${ev.speaker_name}" cancelled; event withdrawn and ${ev.volunteers_required} volunteers + ${formatINR(ev.production_cost + origVenue.cost)} released.`
        : `Event cancelled by Crisis Control; ${ev.volunteers_required} volunteers + ${formatINR(ev.production_cost + origVenue.cost)} released.`;
      cancelReasonMap.set(ev.id, reason);
      cancelledRecords.push({
        event_id: ev.id,
        event_name: ev.name,
        category: ev.category,
        attendance: ev.attendance,
        volunteers_required: ev.volunteers_required,
        priority: ev.priority,
        estimated_cost: ev.production_cost + origVenue.cost,
        original_venue_id: origVenue.id,
        original_venue_name: origVenue.name,
        original_slot_id: origSlot.id,
        original_slot_label: origSlot.label,
        reason,
      });
    } else {
      schedulableUpcoming.push(ev);
    }
  }

  // Phase C: Schedule upcoming events (Priority DESC, Attendance DESC)
  // First pass: place events whose preferred/previous venue & slot are still valid
  // so that smart swaps can see all existing occupants clearly.
  const orderedUpcoming = [...schedulableUpcoming].sort(
    (a, b) =>
      b.priority - a.priority ||
      b.attendance - a.attendance ||
      a.id.localeCompare(b.id)
  );

  const displacedEvents: FestivalEvent[] = [];
  for (const ev of orderedUpcoming) {
    const prev = prevScheduleMap.get(ev.id);
    const targetVenue = venuesById.get(prev?.venue_id ?? ev.preferred_venue_id);
    const targetSlot = slotsById.get(prev?.slot_id ?? ev.preferred_slot_id);
    if (
      targetVenue &&
      targetSlot &&
      targetSlot.order >= currentSlotOrder &&
      canPlace(ev, targetVenue, targetSlot)
    ) {
      placeEvent({
        event: ev,
        venue: targetVenue,
        slot: targetSlot,
        locked: false,
      });
    } else {
      displacedEvents.push(ev);
    }
  }

  // Second pass: place displaced events via direct open room OR Smart Multi-Event Swap
  const trySmartSwapInSlot = (
    ev: FestivalEvent,
    targetSlot: TimeSlot
  ): boolean => {
    const usedVols = slotVolunteers.get(targetSlot.id) ?? 0;
    const limit = Math.min(targetSlot.volunteerLimit, input.total_volunteers);
    if (usedVols + ev.volunteers_required > limit) return false;

    // Look for an upcoming occupant B in targetSlot whose venue V_b can fit ev
    const candidatesInSlot = placements
      .filter(
        (p) =>
          !p.locked &&
          p.slot.id === targetSlot.id &&
          !closedVenues.has(p.venue.id) &&
          p.venue.capacity >= ev.attendance
      )
      .sort(
        (a, b) =>
          a.venue.capacity - b.venue.capacity ||
          a.event.priority - b.event.priority
      );

    for (const occupant of candidatesInSlot) {
      // Can occupant.event move to an open smaller/other venue in the same slot?
      const openAlternative = venuesByCapAsc.find(
        (v) =>
          v.id !== occupant.venue.id &&
          !closedVenues.has(v.id) &&
          v.capacity >= occupant.event.attendance &&
          !occupied.has(occKey(v.id, targetSlot.id))
      );

      if (openAlternative) {
        const freedVenue = occupant.venue;
        const evPrev = prevScheduleMap.get(ev.id);
        const evOrigVenue = venuesById.get(
          evPrev?.venue_id ?? ev.preferred_venue_id
        );

        // Perform the Smart Swap!
        unplaceEvent(occupant);
        placeEvent({
          event: occupant.event,
          venue: openAlternative,
          slot: targetSlot,
          locked: false,
          swappedReason: `Smart Swap: Moved from ${freedVenue.name} (${freedVenue.capacity} seats) to ${openAlternative.name} (${openAlternative.capacity} seats) to make room for ${ev.name} (${ev.attendance} attendees, priority ${ev.priority}/10).`,
        });

        placeEvent({
          event: ev,
          venue: freedVenue,
          slot: targetSlot,
          locked: false,
          swappedReason: `Smart Swap: Relocated from ${evOrigVenue?.name ?? "closed venue"} into ${freedVenue.name} (${freedVenue.capacity} seats) after ${occupant.event.name} (${occupant.event.attendance} attendees) shifted to ${openAlternative.name} (${openAlternative.capacity} seats).`,
        });
        return true;
      }
    }
    return false;
  };

  for (const ev of displacedEvents) {
    const prev = prevScheduleMap.get(ev.id);
    const prefSlot =
      slotsById.get(prev?.slot_id ?? ev.preferred_slot_id) ?? sortedSlots[0];
    const upcomingSlots = sortedSlots.filter(
      (s) => s.order >= currentSlotOrder
    );

    let placed = false;

    // 1. Try open venue in the same preferred slot (smallest sufficient capacity)
    if (prefSlot.order >= currentSlotOrder) {
      const sameSlotVenue = venuesByCapAsc.find((v) =>
        canPlace(ev, v, prefSlot)
      );
      if (sameSlotVenue) {
        placeEvent({
          event: ev,
          venue: sameSlotVenue,
          slot: prefSlot,
          locked: false,
        });
        placed = true;
      }
    }

    // 2. Try Smart Swap in the same preferred slot
    if (!placed && prefSlot.order >= currentSlotOrder) {
      placed = trySmartSwapInSlot(ev, prefSlot);
    }

    // 3. Try open venue in any other upcoming slot
    if (!placed) {
      for (const s of upcomingSlots) {
        if (s.id === prefSlot.id) continue;
        const altVenue = venuesByCapAsc.find((v) => canPlace(ev, v, s));
        if (altVenue) {
          placeEvent({
            event: ev,
            venue: altVenue,
            slot: s,
            locked: false,
          });
          placed = true;
          break;
        }
      }
    }

    // 4. Try Smart Swap in any other upcoming slot
    if (!placed) {
      for (const s of upcomingSlots) {
        if (s.id === prefSlot.id) continue;
        if (trySmartSwapInSlot(ev, s)) {
          placed = true;
          break;
        }
      }
    }

    // 5. If still unplaceable, cancel with a precise constraint explanation
    if (!placed) {
      const origVenue =
        venuesById.get(prev?.venue_id ?? ev.preferred_venue_id) ??
        input.venues[0];
      const reason = closedVenues.has(origVenue.id)
        ? `${origVenue.name} closed; no open venue with capacity ≥ ${ev.attendance} available across remaining slots.`
        : `Insufficient capacity (needs ${ev.attendance} seats) or volunteer shift cap (${input.total_volunteers}) reached.`;
      cancelReasonMap.set(ev.id, reason);
      cancelledRecords.push({
        event_id: ev.id,
        event_name: ev.name,
        category: ev.category,
        attendance: ev.attendance,
        volunteers_required: ev.volunteers_required,
        priority: ev.priority,
        estimated_cost: ev.production_cost + origVenue.cost,
        original_venue_id: origVenue.id,
        original_venue_name: origVenue.name,
        original_slot_id: prefSlot.id,
        original_slot_label: prefSlot.label,
        reason,
      });
    }
  }

  // Phase D: Budget & Priority Pruning (total_spend <= effectiveBudget)
  const computeTotalSpend = () =>
    placements.reduce(
      (sum, p) => sum + p.event.production_cost + p.venue.cost,
      0
    );

  let currentSpend = computeTotalSpend();
  while (currentSpend > effectiveBudget) {
    // First try relocating an upcoming event to a cheaper open venue in its slot
    let bestCheaperMove: {
      placement: Placement;
      newVenue: Venue;
      savings: number;
    } | null = null;

    const upcomingPlacements = placements
      .filter((p) => !p.locked)
      .sort(
        (a, b) =>
          a.event.priority - b.event.priority ||
          b.venue.cost - a.venue.cost
      );

    for (const p of upcomingPlacements) {
      for (const v of venuesByCapAsc) {
        if (
          v.id !== p.venue.id &&
          !closedVenues.has(v.id) &&
          v.capacity >= p.event.attendance &&
          !occupied.has(occKey(v.id, p.slot.id)) &&
          v.cost < p.venue.cost
        ) {
          const savings = p.venue.cost - v.cost;
          if (!bestCheaperMove || savings > bestCheaperMove.savings) {
            bestCheaperMove = { placement: p, newVenue: v, savings };
          }
        }
      }
    }

    if (bestCheaperMove) {
      const { placement, newVenue, savings } = bestCheaperMove;
      const oldVenue = placement.venue;
      unplaceEvent(placement);
      placeEvent({
        event: placement.event,
        venue: newVenue,
        slot: placement.slot,
        locked: false,
        budgetMoveReason: `Relocated from ${oldVenue.name} (${formatINR(oldVenue.cost)}) to ${newVenue.name} (${formatINR(newVenue.cost)}, cap ${newVenue.capacity}) saving ${formatINR(savings)} under ${formatINR(effectiveBudget)} budget.`,
      });
      currentSpend = computeTotalSpend();
      continue;
    }

    // Otherwise, prune lowest-priority, highest-cost upcoming event
    const pruneCandidates = placements
      .filter((p) => !p.locked)
      .sort((a, b) => {
        if (a.event.priority !== b.event.priority) {
          return a.event.priority - b.event.priority;
        }
        const costA = a.event.production_cost + a.venue.cost;
        const costB = b.event.production_cost + b.venue.cost;
        if (costB !== costA) return costB - costA;
        return b.event.id.localeCompare(a.event.id);
      });

    if (pruneCandidates.length === 0) {
      // Only locked events remain; cannot prune further
      break;
    }

    const victim = pruneCandidates[0];
    const victimCost = victim.event.production_cost + victim.venue.cost;
    unplaceEvent(victim);
    currentSpend = computeTotalSpend();

    const reason = `Cancelled under ${formatINR(effectiveBudget)} budget cap: lowest-priority (${victim.event.priority}/10) high-cost event saving ${formatINR(victimCost)}.`;
    cancelReasonMap.set(victim.event.id, reason);
    cancelledRecords.push({
      event_id: victim.event.id,
      event_name: victim.event.name,
      category: victim.event.category,
      attendance: victim.event.attendance,
      volunteers_required: victim.event.volunteers_required,
      priority: victim.event.priority,
      estimated_cost: victimCost,
      original_venue_id: victim.venue.id,
      original_venue_name: victim.venue.name,
      original_slot_id: victim.slot.id,
      original_slot_label: victim.slot.label,
      reason,
    });
  }

  // Phase E: Build final schedule, change_log, volunteer_breakdown, and audit
  const changeLog: ChangeLogEntry[] = [];

  const finalSchedule: ScheduledEvent[] = placements
    .map((p) => {
      const prev = prevScheduleMap.get(p.event.id);
      const origVenueId = prev?.venue_id ?? p.event.preferred_venue_id;
      const origSlotId = prev?.slot_id ?? p.event.preferred_slot_id;
      const origVenue = venuesById.get(origVenueId) ?? p.venue;
      const origSlot = slotsById.get(origSlotId) ?? p.slot;

      const locationChanged =
        p.venue.id !== origVenueId || p.slot.id !== origSlotId;

      let scheduleStatus: ScheduledEvent["schedule_status"] = "unchanged";
      let note: string | undefined;

      if (p.locked) {
        scheduleStatus = "locked";
      } else if (p.swappedReason) {
        scheduleStatus = "swapped";
        note = p.swappedReason;
      } else if (locationChanged) {
        scheduleStatus = "moved";
        if (p.budgetMoveReason) {
          note = p.budgetMoveReason;
        } else if (closedVenues.has(origVenueId)) {
          note = `Moved from closed ${origVenue.name} to ${p.venue.name} (cap ${p.venue.capacity} ≥ ${p.event.attendance} attendees).`;
        } else {
          note = `Moved from ${origVenue.name} (${origSlot.label}) to ${p.venue.name} (${p.slot.label}).`;
        }
      }

      if (!p.locked && locationChanged) {
        changeLog.push({
          id: `chg-${p.event.id}`,
          event_id: p.event.id,
          event_name: p.event.name,
          action: p.swappedReason ? "swapped" : "moved",
          from: toLocationRef(origVenue, origSlot),
          to: toLocationRef(p.venue, p.slot),
          reason:
            note ??
            `Reassigned from ${origVenue.name} to ${p.venue.name} in ${p.slot.label}.`,
        });
      }

      const venueCost = p.venue.cost;
      const totalCost = p.event.production_cost + venueCost;

      return {
        event_id: p.event.id,
        event_name: p.event.name,
        category: p.event.category,
        attendance: p.event.attendance,
        volunteers_required: p.event.volunteers_required,
        priority: p.event.priority,
        production_cost: p.event.production_cost,
        venue_cost: venueCost,
        total_cost: totalCost,
        venue_id: p.venue.id,
        venue_name: p.venue.name,
        venue_code: p.venue.code,
        venue_capacity: p.venue.capacity,
        slot_id: p.slot.id,
        slot_label: p.slot.label,
        slot_order: p.slot.order,
        schedule_status: scheduleStatus,
        lifecycle_status: (p.locked ? "completed" : "upcoming") as "completed" | "upcoming",
        speaker_name: p.event.speaker_name,
        note,
      };
    })
    .sort(
      (a, b) =>
        a.slot_order - b.slot_order || a.event_id.localeCompare(b.event_id)
    );

  for (const c of cancelledRecords) {
    const origVenue = venuesById.get(c.original_venue_id) ?? input.venues[0];
    const origSlot = slotsById.get(c.original_slot_id) ?? sortedSlots[0];
    changeLog.push({
      id: `chg-${c.event_id}`,
      event_id: c.event_id,
      event_name: c.event_name,
      action: "cancelled",
      from: toLocationRef(origVenue, origSlot),
      to: null,
      reason: c.reason,
    });
  }

  // Zero-drift totals computed strictly from finalSchedule
  const totalSpend = finalSchedule.reduce((sum, s) => sum + s.total_cost, 0);
  const remainingFunds = effectiveBudget - totalSpend;

  const volunteerBreakdown: SlotVolunteerSummary[] = sortedSlots.map((slot) => {
    const deployed = finalSchedule
      .filter((s) => s.slot_id === slot.id)
      .reduce((sum, s) => sum + s.volunteers_required, 0);
    const limit = Math.min(slot.volunteerLimit, input.total_volunteers);
    return {
      slot_id: slot.id,
      slot_label: slot.label,
      time_range: slot.timeRange,
      deployed_volunteers: deployed,
      volunteer_limit: limit,
      unassigned_volunteers: Math.max(0, limit - deployed),
    };
  });

  const peakDeployed = volunteerBreakdown.reduce(
    (max, v) => Math.max(max, v.deployed_volunteers),
    0
  );
  const unassignedVolunteers = Math.max(
    0,
    input.total_volunteers - peakDeployed
  );

  // Independent Constraint Audit over finalSchedule
  let capacityViolations = 0;
  let doubleBookings = 0;
  let volunteerOverflows = 0;
  let lockedViolations = 0;
  const seenCells = new Set<string>();

  for (const item of finalSchedule) {
    if (item.attendance > item.venue_capacity) capacityViolations++;
    const cell = `${item.venue_id}::${item.slot_id}`;
    if (seenCells.has(cell)) doubleBookings++;
    seenCells.add(cell);
    if (closedVenues.has(item.venue_id) && item.schedule_status !== "locked") {
      capacityViolations++;
    }
    if (item.schedule_status === "locked") {
      const prev = prevScheduleMap.get(item.event_id);
      if (
        prev &&
        (prev.venue_id !== item.venue_id || prev.slot_id !== item.slot_id)
      ) {
        lockedViolations++;
      }
    }
  }

  for (const vb of volunteerBreakdown) {
    if (vb.deployed_volunteers > vb.volunteer_limit) {
      volunteerOverflows++;
    }
  }

  const budgetExceeded = totalSpend > effectiveBudget;
  const totalConflicts =
    capacityViolations +
    doubleBookings +
    volunteerOverflows +
    lockedViolations +
    (budgetExceeded ? 1 : 0);

  const constraintAudit: ConstraintAudit = {
    feasible: totalConflicts === 0,
    conflicts: totalConflicts,
    capacity_violations: capacityViolations,
    double_bookings: doubleBookings,
    volunteer_overflows: volunteerOverflows,
    budget_exceeded: budgetExceeded,
    locked_violations: lockedViolations,
  };

  return {
    festival_name: "UTSAV ’26",
    scenario_label:
      disruptions.scenario_label ?? "Live Festival Schedule",
    budget: effectiveBudget,
    total_spend: totalSpend,
    remaining_funds: remainingFunds,
    total_volunteers: input.total_volunteers,
    peak_deployed_volunteers: peakDeployed,
    unassigned_volunteers: unassignedVolunteers,
    events_running: finalSchedule.length,
    events_total: input.events.length,
    events_cancelled: cancelledRecords.length,
    closed_venue_ids: Array.from(closedVenues),
    schedule: finalSchedule,
    cancelled_events: cancelledRecords,
    change_log: changeLog,
    volunteer_breakdown: volunteerBreakdown,
    constraint_audit: constraintAudit,
  };
}
