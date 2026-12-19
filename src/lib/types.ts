export type EventCategory =
  | "Pro-Show"
  | "Tech"
  | "Cultural"
  | "Speaker"
  | "Workshop"
  | "Esports";

export type EventLifecycleStatus = "completed" | "upcoming";

export type ScheduleStatus =
  | "locked"
  | "unchanged"
  | "moved"
  | "swapped"
  | "cancelled";

export interface TimeSlot {
  id: string;
  label: string;
  timeRange: string;
  order: number;
  volunteerLimit: number;
}

export interface Venue {
  id: string;
  name: string;
  code: string;
  capacity: number;
  cost: number;
  zone: string;
}

export interface FestivalEvent {
  id: string;
  name: string;
  category: EventCategory;
  attendance: number;
  volunteers_required: number;
  priority: number; // 1 (lowest) to 10 (highest)
  production_cost: number;
  preferred_slot_id: string;
  preferred_venue_id: string;
  status: EventLifecycleStatus;
  speaker_name?: string;
}

export interface CrisisDisruptions {
  closed_venue_ids?: string[];
  cancelled_event_ids?: string[];
  cancelled_speakers?: string[];
  revised_budget?: number;
  /** Any slot with order < current_slot_order is treated as completed & locked */
  current_slot_order?: number;
  scenario_label?: string;
}

export interface SolverInput {
  budget: number;
  total_volunteers: number;
  slots: TimeSlot[];
  venues: Venue[];
  events: FestivalEvent[];
  disruptions?: CrisisDisruptions;
  /** Optional previous schedule to compute accurate before/after change_log */
  previous_schedule?: ScheduledEvent[];
}

export interface LocationRef {
  venue_id: string;
  venue_name: string;
  venue_code: string;
  slot_id: string;
  slot_label: string;
}

export interface ScheduledEvent {
  event_id: string;
  event_name: string;
  category: EventCategory;
  attendance: number;
  volunteers_required: number;
  priority: number;
  production_cost: number;
  venue_cost: number;
  total_cost: number;
  venue_id: string;
  venue_name: string;
  venue_code: string;
  venue_capacity: number;
  slot_id: string;
  slot_label: string;
  slot_order: number;
  schedule_status: ScheduleStatus;
  lifecycle_status: EventLifecycleStatus;
  speaker_name?: string;
  note?: string;
}

export interface CancelledEventRecord {
  event_id: string;
  event_name: string;
  category: EventCategory;
  attendance: number;
  volunteers_required: number;
  priority: number;
  estimated_cost: number;
  original_venue_id: string;
  original_venue_name: string;
  original_slot_id: string;
  original_slot_label: string;
  reason: string;
}

export interface ChangeLogEntry {
  id: string;
  event_id: string;
  event_name: string;
  action: "moved" | "swapped" | "cancelled";
  from: LocationRef;
  to: LocationRef | null;
  reason: string;
}

export interface SlotVolunteerSummary {
  slot_id: string;
  slot_label: string;
  time_range: string;
  deployed_volunteers: number;
  volunteer_limit: number;
  unassigned_volunteers: number;
}

export interface ConstraintAudit {
  feasible: boolean;
  conflicts: number;
  capacity_violations: number;
  double_bookings: number;
  volunteer_overflows: number;
  budget_exceeded: boolean;
  locked_violations: number;
}

export interface SolverOutput {
  festival_name: string;
  scenario_label: string;
  budget: number;
  total_spend: number;
  remaining_funds: number;
  total_volunteers: number;
  peak_deployed_volunteers: number;
  unassigned_volunteers: number;
  events_running: number;
  events_total: number;
  events_cancelled: number;
  closed_venue_ids: string[];
  schedule: ScheduledEvent[];
  cancelled_events: CancelledEventRecord[];
  change_log: ChangeLogEntry[];
  volunteer_breakdown: SlotVolunteerSummary[];
  constraint_audit: ConstraintAudit;
}
