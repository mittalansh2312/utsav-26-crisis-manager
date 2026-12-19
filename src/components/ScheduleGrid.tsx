"use client";

import React, { useCallback } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Landmark,
  Lock,
  MoveRight,
  UserCheck,
  Users,
} from "lucide-react";
import {
  CancelledEventRecord,
  ScheduledEvent,
  SlotVolunteerSummary,
  TimeSlot,
  Venue,
} from "@/lib/types";
import {
  CATEGORY_THEME,
  CategoryPill,
  DISPLAY,
  DuotoneMedallion,
  MONO,
  TRACK_ORDER,
  compactINR,
  formatINR,
  withAlpha,
} from "./festivalTheme";

interface ScheduleGridProps {
  venues: Venue[];
  slots: TimeSlot[];
  schedule: ScheduledEvent[];
  cancelledEvents: CancelledEventRecord[];
  closedVenueIds: string[];
  volunteerBreakdown: SlotVolunteerSummary[];
}

const VENUE_TINTS: [string, string][] = [
  ["#FFB703", "#FB5607"],
  ["#F72585", "#A78BFA"],
  ["#00BBF9", "#10B981"],
  ["#A78BFA", "#F72585"],
  ["#10B981", "#FFB703"],
  ["#FB5607", "#F72585"],
  ["#00BBF9", "#A78BFA"],
  ["#FFB703", "#10B981"],
  ["#F72585", "#FB5607"],
  ["#10B981", "#00BBF9"],
];

const SLOT_TINTS: [string, string][] = [
  ["#00BBF9", "#10B981"],
  ["#FFB703", "#FB5607"],
  ["#F72585", "#A78BFA"],
  ["#10B981", "#FFB703"],
  ["#A78BFA", "#00BBF9"],
  ["#FB5607", "#F72585"],
];

function StatusTag({ kind }: { kind: "locked" | "moved" | "swapped" }) {
  if (kind === "locked") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#7C9CFF]/60 bg-[#7C9CFF]/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#B8C8FF] shadow-[0_0_12px_rgba(124,156,255,0.45)]">
        <Lock className="h-2.5 w-2.5" /> Locked
      </span>
    );
  }
  if (kind === "swapped") {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#FFB703]/70 bg-gradient-to-r from-[#FFB703]/30 to-[#F72585]/25 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#FFD166] shadow-[0_0_14px_rgba(255,183,3,0.55)]">
        ⚡ Smart Swap
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#FB5607]/70 bg-[#FB5607]/22 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#FFA66B] shadow-[0_0_12px_rgba(251,86,7,0.5)]">
      <MoveRight className="h-2.5 w-2.5" /> Moved
    </span>
  );
}

export function ScheduleGrid({
  venues,
  slots,
  schedule,
  cancelledEvents,
  closedVenueIds,
  volunteerBreakdown,
}: ScheduleGridProps) {
  const closedSet = new Set(closedVenueIds);
  const sortedSlots = [...slots].sort((a, b) => a.order - b.order);

  const cellMap = new Map<string, ScheduledEvent>();
  for (const item of schedule) {
    cellMap.set(`${item.venue_id}::${item.slot_id}`, item);
  }

  const volMap = new Map<string, SlotVolunteerSummary>();
  for (const vb of volunteerBreakdown) {
    volMap.set(vb.slot_id, vb);
  }

  // Cursor-tracking diya edge-glow: delegated so every [data-glow] cell and header lights up
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as Element | null;
      const el = target?.closest<HTMLElement>("[data-glow]") ?? null;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mouse-x", `${Math.round(e.clientX - rect.left)}px`);
      el.style.setProperty("--mouse-y", `${Math.round(e.clientY - rect.top)}px`);
    },
    []
  );

  return (
    <div
      className="min-w-0 max-w-full space-y-5"
      data-glow-local=""
      onMouseMove={handleMouseMove}
    >
      {/* Venue x Time Slot Matrix */}
      <div className="overflow-hidden rounded-2xl border border-[#FAF6F0]/[0.08] border-t-white/25 bg-[#1E1431]/85 shadow-[0_16px_50px_rgba(10,5,20,0.6)] backdrop-blur-xl">
        <div
          className="border-b border-white/10 px-4 py-3.5"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 70% 120% at 10% 0%, rgba(255,183,3,0.14), transparent 60%), radial-gradient(ellipse 60% 120% at 95% 0%, rgba(247,37,133,0.14), transparent 60%)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <DuotoneMedallion icon={LayoutGrid} from="#A78BFA" to="#F72585" size="md" />
              <div>
                <h2
                  className={`${DISPLAY} text-sm font-bold uppercase tracking-wide text-[#FAF6F0]`}
                >
                  {venues.length} × {sortedSlots.length} Venue × Time Slot Schedule
                  Matrix
                </h2>
                <p className="text-xs text-[#C9BEDA]">
                  {venues.length} Campus Venues • {sortedSlots.length} Festival
                  Slots • Zero Double-Bookings
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7C9CFF]/45 bg-[#7C9CFF]/15 px-2.5 py-0.5 text-[#B8C8FF]">
                <Lock className="h-3 w-3" /> Locked (Completed)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB703]/55 bg-[#FFB703]/15 px-2.5 py-0.5 text-[#FFD166]">
                <ArrowLeftRight className="h-3 w-3" /> Moved / Smart Swap
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/40 bg-[#10B981]/12 px-2.5 py-0.5 text-[#34D399]">
                <CheckCircle2 className="h-3 w-3" /> Running
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF4D6D]/50 bg-[#FF4D6D]/15 px-2.5 py-0.5 text-[#FF8FA3]">
                <Ban className="h-3 w-3" /> Closed Venue
              </span>
            </div>
          </div>

          {/* Track color key */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9C8FAE]">
              Tracks
            </span>
            {TRACK_ORDER.map((cat) => (
              <CategoryPill key={cat} category={cat} size="sm" />
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="overflow-x-auto overscroll-x-contain scroll-smooth pb-1 [scrollbar-width:thin]">
            <table className="w-full min-w-[1080px] border-separate border-spacing-0 text-left">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 z-20 w-56 min-w-[14rem] border-b border-r border-white/10 bg-[#1A1230] px-3.5 py-3 text-[11px] font-bold uppercase tracking-wider text-[#DDD3E8] shadow-[6px_0_18px_-6px_rgba(10,5,20,0.8)]"
                  >
                    Venue (Cap / Cost)
                  </th>
                  {sortedSlots.map((slot, i) => {
                    const vb = volMap.get(slot.id);
                    const isCompletedSlot = slot.order === 0;
                    const [from, to] = isCompletedSlot
                      ? (["#7C9CFF", "#A78BFA"] as [string, string])
                      : SLOT_TINTS[i % SLOT_TINTS.length];
                    return (
                      <th
                        key={slot.id}
                        scope="col"
                        className="min-w-[190px] border-b border-r border-white/10 bg-[#1A1230]/90 px-3 py-2.5 last:border-r-0"
                      >
                        <div className="flex items-center gap-2">
                          <DuotoneMedallion
                            icon={isCompletedSlot ? Lock : Clock}
                            from={from}
                            to={to}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`${DISPLAY} truncate text-xs font-bold text-[#FAF6F0]`}
                              >
                                {slot.label}
                              </span>
                              {isCompletedSlot && (
                                <span className="inline-flex items-center gap-1 rounded bg-[#7C9CFF]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#B8C8FF]">
                                  DONE
                                </span>
                              )}
                            </div>
                            <div
                              className={`${MONO} mt-0.5 flex items-center justify-between text-[10px] font-normal text-[#C9BEDA]`}
                            >
                              <span>{slot.timeRange}</span>
                              {vb && (
                                <span className="text-[#34D399]">
                                  {vb.deployed_volunteers}/{vb.volunteer_limit} vols
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {venues.map((venue, vi) => {
                  const isClosed = closedSet.has(venue.id);
                  const [vFrom, vTo] = isClosed
                    ? (["#FF4D6D", "#FB5607"] as [string, string])
                    : VENUE_TINTS[vi % VENUE_TINTS.length];

                  return (
                    <tr key={venue.id}>
                      {/* Sticky venue header */}
                      <th
                        scope="row"
                        className="sticky left-0 z-10 border-b border-r border-white/10 bg-[#1A1230] p-2 align-top font-normal shadow-[6px_0_18px_-6px_rgba(10,5,20,0.8)]"
                      >
                        <div
                          data-glow
                          className={`glow-card relative overflow-hidden rounded-xl border border-t-white/25 p-2.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 ${
                            isClosed
                              ? "border-[#FF4D6D]/50"
                              : "border-white/10"
                          }`}
                          style={{
                            backgroundImage: `linear-gradient(150deg, ${withAlpha(vFrom, 0.2)}, rgba(30,20,49,0.9) 60%)`,
                          }}
                        >
                          {isClosed && (
                            <span
                              aria-hidden="true"
                              className="hazard-stripes pointer-events-none absolute inset-y-0 left-0 w-1.5"
                            />
                          )}
                          <div className="flex items-start gap-2.5 pl-1">
                            <DuotoneMedallion
                              icon={isClosed ? Ban : Landmark}
                              from={vFrom}
                              to={vTo}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <div
                                className={`${DISPLAY} truncate text-xs font-bold text-[#FAF6F0]`}
                              >
                                {venue.name}
                              </div>
                              <div
                                className={`${MONO} mt-0.5 text-[10px] text-[#C9BEDA]`}
                              >
                                {venue.code}
                              </div>
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-1">
                            <span
                              className={`${MONO} inline-flex items-center gap-1 rounded-md bg-black/25 px-1.5 py-0.5 text-[11px] text-[#FAF6F0]`}
                            >
                              <Users className="h-3 w-3" style={{ color: vFrom }} />
                              {venue.capacity}
                            </span>
                            <span
                              className={`${MONO} rounded-md bg-black/25 px-1.5 py-0.5 text-[11px] text-[#FFD166]`}
                            >
                              {formatINR(venue.cost)}
                            </span>
                          </div>
                          {isClosed && (
                            <span className="mt-2 ml-1 inline-flex items-center gap-1 rounded-full border border-[#FF4D6D] bg-[#FF4D6D]/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#FF8FA3] shadow-[0_0_16px_rgba(255,77,109,0.65)]">
                              <Ban className="h-2.5 w-2.5" /> Stage Closed
                            </span>
                          )}
                        </div>
                      </th>

                      {sortedSlots.map((slot) => {
                        const ev = cellMap.get(`${venue.id}::${slot.id}`);

                        if (!ev) {
                          return (
                            <td
                              key={slot.id}
                              className="border-b border-r border-white/[0.06] p-2 align-top last:border-r-0"
                            >
                              {isClosed && slot.order > 0 ? (
                                <div className="hazard-stripes relative flex min-h-[116px] items-center justify-center overflow-hidden rounded-xl border border-[#FF4D6D]/45">
                                  <span className="rounded-full bg-[#140D22]/85 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FF8FA3]">
                                    Barricaded
                                  </span>
                                </div>
                              ) : (
                                <div className="flex min-h-[116px] items-center justify-center rounded-xl border border-dashed border-white/12 bg-white/[0.02] text-[11px] text-[#9C8FAE]">
                                  Open Stage
                                </div>
                              )}
                            </td>
                          );
                        }

                        const theme = CATEGORY_THEME[ev.category];
                        const isLocked = ev.schedule_status === "locked";
                        const isSwapped = ev.schedule_status === "swapped";
                        const isMoved = ev.schedule_status === "moved";
                        const shifted = isSwapped || isMoved;

                        const borderColor = isLocked
                          ? withAlpha("#7C9CFF", 0.55)
                          : shifted
                          ? "#FFB703"
                          : withAlpha(theme.from, 0.4);

                        const tint = isLocked
                          ? "rgba(124,156,255,0.16)"
                          : withAlpha(theme.from, 0.18);

                        return (
                          <td
                            key={slot.id}
                            className="border-b border-r border-white/[0.06] p-2 align-top last:border-r-0"
                          >
                            <div
                              data-glow
                              title={`${theme.track} • ${ev.note ?? ev.event_name}`}
                              className="glow-card relative min-h-[116px] overflow-hidden rounded-xl border border-t-white/25 p-2.5 pl-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5"
                              style={{
                                borderColor,
                                backgroundImage: `linear-gradient(155deg, ${tint} 0%, rgba(30,20,49,0.92) 58%)`,
                                boxShadow: shifted
                                  ? "0 0 22px rgba(255,183,3,0.3)"
                                  : `0 6px 18px ${withAlpha(theme.from, 0.1)}`,
                              }}
                            >
                              {/* Category accent bars: left + top */}
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-y-0 left-0 w-1.5"
                                style={{
                                  background: `linear-gradient(180deg, ${theme.from}, ${theme.to})`,
                                }}
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
                                style={{
                                  background: `linear-gradient(90deg, ${theme.from}, ${theme.to})`,
                                }}
                              />

                              <div className="flex items-center justify-between gap-1.5">
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <DuotoneMedallion
                                    icon={theme.Icon}
                                    from={theme.from}
                                    to={theme.to}
                                    size="xs"
                                  />
                                  <span
                                    className={`${MONO} truncate text-[10px] font-bold text-[#C9BEDA]`}
                                  >
                                    {ev.event_id} • P{ev.priority}
                                  </span>
                                </span>
                                {isLocked && <StatusTag kind="locked" />}
                                {isSwapped && <StatusTag kind="swapped" />}
                                {isMoved && <StatusTag kind="moved" />}
                              </div>

                              <div
                                className={`${DISPLAY} mt-1.5 line-clamp-2 text-[13px] font-bold leading-snug text-[#FAF6F0]`}
                              >
                                {ev.event_name}
                              </div>

                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`${MONO} inline-flex items-center gap-1 rounded-md border border-white/10 bg-black/25 px-1.5 py-0.5 text-[11px] font-bold text-[#FAF6F0]`}
                                >
                                  <Users
                                    className="h-3 w-3"
                                    style={{ color: theme.from }}
                                  />
                                  {ev.attendance}/{ev.venue_capacity}
                                  <span className="text-[#9C8FAE]">•</span>
                                  {compactINR(ev.total_cost)}
                                </span>
                                <span
                                  className={`${MONO} inline-flex items-center gap-1 rounded-md border border-[#10B981]/30 bg-[#10B981]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#34D399]`}
                                >
                                  <UserCheck className="h-3 w-3" />
                                  {ev.volunteers_required} vols
                                </span>
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Scroll hint: content continues to the right */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#1E1431] to-transparent"
          />
        </div>
      </div>

      {/* Cancelled Events Drawer */}
      <div className="overflow-hidden rounded-2xl border border-[#FF4D6D]/25 border-t-white/25 bg-[#1E1431]/85 shadow-[0_12px_40px_rgba(10,5,20,0.5)] backdrop-blur-xl">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 60% 140% at 0% 0%, rgba(255,77,109,0.18), transparent 65%)",
          }}
        >
          <div className="flex items-center gap-3">
            <DuotoneMedallion icon={AlertTriangle} from="#FF4D6D" to="#FB5607" size="sm" />
            <h3 className={`${DISPLAY} text-sm font-bold text-[#FAF6F0]`}>
              Cancelled Events Drawer
            </h3>
            <span
              className={`${MONO} rounded-full border border-[#FF4D6D]/40 bg-[#FF4D6D]/20 px-2 py-0.5 text-xs font-bold text-[#FF8FA3]`}
            >
              {cancelledEvents.length}
            </span>
          </div>
          <span className="text-xs text-[#C9BEDA]">
            Every cancellation cites verified constraint &amp; rupee savings
          </span>
        </div>

        {cancelledEvents.length === 0 ? (
          <div className="px-4 py-5 text-center text-xs text-[#C9BEDA]">
            All {schedule.length} festival events are currently scheduled with
            zero cancellations.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
            {cancelledEvents.map((c) => {
              const theme = CATEGORY_THEME[c.category];
              return (
                <div
                  key={c.event_id}
                  data-glow
                  className="glow-card relative overflow-hidden rounded-xl border border-[#FF4D6D]/40 border-t-white/25 bg-[#FF4D6D]/[0.07] p-3.5 pl-5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1.5"
                    style={{
                      background: `linear-gradient(180deg, ${theme.from}, ${theme.to})`,
                    }}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <DuotoneMedallion
                          icon={theme.Icon}
                          from={theme.from}
                          to={theme.to}
                          size="xs"
                        />
                        <span className={`${MONO} text-xs font-bold text-[#FF8FA3]`}>
                          {c.event_id}
                        </span>
                        <span className="rounded bg-[#FF4D6D]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FF8FA3]">
                          Priority {c.priority}/10
                        </span>
                      </div>
                      <h4
                        className={`${DISPLAY} mt-1.5 text-sm font-bold text-[#FAF6F0]`}
                      >
                        {c.event_name}
                      </h4>
                    </div>
                    <span
                      className={`${MONO} shrink-0 rounded-md bg-[#10B981]/15 px-2 py-0.5 text-xs font-bold text-[#34D399]`}
                    >
                      Saved {formatINR(c.estimated_cost)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#DDD3E8]">
                    {c.reason}
                  </p>
                  <div
                    className={`${MONO} mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#C9BEDA]`}
                  >
                    <span>Was: {c.original_venue_name}</span>
                    <span>•</span>
                    <span>{c.original_slot_label}</span>
                    <span>•</span>
                    <span>{c.attendance} attendees</span>
                    <span>•</span>
                    <span>{c.volunteers_required} vols freed</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}