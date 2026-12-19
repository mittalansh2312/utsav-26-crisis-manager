"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  Clock,
  IndianRupee,
  Lock,
  MapPin,
  MoveRight,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  X,
} from "lucide-react";
import {
  ChangeLogEntry,
  ScheduledEvent,
  SlotVolunteerSummary,
  TimeSlot,
  Venue,
} from "@/lib/types";
import { DuotoneMedallion } from "./festivalTheme";

/* -------------------------------------------------------------------------- */
/*  Props (unchanged contract with WarRoomClient)                             */
/* -------------------------------------------------------------------------- */

interface CampusStageMapProps {
  venues: Venue[];
  slots: TimeSlot[];
  schedule: ScheduledEvent[];
  changeLog: ChangeLogEntry[];
  closedVenueIds: string[];
  volunteerBreakdown: SlotVolunteerSummary[];
  activeSlotId: string;
  onSelectSlot: (slotId: string) => void;
  highlightedVenueId: string | null;
  onSelectVenue?: (venueId: string) => void;
}

/* -------------------------------------------------------------------------- */
/*  Constants & static map data                                               */
/* -------------------------------------------------------------------------- */

const MAP_W = 1000;
const MAP_H = 760;
const CARD_HALF_W = 92;
const CARD_HALF_H = 68;

const DISPLAY = "font-[family-name:var(--font-display)]";
const MONO = "font-[family-name:var(--font-mono)] tabular-nums";
const SVG_DISPLAY_FONT = "var(--font-display), ui-sans-serif, system-ui, sans-serif";
const SVG_MONO_FONT = "var(--font-mono), ui-monospace, monospace";

/* Warm "Midnight Courtyard & Warm Diya Light" palette */
const C = {
  marigold: "#FFB703",
  coral: "#FF4D6D",
  sage: "#10B981",
  indigo: "#7C9CFF",
  sand: "#FFC857",
  ivory: "#FAF6F0",
  lantern: "#FFD166",
};

type StageKind =
  | "amphitheatre"
  | "dome"
  | "truss"
  | "geodesic"
  | "hall"
  | "lecture"
  | "blackbox"
  | "mandap"
  | "seminar";

interface StageNode {
  x: number; // viewBox units (0..1000)
  y: number; // viewBox units (0..760)
  zoneTitle: string;
  district: string;
  kind: StageKind;
}

const STAGE_NODES: Record<string, StageNode> = {
  "v-convocation": {
    x: 500,
    y: 108,
    zoneTitle: "Main Amphitheatre",
    district: "North Amphitheatre Zone",
    kind: "amphitheatre",
  },
  "v-audi-a": {
    x: 170,
    y: 232,
    zoneTitle: "West Auditorium",
    district: "Academic Quarter",
    kind: "dome",
  },
  "v-sac-hall": {
    x: 830,
    y: 232,
    zoneTitle: "East Cultural Hall",
    district: "Cultural Wing",
    kind: "hall",
  },
  "v-oat": {
    x: 500,
    y: 378,
    zoneTitle: "Open Air Stage",
    district: "Central Chowk",
    kind: "truss",
  },
  "v-lc-1": {
    x: 170,
    y: 430,
    zoneTitle: "Academic Complex",
    district: "Academic Quarter",
    kind: "lecture",
  },
  "v-studio": {
    x: 830,
    y: 430,
    zoneTitle: "Arts Blackbox",
    district: "Cultural Wing",
    kind: "blackbox",
  },
  "v-seminar-1": {
    x: 150,
    y: 650,
    zoneTitle: "Seminar Wing A",
    district: "Academic Quarter",
    kind: "seminar",
  },
  "v-seminar-2": {
    x: 385,
    y: 650,
    zoneTitle: "Seminar Wing B",
    district: "Heritage Lawn",
    kind: "seminar",
  },
  "v-courtyard": {
    x: 615,
    y: 650,
    zoneTitle: "Heritage Lawn",
    district: "Heritage Lawn",
    kind: "mandap",
  },
  "v-lab": {
    x: 850,
    y: 650,
    zoneTitle: "Tech Pavilion",
    district: "Tech & Innovation Pavilion",
    kind: "geodesic",
  },
};

function getNode(venue: Venue): StageNode {
  return (
    STAGE_NODES[venue.id] ?? {
      x: 500,
      y: 380,
      zoneTitle: venue.zone,
      district: venue.zone,
      kind: "hall",
    }
  );
}

type PathStyle = "solid" | "dashed";

const CAMPUS_PATHWAYS: [string, string, PathStyle][] = [
  ["v-convocation", "v-oat", "solid"],
  ["v-oat", "v-lc-1", "solid"],
  ["v-oat", "v-studio", "solid"],
  ["v-oat", "v-courtyard", "solid"],
  ["v-oat", "v-seminar-2", "solid"],
  ["v-convocation", "v-audi-a", "dashed"],
  ["v-convocation", "v-sac-hall", "dashed"],
  ["v-audi-a", "v-oat", "dashed"],
  ["v-sac-hall", "v-oat", "dashed"],
  ["v-audi-a", "v-lc-1", "dashed"],
  ["v-sac-hall", "v-studio", "dashed"],
  ["v-lc-1", "v-seminar-1", "dashed"],
  ["v-seminar-1", "v-seminar-2", "dashed"],
  ["v-seminar-2", "v-courtyard", "dashed"],
  ["v-courtyard", "v-lab", "dashed"],
  ["v-studio", "v-lab", "dashed"],
];

interface DistrictZone {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hex: string;
  labelX: number;
  labelY: number;
}

const DISTRICT_ZONES: DistrictZone[] = [
  {
    id: "north",
    label: "NORTH AMPHITHEATRE ZONE",
    x: 340,
    y: 10,
    w: 320,
    h: 190,
    hex: C.marigold,
    labelX: 500,
    labelY: 30,
  },
  {
    id: "academic",
    label: "ACADEMIC QUARTER",
    x: 20,
    y: 120,
    w: 260,
    h: 620,
    hex: C.indigo,
    labelX: 150,
    labelY: 146,
  },
  {
    id: "cultural",
    label: "CULTURAL WING",
    x: 720,
    y: 120,
    w: 260,
    h: 400,
    hex: C.coral,
    labelX: 850,
    labelY: 146,
  },
  {
    id: "tech",
    label: "TECH & INNOVATION PAVILION",
    x: 720,
    y: 560,
    w: 260,
    h: 190,
    hex: C.sage,
    labelX: 850,
    labelY: 742,
  },
  {
    id: "heritage",
    label: "HERITAGE LAWN",
    x: 290,
    y: 560,
    w: 420,
    h: 190,
    hex: C.sand,
    labelX: 500,
    labelY: 742,
  },
];

type ToneKey = "running" | "locked" | "shifted" | "closed" | "standby";

interface ToneStyle {
  /** Accent used for rings, silhouettes, badges */
  hex: string;
  /** Warm lantern colour used for the spotlight cone & floor pool */
  light: string;
  lightOpacity: number;
  label: string;
  card: string;
}

const TONES: Record<ToneKey, ToneStyle> = {
  running: {
    hex: C.sage,
    light: C.marigold,
    lightOpacity: 0.95,
    label: "RUNNING",
    card: "border-[#10B981]/35 bg-[#1E1431]/92 shadow-[0_0_22px_rgba(16,185,129,0.10)]",
  },
  locked: {
    hex: C.indigo,
    light: "#D8B98A",
    lightOpacity: 0.7,
    label: "COMPLETED",
    card: "border-[#7C9CFF]/45 bg-[#1D1B3F]/92 shadow-[0_0_20px_rgba(124,156,255,0.12)]",
  },
  shifted: {
    hex: C.marigold,
    light: C.marigold,
    lightOpacity: 1,
    label: "RELOCATED",
    card: "border-[#FFB703] bg-[#3A2412]/95",
  },
  closed: {
    hex: C.coral,
    light: C.coral,
    lightOpacity: 0.35,
    label: "CLOSED",
    card: "border-[#FF4D6D]/70 bg-[#3A1426]/92 shadow-[0_0_24px_rgba(255,77,109,0.2)]",
  },
  standby: {
    hex: "#9C8FAE",
    light: "#C9BEDA",
    lightOpacity: 0.4,
    label: "STANDBY",
    card: "border-[#FAF6F0]/10 bg-[#1E1431]/78",
  },
};

const TONE_KEYS: ToneKey[] = ["running", "locked", "shifted", "closed", "standby"];

const MAP_CSS = `
@keyframes csm-hazard { to { background-position: 28px 0; } }
@keyframes csm-dash { to { stroke-dashoffset: -34; } }
@keyframes csm-glow {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255,183,3,0.45), 0 0 18px rgba(255,183,3,0.18); }
  50% { box-shadow: 0 0 0 4px rgba(255,183,3,0.12), 0 0 34px rgba(255,183,3,0.4); }
}
@keyframes csm-slide { from { transform: translateX(28px); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes csm-fade { from { opacity: 0; } to { opacity: 1; } }
.csm-hazard {
  background-image: linear-gradient(135deg, rgba(255,77,109,0.95) 25%, transparent 25%, transparent 50%, rgba(255,77,109,0.95) 50%, rgba(255,77,109,0.95) 75%, transparent 75%);
  background-size: 28px 28px;
  animation: csm-hazard 1.1s linear infinite;
}
.csm-dash { animation: csm-dash 1.3s linear infinite; }
.csm-dash-slow { animation: csm-dash 3.4s linear infinite; }
.csm-glow { animation: csm-glow 2.2s ease-in-out infinite; }
.csm-slide { animation: csm-slide 0.28s cubic-bezier(0.22, 1, 0.36, 1) both; }
.csm-fade { animation: csm-fade 0.2s ease-out both; }
@media (prefers-reduced-motion: reduce) {
  .csm-hazard, .csm-dash, .csm-dash-slow, .csm-glow, .csm-slide, .csm-fade { animation: none !important; }
}
`;

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

/** Deterministic Indian-grouping rupee formatter (SSR/CSR identical, e.g. ₹3,50,000). */
function formatINR(amount: number): string {
  const negative = amount < 0;
  const digits = Math.abs(Math.round(amount)).toString();
  let grouped: string;
  if (digits.length <= 3) {
    grouped = digits;
  } else {
    const lastThree = digits.slice(-3);
    const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    grouped = `${rest},${lastThree}`;
  }
  return `${negative ? "-" : ""}₹${grouped}`;
}

function shortSlot(label: string): string {
  return label.split(/\s*[•·]\s*/)[0] ?? label;
}

function r1(value: number): number {
  return Math.round(value * 10) / 10;
}

function priorityTier(priority: number): string {
  if (priority >= 8) return "Tier 1 • Headliner";
  if (priority >= 5) return "Tier 2 • Core Programme";
  return "Tier 3 • Fringe";
}

function resolveTone(isClosed: boolean, ev?: ScheduledEvent): ToneKey {
  const locked = ev?.schedule_status === "locked";
  if (isClosed && !locked) return "closed";
  if (!ev) return "standby";
  if (locked) return "locked";
  if (ev.schedule_status === "swapped" || ev.schedule_status === "moved") {
    return "shifted";
  }
  return "running";
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void): () => void {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
function getReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}
function getReducedMotionServer(): boolean {
  return false;
}
function subscribeNoop(): () => void {
  return () => {};
}

/* -------------------------------------------------------------------------- */
/*  Occupancy ring                                                            */
/* -------------------------------------------------------------------------- */

function CrowdFillRing({
  attendance,
  capacity,
  color,
}: {
  attendance: number;
  capacity: number;
  color: string;
}) {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(1, Math.max(0, attendance / Math.max(1, capacity)));
  const dashOffset = circumference * (1 - pct);

  return (
    <div
      className="relative flex h-9 w-9 shrink-0 items-center justify-center"
      style={{ filter: `drop-shadow(0 0 5px ${color}55)` }}
    >
      <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke="rgba(250,246,240,0.1)"
          strokeWidth="3"
        />
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
      </svg>
      <span className={`${MONO} absolute text-[9px] font-bold text-[#FAF6F0]`}>
        {Math.round(pct * 100)}%
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Architectural stage silhouettes                                           */
/* -------------------------------------------------------------------------- */

function StageSilhouette({
  kind,
  color,
  dim = false,
  className,
}: {
  kind: StageKind;
  color: string;
  dim?: boolean;
  className?: string;
}) {
  const line = {
    stroke: color,
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };

  return (
    <svg
      viewBox="0 0 96 40"
      className={className}
      aria-hidden="true"
      style={{ opacity: dim ? 0.45 : 1 }}
    >
      {/* ground line */}
      <line x1="4" y1="37" x2="92" y2="37" stroke={color} strokeOpacity="0.45" strokeWidth="1" />

      {kind === "amphitheatre" && (
        <g>
          <path d="M 6 35 Q 48 -8 90 35" {...line} />
          <path d="M 16 35 Q 48 3 80 35" {...line} />
          <path d="M 26 35 Q 48 14 70 35" {...line} />
          <rect x="38" y="30" width="20" height="5" fill={color} fillOpacity="0.3" stroke={color} strokeWidth="1" />
          <line x1="48" y1="30" x2="48" y2="22" {...line} strokeWidth={1} />
        </g>
      )}

      {kind === "dome" && (
        <g>
          <rect x="20" y="24" width="56" height="13" fill={color} fillOpacity="0.12" stroke={color} strokeWidth="1.2" />
          <path d="M 27 24 A 21 18 0 0 1 69 24" {...line} fill={color} fillOpacity="0.14" />
          <line x1="48" y1="6" x2="48" y2="2" {...line} />
          <circle cx="48" cy="2.5" r="1.4" fill={color} />
          {[29, 38, 48, 58, 67].map((x) => (
            <line key={x} x1={x} y1="24" x2={x} y2="37" stroke={color} strokeOpacity="0.7" strokeWidth="1" />
          ))}
        </g>
      )}

      {kind === "truss" && (
        <g>
          <rect x="13" y="8" width="4" height="29" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.2" />
          <rect x="79" y="8" width="4" height="29" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.2" />
          <line x1="13" y1="10" x2="83" y2="10" {...line} />
          <line x1="13" y1="16" x2="83" y2="16" {...line} />
          <path d="M 17 10 L 25 16 L 33 10 L 41 16 L 49 10 L 57 16 L 65 10 L 73 16 L 79 10" {...line} strokeWidth={1} />
          <path d="M 9 8 L 48 2 L 87 8" {...line} strokeWidth={1} />
          <rect x="24" y="30" width="48" height="7" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1" />
          {[30, 42, 54, 66].map((x) => (
            <circle key={x} cx={x} cy="20" r="1.6" fill={color} />
          ))}
        </g>
      )}

      {kind === "geodesic" && (
        <g>
          <path d="M 20 37 A 28 28 0 0 1 76 37" {...line} fill={color} fillOpacity="0.1" />
          <path d="M 20 37 L 27 25 L 34 37 L 41 25 L 48 37 L 55 25 L 62 37 L 69 25 L 76 37" {...line} strokeWidth={1} />
          <path d="M 25 25 L 71 25" {...line} strokeWidth={1} />
          <path d="M 27 25 L 38 15 L 41 25 L 48 9 L 55 25 L 58 15 L 69 25" {...line} strokeWidth={1} />
          <path d="M 31 15 L 65 15" {...line} strokeWidth={1} />
        </g>
      )}

      {kind === "hall" && (
        <g>
          <rect x="16" y="21" width="64" height="16" fill={color} fillOpacity="0.12" stroke={color} strokeWidth="1.2" />
          {[30, 48, 66].map((cx) => (
            <path
              key={cx}
              d={`M ${cx - 5} 37 V 30 A 5 5 0 0 1 ${cx + 5} 30 V 37`}
              {...line}
              strokeWidth={1.1}
            />
          ))}
          <path d="M 41 21 A 7 7 0 0 1 55 21" {...line} fill={color} fillOpacity="0.2" />
          <line x1="48" y1="14" x2="48" y2="10" {...line} />
          <path d="M 18 21 A 3.5 3.5 0 0 1 25 21" {...line} strokeWidth={1} />
          <path d="M 71 21 A 3.5 3.5 0 0 1 78 21" {...line} strokeWidth={1} />
        </g>
      )}

      {kind === "lecture" && (
        <g>
          <path d="M 8 37 V 33 H 22 V 28 H 36 V 23 H 50 V 18 H 56 V 37" {...line} fill={color} fillOpacity="0.12" />
          <rect x="62" y="9" width="26" height="13" fill={color} fillOpacity="0.1" stroke={color} strokeWidth="1.2" />
          <rect x="70" y="27" width="10" height="10" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1" />
        </g>
      )}

      {kind === "blackbox" && (
        <g>
          <rect x="16" y="12" width="64" height="25" fill={color} fillOpacity="0.1" stroke={color} strokeWidth="1.2" />
          {[30, 48, 66].map((x) => (
            <g key={x}>
              <circle cx={x} cy="14.5" r="1.8" fill={color} />
              <path d={`M ${x} 16 L ${x - 8} 36 L ${x + 8} 36 Z`} fill={color} fillOpacity="0.14" />
            </g>
          ))}
        </g>
      )}

      {kind === "mandap" && (
        <g>
          <path d="M 14 13 L 22 6 L 74 6 L 82 13 Z" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
          <path
            d="M 14 13 q 4.25 5 8.5 0 q 4.25 5 8.5 0 q 4.25 5 8.5 0 q 4.25 5 8.5 0 q 4.25 5 8.5 0 q 4.25 5 8.5 0 q 4.25 5 8.5 0 q 4.25 5 8.5 0"
            {...line}
            strokeWidth={1}
          />
          {[18, 38, 58, 78].map((x) => (
            <line key={x} x1={x} y1="15" x2={x} y2="33" stroke={color} strokeWidth="1.3" />
          ))}
          <rect x="14" y="32" width="68" height="5" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1" />
        </g>
      )}

      {kind === "seminar" && (
        <g>
          <rect x="30" y="7" width="36" height="14" fill={color} fillOpacity="0.1" stroke={color} strokeWidth="1.2" />
          <rect x="44" y="25" width="8" height="12" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1" />
          {[14, 22, 30].map((x) => (
            <circle key={`l${x}`} cx={x} cy="33" r="1.7" fill={color} />
          ))}
          {[66, 74, 82].map((x) => (
            <circle key={`r${x}`} cx={x} cy="33" r="1.7" fill={color} />
          ))}
          {[18, 26, 70, 78].map((x) => (
            <circle key={`b${x}`} cx={x} cy="27" r="1.4" fill={color} fillOpacity="0.6" />
          ))}
        </g>
      )}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Backstage Stage Pass (portal drawer)                                      */
/* -------------------------------------------------------------------------- */

interface BackstagePassProps {
  venue: Venue;
  node: StageNode;
  isClosed: boolean;
  activeSlot: TimeSlot | undefined;
  eventHere: ScheduledEvent | undefined;
  venueSchedule: ScheduledEvent[];
  relatedChanges: ChangeLogEntry[];
  sortedSlots: TimeSlot[];
  volSummary: SlotVolunteerSummary | undefined;
  activeSlotId: string;
  onSelectSlot: (slotId: string) => void;
  onClose: () => void;
}

const SECTION_TITLE =
  "mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C9BEDA]";
const TILE_LABEL =
  "text-[10px] font-semibold uppercase tracking-wider text-[#C9BEDA]";

function SpecTile({
  label,
  value,
  mono = false,
  icon,
}: {
  label: string;
  value: string;
  mono?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#FAF6F0]/[0.07] border-t-[#FAF6F0]/15 bg-[#FAF6F0]/[0.03] px-3 py-2.5">
      <div className={`flex items-center gap-1.5 ${TILE_LABEL}`}>
        {icon}
        {label}
      </div>
      <div
        className={`mt-1 text-sm font-bold text-[#FAF6F0] ${mono ? MONO : DISPLAY}`}
      >
        {value}
      </div>
    </div>
  );
}

function BackstagePass({
  venue,
  node,
  isClosed,
  activeSlot,
  eventHere,
  venueSchedule,
  relatedChanges,
  sortedSlots,
  volSummary,
  activeSlotId,
  onSelectSlot,
  onClose,
}: BackstagePassProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      // Keep the page-level 1/2/3/R scenario shortcuts from firing behind the drawer.
      if (
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "r" || e.key === "R")
      ) {
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKey, true);

    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const focusables = panelRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const toneKey = resolveTone(isClosed, eventHere);
  const tone = TONES[toneKey];

  const checks = eventHere
    ? [
        {
          ok: eventHere.attendance <= venue.capacity,
          label: "Capacity fit",
          detail: `${eventHere.attendance} ≤ ${venue.capacity} seats`,
        },
        {
          ok: !isClosed || eventHere.schedule_status === "locked",
          label: "Stage open",
          detail: isClosed ? "Closed (completed before closure)" : "Venue available",
        },
        {
          ok: volSummary
            ? volSummary.deployed_volunteers <= volSummary.volunteer_limit
            : true,
          label: "Slot volunteer cap",
          detail: volSummary
            ? `${volSummary.deployed_volunteers}/${volSummary.volunteer_limit} deployed`
            : "No slot summary",
        },
      ]
    : [];

  const orderedChanges = [...relatedChanges].sort((a, b) => {
    const aActive =
      a.from.slot_id === activeSlotId || a.to?.slot_id === activeSlotId ? 0 : 1;
    const bActive =
      b.from.slot_id === activeSlotId || b.to?.slot_id === activeSlotId ? 0 : 1;
    return aActive - bActive;
  });

  const directionOf = (c: ChangeLogEntry): string => {
    if (c.to === null) return "Cancelled — stage freed";
    const fromHere = c.from.venue_id === venue.id;
    const toHere = c.to.venue_id === venue.id;
    if (fromHere && toHere) return "Re-slotted on this stage";
    if (toHere) return "Inbound to this stage";
    return "Outbound from this stage";
  };

  const actionBadge = (action: ChangeLogEntry["action"]) => {
    if (action === "swapped")
      return {
        text: "⚡ SMART SWAP",
        cls: "border-[#FFB703]/60 bg-[#FFB703]/15 text-[#FFB703]",
      };
    if (action === "moved")
      return {
        text: "↻ REROUTED",
        cls: "border-[#10B981]/60 bg-[#10B981]/12 text-[#10B981]",
      };
    return {
      text: "✕ CANCELLED",
      cls: "border-[#FF4D6D]/60 bg-[#FF4D6D]/15 text-[#FF4D6D]",
    };
  };

  const barcode = Array.from(venue.id).map((ch, i) => ({
    w: 1 + (ch.charCodeAt(0) % 3),
    gap: 1 + ((ch.charCodeAt(0) + i) % 2),
  }));
  let barX = 0;
  const bars = barcode.flatMap((b, i) => {
    const out = [
      <rect key={`b${i}`} x={barX} y="0" width={b.w} height="18" fill="rgba(216,208,198,0.55)" />,
    ];
    barX += b.w + b.gap;
    return out;
  });
  const barcodeWidth = Math.max(barX, 1);

  const attendancePct = eventHere
    ? Math.min(100, Math.round((eventHere.attendance / Math.max(1, venue.capacity)) * 100))
    : 0;

  return (
    <div
      className="csm-fade fixed inset-0 z-[9999] flex justify-end bg-[#140D22]/72 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="csm-pass-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="csm-slide relative flex h-full w-full max-w-[460px] flex-col overflow-hidden border-l border-t border-[#FAF6F0]/10 border-t-[#FAF6F0]/20 bg-[#1A1230]/96 shadow-[-24px_0_60px_rgba(10,5,20,0.6)] outline-none"
      >
        {/* Tone spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-56"
          style={{
            background: `radial-gradient(ellipse 70% 100% at 50% 0%, ${tone.hex}2E 0%, transparent 72%)`,
          }}
        />

        {/* Pass header */}
        <div className="relative border-b border-[#FAF6F0]/10 px-5 pb-4 pt-3">
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-black/60 ring-1 ring-[#FAF6F0]/10" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Ticket className="h-4 w-4" style={{ color: tone.hex }} />
              <span
                className={`${MONO} text-[10px] font-bold uppercase tracking-[0.28em] text-[#DDD3E8]`}
              >
                Backstage Stage Pass
              </span>
            </div>
            <button
              ref={closeRef}
              type="button"
              data-glow
              onClick={onClose}
              aria-label="Close stage pass"
              className="glow-card glow-btn relative cursor-pointer rounded-lg border border-[#FAF6F0]/10 border-t-[#FAF6F0]/20 bg-[#FAF6F0]/5 p-1.5 text-[#DDD3E8] transition-colors hover:border-[#FF4D6D]/60 hover:text-[#FAF6F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <div className="shrink-0 rounded-xl border border-[#FAF6F0]/10 border-t-[#FAF6F0]/20 bg-[#140D22]/70 p-2">
              <StageSilhouette
                kind={node.kind}
                color={tone.hex}
                dim={toneKey === "closed"}
                className="h-14 w-24"
              />
            </div>
            <div className="min-w-0">
              <h2
                id="csm-pass-title"
                className={`${DISPLAY} text-2xl font-bold leading-tight text-[#FAF6F0]`}
              >
                {venue.name}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={`${MONO} rounded-md border border-[#FAF6F0]/10 bg-[#FAF6F0]/5 px-1.5 py-0.5 text-[10px] font-bold text-[#DDD3E8]`}
                >
                  {venue.code}
                </span>
                <span
                  className={`${MONO} rounded-md border px-1.5 py-0.5 text-[10px] font-bold`}
                  style={{
                    color: tone.hex,
                    borderColor: `${tone.hex}66`,
                    backgroundColor: `${tone.hex}1F`,
                  }}
                >
                  {tone.label}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="relative flex-1 space-y-5 overflow-y-auto px-5 pb-10 pt-4">
          {/* Stage specs */}
          <section>
            <h3 className={`${DISPLAY} ${SECTION_TITLE}`}>Stage Specs</h3>
            <div className="grid grid-cols-2 gap-2">
              <SpecTile
                label="Capacity"
                value={`${venue.capacity} seats`}
                mono
                icon={<Users className="h-3 w-3 text-[#10B981]" />}
              />
              <SpecTile
                label="Venue fee • per slot"
                value={formatINR(venue.cost)}
                mono
                icon={<IndianRupee className="h-3 w-3 text-[#FFB703]" />}
              />
              <SpecTile label="District" value={venue.zone} />
              <SpecTile label="Campus zone" value={node.district} />
            </div>
          </section>

          {/* Active slot */}
          {activeSlot && (
            <section className="flex items-center justify-between gap-3 rounded-xl border border-[#FFB703]/30 border-t-[#FAF6F0]/15 bg-[#FFB703]/[0.06] px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#FFB703]" />
                <div>
                  <div className={`${DISPLAY} text-xs font-bold text-[#FFB703]`}>
                    {activeSlot.label}
                  </div>
                  <div className={`${MONO} text-[11px] text-[#DDD3E8]`}>
                    {activeSlot.timeRange}
                  </div>
                </div>
              </div>
              {volSummary && (
                <span className={`${MONO} text-[11px] font-semibold text-[#10B981]`}>
                  {volSummary.deployed_volunteers}/{volSummary.volunteer_limit} vols
                </span>
              )}
            </section>
          )}

          {/* Scheduled event / closed / standby */}
          <section>
            <h3 className={`${DISPLAY} ${SECTION_TITLE}`}>Scheduled Event</h3>

            {eventHere ? (
              <div
                className="rounded-2xl border border-t-[#FAF6F0]/20 bg-[#FAF6F0]/[0.03] p-3.5"
                style={{ borderColor: `${tone.hex}55` }}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`${MONO} text-[11px] font-bold text-[#DDD3E8]`}>
                    {eventHere.event_id}
                  </span>
                  <span className="rounded-md bg-[#FAF6F0]/5 px-1.5 py-0.5 text-[10px] font-semibold text-[#DDD3E8]">
                    {eventHere.category}
                  </span>
                  {eventHere.schedule_status === "locked" && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#7C9CFF]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#7C9CFF]">
                      <Lock className="h-2.5 w-2.5" /> LOCKED
                    </span>
                  )}
                  {eventHere.schedule_status === "swapped" && (
                    <span className="rounded-md bg-[#FFB703]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFB703]">
                      ⚡ SMART SWAP
                    </span>
                  )}
                  {eventHere.schedule_status === "moved" && (
                    <span className="rounded-md bg-[#10B981]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#10B981]">
                      ↻ REROUTED
                    </span>
                  )}
                </div>
                <div className={`${DISPLAY} mt-2 text-lg font-bold leading-snug text-[#FAF6F0]`}>
                  {eventHere.event_name}
                </div>
                {eventHere.speaker_name && (
                  <div className="mt-0.5 text-xs text-[#C9BEDA]">
                    Speaker: {eventHere.speaker_name}
                  </div>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#FAF6F0]/[0.04] px-3 py-2">
                    <div className={TILE_LABEL}>Attendees</div>
                    <div className={`${MONO} mt-1 text-sm font-bold text-[#10B981]`}>
                      {eventHere.attendance} / {venue.capacity}
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#FAF6F0]/10">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${attendancePct}%`, backgroundColor: tone.hex }}
                      />
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF6F0]/[0.04] px-3 py-2">
                    <div className={TILE_LABEL}>Priority tier</div>
                    <div className={`${MONO} mt-1 text-sm font-bold text-[#FFB703]`}>
                      P{eventHere.priority}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#C9BEDA]">
                      {priorityTier(eventHere.priority)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF6F0]/[0.04] px-3 py-2">
                    <div className={TILE_LABEL}>Volunteer shift</div>
                    <div className={`${MONO} mt-1 text-sm font-bold text-[#FAF6F0]`}>
                      {eventHere.volunteers_required} volunteers
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF6F0]/[0.04] px-3 py-2">
                    <div className={TILE_LABEL}>Total cost</div>
                    <div className={`${MONO} mt-1 text-sm font-bold text-[#FAF6F0]`}>
                      {formatINR(eventHere.total_cost)}
                    </div>
                    <div className={`${MONO} mt-0.5 text-[10px] text-[#C9BEDA]`}>
                      {formatINR(eventHere.production_cost)} + {formatINR(eventHere.venue_cost)}
                    </div>
                  </div>
                </div>

                {eventHere.note && (
                  <p className="mt-3 rounded-lg border border-[#FAF6F0]/[0.06] bg-[#140D22]/60 px-3 py-2 text-xs leading-relaxed text-[#DDD3E8]">
                    {eventHere.note}
                  </p>
                )}
              </div>
            ) : isClosed ? (
              <div className="relative overflow-hidden rounded-2xl border border-[#FF4D6D]/50 bg-[#3A1426]/70 p-4">
                <div aria-hidden="true" className="csm-hazard absolute inset-x-0 top-0 h-1.5" />
                <div className="flex items-center gap-2 text-[#FF4D6D]">
                  <Ban className="h-4 w-4" />
                  <span className={`${DISPLAY} text-sm font-bold tracking-wide`}>
                    STAGE CLOSED
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#DDD3E8]">
                  This stage is barricaded for the active slot. Anything originally
                  planned here has been re-planned by the solver; see the reasoning
                  below.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#FAF6F0]/10 bg-[#FAF6F0]/[0.03] p-4 text-xs leading-relaxed text-[#DDD3E8]">
                Standby stage. No event is scheduled here in this slot. Booking it
                would cost the standing venue fee of{" "}
                <span className={`${MONO} font-bold text-[#FAF6F0]`}>
                  {formatINR(venue.cost)}
                </span>
                .
              </div>
            )}
          </section>

          {/* Hard-rule checks */}
          {checks.length > 0 && (
            <section>
              <h3 className={`${DISPLAY} ${SECTION_TITLE}`}>Hard-Rule Check</h3>
              <ul className="space-y-1.5">
                {checks.map((c) => (
                  <li
                    key={c.label}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-1.5 text-xs ${
                      c.ok
                        ? "border-[#10B981]/25 bg-[#10B981]/[0.06]"
                        : "border-[#FF4D6D]/40 bg-[#FF4D6D]/10"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#FAF6F0]">
                      {c.ok ? (
                        <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5 text-[#FF4D6D]" />
                      )}
                      {c.label}
                    </span>
                    <span className={`${MONO} text-[11px] text-[#C9BEDA]`}>{c.detail}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Swap / move reasoning */}
          {orderedChanges.length > 0 && (
            <section>
              <h3 className={`${DISPLAY} ${SECTION_TITLE}`}>Swap &amp; Move Reasoning</h3>
              <ul className="space-y-2">
                {orderedChanges.map((c) => {
                  const badge = actionBadge(c.action);
                  const isActive =
                    c.from.slot_id === activeSlotId || c.to?.slot_id === activeSlotId;
                  return (
                    <li
                      key={c.id}
                      className={`rounded-xl border border-t-[#FAF6F0]/15 p-3 ${
                        isActive
                          ? "border-[#FFB703]/40 bg-[#FFB703]/[0.05]"
                          : "border-[#FAF6F0]/[0.07] bg-[#FAF6F0]/[0.02]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`${MONO} rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${badge.cls}`}
                        >
                          {badge.text}
                        </span>
                        <span className={`${MONO} text-[10px] text-[#C9BEDA]`}>
                          {c.event_id}
                        </span>
                        {isActive && (
                          <span className="rounded-md bg-[#FFB703]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FFB703]">
                            Active slot
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 text-xs font-bold text-[#FAF6F0]">
                        {c.event_name}
                      </div>
                      <div
                        className={`${MONO} mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-[#DDD3E8]`}
                      >
                        <span>
                          {c.from.venue_code} • {shortSlot(c.from.slot_label)}
                        </span>
                        <MoveRight className="h-3 w-3 text-[#9C8FAE]" />
                        <span>
                          {c.to
                            ? `${c.to.venue_code} • ${shortSlot(c.to.slot_label)}`
                            : "Removed from schedule"}
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#9C8FAE]">
                        {directionOf(c)}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#DDD3E8]">
                        {c.reason}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Stage day sheet */}
          <section>
            <h3 className={`${DISPLAY} ${SECTION_TITLE}`}>Stage Day Sheet</h3>
            <ul className="space-y-1.5">
              {sortedSlots.map((slot) => {
                const ev = venueSchedule.find((s) => s.slot_id === slot.id);
                const isActive = slot.id === activeSlotId;
                return (
                  <li key={slot.id}>
                    <button
                      type="button"
                      onClick={() => onSelectSlot(slot.id)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] ${
                        isActive
                          ? "border-[#FFB703]/60 bg-[#FFB703]/10"
                          : "border-[#FAF6F0]/[0.07] bg-[#FAF6F0]/[0.02] hover:border-[#FFB703]/35"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className={`${DISPLAY} block text-[11px] font-bold text-[#FAF6F0]`}>
                          {shortSlot(slot.label)}
                        </span>
                        <span className={`${MONO} block text-[10px] text-[#9C8FAE]`}>
                          {slot.timeRange}
                        </span>
                      </span>
                      <span
                        className={`min-w-0 truncate text-right text-[11px] font-semibold ${
                          ev
                            ? "text-[#FAF6F0]"
                            : isClosed
                            ? "text-[#FF4D6D]"
                            : "text-[#9C8FAE]"
                        }`}
                      >
                        {ev ? ev.event_name : isClosed ? "Barricaded" : "Open"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Barcode footer */}
          <div className="flex items-center justify-between gap-3 border-t border-dashed border-[#FAF6F0]/15 pt-4">
            <svg
              viewBox={`0 0 ${barcodeWidth} 18`}
              className="h-5 w-40"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {bars}
            </svg>
            <span className={`${MONO} text-[10px] tracking-widest text-[#9C8FAE]`}>
              UTSAV26 • {venue.code}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Relocation beam geometry                                                  */
/* -------------------------------------------------------------------------- */

interface Beam {
  id: string;
  pathId: string;
  d: string;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  mx: number;
  my: number;
  isSwap: boolean;
  color: string;
  eventId: string;
  eventName: string;
  toVenueId: string;
  slotHop: string | null;
}

/* -------------------------------------------------------------------------- */
/*  Main component                                                            */
/* -------------------------------------------------------------------------- */

export function CampusStageMap({
  venues,
  slots,
  schedule,
  changeLog,
  closedVenueIds,
  volunteerBreakdown,
  activeSlotId,
  onSelectSlot,
  highlightedVenueId,
  onSelectVenue,
}: CampusStageMapProps) {
  const [passVenueId, setPassVenueId] = useState<string | null>(null);

  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const reduceMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getReducedMotionServer
  );

  const sortedSlots = useMemo(
    () => [...slots].sort((a, b) => a.order - b.order),
    [slots]
  );
  const closedSet = useMemo(() => new Set(closedVenueIds), [closedVenueIds]);

  const volMap = useMemo(() => {
    const m = new Map<string, SlotVolunteerSummary>();
    for (const vb of volunteerBreakdown) m.set(vb.slot_id, vb);
    return m;
  }, [volunteerBreakdown]);

  // Events in active slot keyed by venue_id
  const activeSlotEvents = useMemo(() => {
    const m = new Map<string, ScheduledEvent>();
    for (const item of schedule) {
      if (item.slot_id === activeSlotId) m.set(item.venue_id, item);
    }
    return m;
  }, [schedule, activeSlotId]);

  // Count changes per slot for badge indicators
  const slotChangeCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const chg of changeLog) {
      const sId = chg.to?.slot_id ?? chg.from.slot_id;
      m.set(sId, (m.get(sId) ?? 0) + 1);
    }
    return m;
  }, [changeLog]);

  // Relocations relevant to the active slot
  const relocationArcs = useMemo(
    () =>
      changeLog.filter(
        (c) =>
          c.to !== null &&
          (c.to.slot_id === activeSlotId || c.from.slot_id === activeSlotId) &&
          c.from.venue_id !== c.to.venue_id
      ),
    [changeLog, activeSlotId]
  );

  // Bezier beam geometry (viewBox units)
  const beams = useMemo<Beam[]>(() => {
    const out: Beam[] = [];
    for (const arc of relocationArcs) {
      if (!arc.to) continue;
      const a = STAGE_NODES[arc.from.venue_id];
      const b = STAGE_NODES[arc.to.venue_id];
      if (!a || !b) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) continue;

      const adx = Math.abs(dx);
      const ady = Math.abs(dy);
      const tEdge = Math.min(
        adx > 0 ? CARD_HALF_W / adx : Number.POSITIVE_INFINITY,
        ady > 0 ? CARD_HALF_H / ady : Number.POSITIVE_INFINITY
      );
      const t = Math.min(0.42, tEdge * 1.06);

      const sx = a.x + dx * t;
      const sy = a.y + dy * t;
      const ex = b.x - dx * t;
      const ey = b.y - dy * t;
      const segLen = Math.hypot(ex - sx, ey - sy);

      // Perpendicular bowing upwards
      let px = -dy / dist;
      let py = dx / dist;
      if (py > 0 || (py === 0 && px < 0)) {
        px = -px;
        py = -py;
      }
      const lift = Math.max(48, segLen * 0.4);
      const cx = (sx + ex) / 2 + px * lift;
      const cy = (sy + ey) / 2 + py * lift;

      const mx = 0.25 * sx + 0.5 * cx + 0.25 * ex;
      const my = 0.25 * sy + 0.5 * cy + 0.25 * ey;

      const isSwap = arc.action === "swapped";
      out.push({
        id: arc.id,
        pathId: `csm-beam-${arc.id}`,
        d: `M ${r1(sx)} ${r1(sy)} Q ${r1(cx)} ${r1(cy)} ${r1(ex)} ${r1(ey)}`,
        sx: r1(sx),
        sy: r1(sy),
        ex: r1(ex),
        ey: r1(ey),
        mx: Math.min(MAP_W - 70, Math.max(70, r1(mx))),
        my: Math.max(22, r1(my)),
        isSwap,
        color: isSwap ? C.marigold : C.sage,
        eventId: arc.event_id,
        eventName: arc.event_name,
        toVenueId: arc.to.venue_id,
        slotHop:
          arc.from.slot_id !== arc.to.slot_id
            ? `${shortSlot(arc.from.slot_label)} → ${shortSlot(arc.to.slot_label)}`
            : null,
      });
    }
    return out;
  }, [relocationArcs]);

  const resolve = (venue: Venue) => {
    const ev = activeSlotEvents.get(venue.id);
    const isClosed = closedSet.has(venue.id);
    const toneKey = resolveTone(isClosed, ev);
    return {
      ev,
      isClosed,
      toneKey,
      tone: TONES[toneKey],
      closedVisual: toneKey === "closed",
    };
  };

  const openPass = useCallback(
    (venueId: string) => {
      onSelectVenue?.(venueId);
      setPassVenueId(venueId);
    },
    [onSelectVenue]
  );
  const closePass = useCallback(() => setPassVenueId(null), []);

  const passVenue = passVenueId
    ? venues.find((v) => v.id === passVenueId)
    : undefined;

  const passData = passVenue
    ? {
        node: getNode(passVenue),
        isClosed: closedSet.has(passVenue.id),
        eventHere: activeSlotEvents.get(passVenue.id),
        venueSchedule: schedule
          .filter((s) => s.venue_id === passVenue.id)
          .sort((a, b) => a.slot_order - b.slot_order),
        relatedChanges: changeLog.filter(
          (c) =>
            c.from.venue_id === passVenue.id || c.to?.venue_id === passVenue.id
        ),
      }
    : null;

  const activeSlot = sortedSlots.find((s) => s.id === activeSlotId);

  const mapPct = (x: number, y: number) => ({
    left: `${(x / MAP_W) * 100}%`,
    top: `${(y / MAP_H) * 100}%`,
  });

  return (
    <div className="space-y-4">
      <style>{MAP_CSS}</style>

      {/* Interactive Time-Slot Selector Pill Bar */}
      <div className="rounded-2xl border border-[#FAF6F0]/[0.07] border-t-[#FAF6F0]/15 bg-[#1E1431]/85 p-2.5 shadow-[0_10px_34px_rgba(10,5,20,0.5)] backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          {sortedSlots.map((slot) => {
            const isActive = slot.id === activeSlotId;
            const vb = volMap.get(slot.id);
            const chgCount = slotChangeCounts.get(slot.id) ?? 0;
            const isDone = slot.order === 0;

            return (
              <button
                key={slot.id}
                type="button"
                data-glow
                data-magnetic="5"
                onClick={() => onSelectSlot(slot.id)}
                aria-pressed={isActive}
                className={`glow-card glow-btn group relative min-w-[165px] flex-1 cursor-pointer rounded-xl border border-t-[#FAF6F0]/15 px-3 py-2 text-left transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] ${
                  isActive
                    ? "border-[#FFB703] bg-gradient-to-br from-[#FFB703]/20 via-[#FF4D6D]/10 to-transparent shadow-[0_0_20px_rgba(255,183,3,0.2)]"
                    : "border-[#FAF6F0]/10 bg-[#170F28]/70 hover:border-[#FFB703]/45 hover:bg-[#2A1B42]/70"
                }`}
              >
                <div className="magnetic-label block w-full">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-2">
  <DuotoneMedallion
    icon={isDone ? Lock : Clock}
    from={isDone ? "#7C9CFF" : isActive ? "#FFB703" : "#00BBF9"}
    to={isDone ? "#A78BFA" : isActive ? "#F72585" : "#10B981"}
    size="xs"
  />
  <span
    className={`${DISPLAY} text-xs font-bold tracking-tight ${
      isActive ? "text-[#FFB703]" : "text-[#FAF6F0]"
    }`}
  >
    {slot.label}
  </span>
</span>
                    {isDone ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#7C9CFF]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#7C9CFF]">
                        <Lock className="h-2.5 w-2.5" /> DONE
                      </span>
                    ) : chgCount > 0 ? (
                      <span
                        className={`${MONO} inline-flex items-center gap-1 rounded-full border border-[#FFB703]/40 bg-[#FFB703]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#FFB703]`}
                      >
                        <Sparkles className="h-2.5 w-2.5" /> {chgCount}
                      </span>
                    ) : null}
                  </div>
                  <div
                    className={`${MONO} mt-1 flex items-center justify-between text-[10px] text-[#C9BEDA]`}
                  >
                    <span>{slot.timeRange}</span>
                    {vb && (
                      <span className="text-[#10B981]">
                        {vb.deployed_volunteers}/{vb.volunteer_limit} vols
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Festival grounds blueprint */}
      <div className="relative overflow-hidden rounded-2xl border border-[#FAF6F0]/[0.07] border-t-[#FAF6F0]/15 bg-[#1A1230]/90 shadow-[0_16px_50px_rgba(10,5,20,0.6)] backdrop-blur-xl">
        {/* Header bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#FAF6F0]/10 bg-[#1E1431]/85 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <DuotoneMedallion icon={MapPin} from="#FFB703" to="#F72585" size="md" />
            <div>
              <h2
                className={`${DISPLAY} text-sm font-bold uppercase tracking-wide text-[#FAF6F0]`}
              >
                UTSAV ’26 Campus Grounds • Live Stage Map
              </h2>
              <p className="text-[11px] text-[#C9BEDA]">
                10 illuminated stages • click any stage for its Backstage Pass •
                pick a time slot above to watch swaps fly
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            {beams.length > 0 && (
              <span
                className={`${MONO} inline-flex items-center gap-1.5 rounded-full border border-[#FFB703]/50 bg-[#FFB703]/15 px-2.5 py-0.5 text-[#FFB703]`}
              >
                ⚡ {beams.length} beam{beams.length === 1 ? "" : "s"} live
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7C9CFF]/40 bg-[#7C9CFF]/15 px-2.5 py-0.5 text-[#7C9CFF]">
              <Lock className="h-3 w-3" /> Completed
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/40 bg-[#10B981]/15 px-2.5 py-0.5 text-[#10B981]">
              <CheckCircle2 className="h-3 w-3" /> Running
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB703]/50 bg-[#FFB703]/15 px-2.5 py-0.5 text-[#FFB703]">
              <ArrowLeftRight className="h-3 w-3" /> Relocated
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF4D6D]/50 bg-[#FF4D6D]/15 px-2.5 py-0.5 text-[#FF4D6D]">
              <Ban className="h-3 w-3" /> Barricaded
            </span>
          </div>
        </div>

        {/* Desktop blueprint canvas */}
        <div
          className="relative hidden w-full select-none overflow-hidden lg:block"
          style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }}
        >
          {/* Base architectural layer */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="csm-ground" cx="50%" cy="48%" r="75%">
                <stop offset="0%" stopColor="#2A1B42" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#1B1230" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#140D22" stopOpacity="1" />
              </radialGradient>
              <radialGradient id="csm-chowk" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={C.marigold} stopOpacity="0.09" />
                <stop offset="100%" stopColor={C.marigold} stopOpacity="0" />
              </radialGradient>
              <radialGradient id="csm-lamp" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={C.marigold} stopOpacity="0.38" />
                <stop offset="100%" stopColor={C.marigold} stopOpacity="0" />
              </radialGradient>
              <pattern id="csm-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(250,246,240,0.03)" strokeWidth="1" />
              </pattern>
              <pattern id="csm-grid-major" width="200" height="200" patternUnits="userSpaceOnUse">
                <path d="M 200 0 L 0 0 0 200" fill="none" stroke="rgba(255,183,3,0.045)" strokeWidth="1" />
              </pattern>
              {TONE_KEYS.map((key) => (
                <React.Fragment key={key}>
                  <linearGradient id={`csm-cone-${key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={TONES[key].light} stopOpacity="0.3" />
                    <stop offset="100%" stopColor={TONES[key].light} stopOpacity="0" />
                  </linearGradient>
                  <radialGradient id={`csm-pool-${key}`}>
                    <stop offset="0%" stopColor={TONES[key].light} stopOpacity="0.22" />
                    <stop offset="100%" stopColor={TONES[key].light} stopOpacity="0" />
                  </radialGradient>
                </React.Fragment>
              ))}
            </defs>

            <rect width={MAP_W} height={MAP_H} fill="url(#csm-ground)" />
            <rect width={MAP_W} height={MAP_H} fill="url(#csm-grid)" />
            <rect width={MAP_W} height={MAP_H} fill="url(#csm-grid-major)" />

            {/* District zones */}
            {DISTRICT_ZONES.map((z) => (
              <g key={z.id}>
                <rect
                  x={z.x}
                  y={z.y}
                  width={z.w}
                  height={z.h}
                  rx="26"
                  fill={z.hex}
                  fillOpacity="0.035"
                  stroke={z.hex}
                  strokeOpacity="0.24"
                  strokeWidth="1.2"
                  strokeDasharray="3 7"
                />
                <text
                  x={z.labelX}
                  y={z.labelY}
                  textAnchor="middle"
                  fill={z.hex}
                  fillOpacity="0.82"
                  style={{
                    fontFamily: SVG_DISPLAY_FONT,
                    fontSize: 10.5,
                    fontWeight: 600,
                    letterSpacing: "0.24em",
                  }}
                >
                  {z.label}
                </text>
              </g>
            ))}

            {/* Central Chowk plaza rings */}
            <g>
              <circle cx="500" cy="378" r="190" fill="url(#csm-chowk)" />
              <circle cx="500" cy="378" r="190" fill="none" stroke={C.sand} strokeOpacity="0.18" strokeWidth="1.2" strokeDasharray="3 9" />
              <circle cx="500" cy="378" r="140" fill="none" stroke={C.marigold} strokeOpacity="0.22" strokeWidth="1.4" />
              <circle cx="500" cy="378" r="96" fill="none" stroke={C.sand} strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="2 6" />
              {Array.from({ length: 16 }).map((_, i) => {
                const ang = (i * 22.5 * Math.PI) / 180;
                return (
                  <line
                    key={i}
                    x1={r1(500 + 96 * Math.cos(ang))}
                    y1={r1(378 + 96 * Math.sin(ang))}
                    x2={r1(500 + 190 * Math.cos(ang))}
                    y2={r1(378 + 190 * Math.sin(ang))}
                    stroke={C.marigold}
                    strokeOpacity="0.07"
                    strokeWidth="1"
                  />
                );
              })}
              <text
                x="500"
                y="499"
                textAnchor="middle"
                fill={C.lantern}
                fillOpacity="0.85"
                style={{
                  fontFamily: SVG_DISPLAY_FONT,
                  fontSize: 10.5,
                  fontWeight: 600,
                  letterSpacing: "0.24em",
                }}
              >
                CENTRAL CHOWK
              </text>
            </g>

            {/* Golden lantern-lit campus walkways */}
            {CAMPUS_PATHWAYS.map(([fromId, toId, style]) => {
              const a = STAGE_NODES[fromId];
              const b = STAGE_NODES[toId];
              if (!a || !b) return null;
              const solid = style === "solid";
              const mx = r1((a.x + b.x) / 2);
              const my = r1((a.y + b.y) / 2);
              return (
                <g key={`${fromId}-${toId}`}>
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="rgba(255,183,3,0.06)"
                    strokeWidth={solid ? 18 : 12}
                    strokeLinecap="round"
                  />
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={solid ? "rgba(255,183,3,0.28)" : "rgba(255,183,3,0.32)"}
                    strokeWidth={solid ? 2.4 : 1.8}
                    strokeLinecap="round"
                    strokeDasharray={solid ? undefined : "6 9"}
                    className={solid || reduceMotion ? undefined : "csm-dash-slow"}
                  />
                  {/* lantern post */}
                  <circle cx={mx} cy={my} r="9" fill="url(#csm-lamp)" />
                  <circle cx={mx} cy={my} r="2.2" fill={C.lantern} fillOpacity="0.9" />
                </g>
              );
            })}

            {/* Compass rose */}
            <g transform="translate(925 66)">
              <circle r="34" fill="rgba(20,13,34,0.55)" stroke="rgba(255,183,3,0.4)" strokeWidth="1" />
              <circle r="25" fill="none" stroke="rgba(250,246,240,0.12)" strokeDasharray="2 4" />
              {Array.from({ length: 16 }).map((_, i) => {
                const ang = (i * 22.5 * Math.PI) / 180;
                const inner = i % 4 === 0 ? 27 : 30;
                return (
                  <line
                    key={i}
                    x1={r1(inner * Math.cos(ang))}
                    y1={r1(inner * Math.sin(ang))}
                    x2={r1(34 * Math.cos(ang))}
                    y2={r1(34 * Math.sin(ang))}
                    stroke="rgba(255,183,3,0.5)"
                    strokeWidth="1"
                  />
                );
              })}
              <polygon points="0,-28 5,0 -5,0" fill={C.marigold} />
              <polygon points="0,28 5,0 -5,0" fill="rgba(250,246,240,0.25)" />
              <polygon points="28,0 0,5 0,-5" fill="rgba(250,246,240,0.25)" />
              <polygon points="-28,0 0,5 0,-5" fill="rgba(250,246,240,0.25)" />
              <circle r="2.4" fill="#140D22" stroke={C.marigold} strokeWidth="1" />
              <text
                y="-40"
                textAnchor="middle"
                fill={C.marigold}
                style={{ fontFamily: SVG_MONO_FONT, fontSize: 10, fontWeight: 700 }}
              >
                N
              </text>
            </g>

            {/* Stage spotlight pools & warm lantern cones */}
            {venues.map((venue) => {
              const node = getNode(venue);
              const { toneKey, tone } = resolve(venue);
              return (
                <g key={`light-${venue.id}`}>
                  <ellipse
                    cx={node.x}
                    cy={node.y + 55}
                    rx="150"
                    ry="72"
                    fill={`url(#csm-pool-${toneKey})`}
                    opacity={tone.lightOpacity}
                  />
                  <polygon
                    points={`${node.x - 4},${node.y - 135} ${node.x + 4},${node.y - 135} ${node.x + 135},${node.y + 95} ${node.x - 135},${node.y + 95}`}
                    fill={`url(#csm-cone-${toneKey})`}
                    opacity={tone.lightOpacity}
                  />
                </g>
              );
            })}
          </svg>

          {/* Stage node cards: outer = positioning + hover group, inner = lifting glow card */}
          {venues.map((venue) => {
            const node = getNode(venue);
            const { ev, isClosed, tone, toneKey, closedVisual } = resolve(venue);
            const isHighlighted = highlightedVenueId === venue.id;
            const isLocked = ev?.schedule_status === "locked";
            const isSwapped = ev?.schedule_status === "swapped";
            const isMoved = ev?.schedule_status === "moved";

            return (
              <div
                key={venue.id}
                style={{
                  ...mapPct(node.x, node.y),
                  width: "18%",
                  minWidth: 150,
                  maxWidth: 200,
                }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 hover:z-30 focus-within:z-30 ${
                  isHighlighted ? "z-30" : "z-10"
                }`}
              >
                <div
                  role="button"
                  tabIndex={0}
                  data-glow
                  aria-label={`${venue.name}, ${tone.label.toLowerCase()}${
                    ev ? `, ${ev.event_name}` : ""
                  }. Open backstage pass.`}
                  onClick={() => openPass(venue.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openPass(venue.id);
                    }
                  }}
                  title={ev?.note ?? `${venue.name} (${venue.capacity} seats)`}
                  className={`glow-card relative cursor-pointer overflow-hidden rounded-xl border border-t-[#FAF6F0]/20 p-2 backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:scale-[1.02] group-hover:border-[#FFB703]/70 group-hover:shadow-[0_18px_38px_rgba(255,183,3,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] ${tone.card} ${
                    toneKey === "shifted" ? "csm-glow" : ""
                  } ${
                    isHighlighted
                      ? "scale-[1.04] ring-2 ring-[#FF4D6D] ring-offset-2 ring-offset-[#140D22]"
                      : ""
                  }`}
                >
                  <div className={closedVisual ? "opacity-50" : ""}>
                    {/* Silhouette beside live occupancy ring */}
                    <div className="flex items-center justify-between gap-2">
                      <StageSilhouette
                        kind={node.kind}
                        color={tone.hex}
                        dim={closedVisual}
                        className="h-8 w-[62px] shrink-0"
                      />
                      {ev ? (
                        <CrowdFillRing
                          attendance={ev.attendance}
                          capacity={venue.capacity}
                          color={tone.hex}
                        />
                      ) : (
                        <span
                          className={`${MONO} rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            isClosed
                              ? "bg-[#FF4D6D]/20 text-[#FF4D6D]"
                              : "bg-[#FAF6F0]/5 text-[#C9BEDA]"
                          }`}
                        >
                          {isClosed ? "CLOSED" : "OPEN"}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 min-w-0">
                      <div
                        className={`${DISPLAY} truncate text-[11px] font-bold uppercase tracking-wide text-[#FAF6F0]`}
                      >
                        {venue.name}
                      </div>
                      <div className={`${MONO} truncate text-[9px] text-[#C9BEDA]`}>
                        {venue.code} • {venue.capacity} cap
                      </div>
                    </div>

                    {ev ? (
                      <div className="mt-1.5 border-t border-[#FAF6F0]/10 pt-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`${MONO} text-[9px] font-bold text-[#DDD3E8]`}>
                            {ev.event_id} • P{ev.priority}
                          </span>
                          {isLocked && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#7C9CFF]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#7C9CFF]">
                              <Lock className="h-2.5 w-2.5" /> LOCKED
                            </span>
                          )}
                          {isSwapped && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#FFB703]/25 px-1.5 py-0.5 text-[9px] font-extrabold text-[#FFB703]">
                              <ArrowLeftRight className="h-2.5 w-2.5" /> SWAP
                            </span>
                          )}
                          {isMoved && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#10B981]/20 px-1.5 py-0.5 text-[9px] font-extrabold text-[#10B981]">
                              <MoveRight className="h-2.5 w-2.5" /> MOVED
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] font-bold text-[#FAF6F0]">
                          {ev.event_name}
                        </div>
                        <div
                          className={`${MONO} mt-0.5 flex items-center justify-between text-[9px] text-[#C9BEDA]`}
                        >
                          <span className="inline-flex items-center gap-1 text-[#10B981]">
                            <Users className="h-2.5 w-2.5" />
                            {ev.attendance}/{venue.capacity}
                          </span>
                          <span className="text-[#DDD3E8]">{formatINR(ev.total_cost)}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1.5 border-t border-[#FAF6F0]/10 pt-1.5 text-[10px] text-[#C9BEDA]">
                        {isClosed ? (
                          <span className="font-semibold text-[#FF4D6D]">
                            Barricaded — offline
                          </span>
                        ) : (
                          <span>
                            Standby stage •{" "}
                            <span className={MONO}>{formatINR(venue.cost)}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Closed: animated hazard stripes + barricade badge */}
                  {closedVisual && (
                    <>
                      <div
                        aria-hidden="true"
                        className="csm-hazard pointer-events-none absolute inset-0 opacity-[0.2]"
                      />
                      <div
                        aria-hidden="true"
                        className="csm-hazard pointer-events-none absolute inset-x-0 top-0 h-[7px]"
                      />
                      <div
                        aria-hidden="true"
                        className="csm-hazard pointer-events-none absolute inset-x-0 bottom-0 h-[7px]"
                      />
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span
                          className={`${DISPLAY} inline-flex -rotate-6 items-center gap-1 rounded-md border-2 border-[#FF4D6D] bg-[#140D22]/92 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.18em] text-[#FF4D6D] shadow-[0_0_22px_rgba(255,77,109,0.65)]`}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          STAGE CLOSED
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {/* Animated relocation beams (above cards, click-through) */}
          <svg
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            aria-hidden="true"
          >
            <defs>
              <filter id="csm-beam-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {beams.map((b) => (
              <g key={b.id}>
                <path
                  id={b.pathId}
                  d={b.d}
                  fill="none"
                  stroke={b.color}
                  strokeOpacity="0.18"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <path
                  d={b.d}
                  fill="none"
                  stroke={b.color}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeDasharray="10 7"
                  className={reduceMotion ? undefined : "csm-dash"}
                  filter="url(#csm-beam-glow)"
                />
                <circle
                  cx={b.sx}
                  cy={b.sy}
                  r="4.5"
                  fill="#140D22"
                  stroke={b.color}
                  strokeWidth="2"
                />
                <circle
                  cx={b.ex}
                  cy={b.ey}
                  r="5.5"
                  fill={b.color}
                  filter="url(#csm-beam-glow)"
                />

                {!reduceMotion && (
                  <>
                    <circle
                      cx={b.ex}
                      cy={b.ey}
                      r="6"
                      fill="none"
                      stroke={b.color}
                      strokeWidth="1.6"
                    >
                      <animate
                        attributeName="r"
                        values="6;24"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        values="0.85;0"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                    </circle>

                    {[
                      { delay: 0.6, r: 2.4, o: 0.35, fill: b.color },
                      { delay: 0.3, r: 3.4, o: 0.6, fill: b.color },
                      { delay: 0, r: 5, o: 1, fill: C.ivory },
                    ].map((p) => (
                      <circle
                        key={p.delay}
                        r={p.r}
                        fill={p.fill}
                        opacity={p.o}
                        filter="url(#csm-beam-glow)"
                      >
                        <animateMotion
                          dur="2.4s"
                          begin={`${p.delay}s`}
                          repeatCount="indefinite"
                        >
                          <mpath href={`#${b.pathId}`} />
                        </animateMotion>
                      </circle>
                    ))}
                  </>
                )}
              </g>
            ))}
          </svg>

          {/* Floating beam labels (clickable → destination stage pass) */}
          {beams.map((b) => (
            <button
              key={`pill-${b.id}`}
              type="button"
              onClick={() => openPass(b.toVenueId)}
              aria-label={`${b.isSwap ? "Smart swap" : "Rerouted"}: ${b.eventName}. Open destination stage pass.`}
              style={mapPct(b.mx, b.my)}
              className="absolute z-30 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-none"
            >
              <span
                className={`${DISPLAY} inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-[#140D22]/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition-transform duration-300 hover:scale-105 ${
                  b.isSwap
                    ? "border-[#FFB703] text-[#FFB703] shadow-[0_0_18px_rgba(255,183,3,0.45)]"
                    : "border-[#10B981] text-[#10B981] shadow-[0_0_18px_rgba(16,185,129,0.3)]"
                }`}
              >
                {b.isSwap ? "⚡ SMART SWAP" : "↻ REROUTED"}
                <span className={`${MONO} text-[9px] font-semibold text-[#DDD3E8]`}>
                  {b.eventId}
                  {b.slotHop ? ` • ${b.slotHop}` : ""}
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* Compact fallback grid for tablets / phones */}
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:hidden">
          {venues.map((venue) => {
            const node = getNode(venue);
            const { ev, isClosed, tone, closedVisual } = resolve(venue);
            return (
              <button
                key={venue.id}
                type="button"
                data-glow
                onClick={() => openPass(venue.id)}
                className={`glow-card relative cursor-pointer overflow-hidden rounded-xl border border-t-[#FAF6F0]/20 p-3 text-left transition-transform duration-300 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] ${tone.card}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <StageSilhouette
                    kind={node.kind}
                    color={tone.hex}
                    dim={closedVisual}
                    className="h-8 w-16 shrink-0"
                  />
                  <span
                    className={`${MONO} rounded-md px-1.5 py-0.5 text-[9px] font-bold`}
                    style={{
                      color: tone.hex,
                      backgroundColor: `${tone.hex}22`,
                    }}
                  >
                    {tone.label}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className={`${DISPLAY} text-xs font-bold text-[#FAF6F0]`}>
                    {venue.name}
                  </span>
                  <span className={`${MONO} text-[10px] text-[#C9BEDA]`}>
                    {venue.capacity} seats
                  </span>
                </div>
                {ev ? (
                  <div className="mt-2 text-xs font-semibold text-[#FFB703]">
                    <span className={MONO}>{ev.event_id}</span>: {ev.event_name}{" "}
                    <span className={`${MONO} text-[#C9BEDA]`}>
                      ({ev.attendance}/{venue.capacity})
                    </span>
                  </div>
                ) : (
                  <div
                    className={`mt-2 text-xs ${
                      isClosed ? "font-semibold text-[#FF4D6D]" : "text-[#C9BEDA]"
                    }`}
                  >
                    {isClosed ? "Stage closed — barricaded" : "Open stage"}
                  </div>
                )}
                {closedVisual && (
                  <div
                    aria-hidden="true"
                    className="csm-hazard pointer-events-none absolute inset-x-0 bottom-0 h-1.5"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Backstage Stage Pass (portal so it is never clipped by blur/overflow ancestors) */}
      {mounted && passVenue && passData
        ? createPortal(
            <BackstagePass
              venue={passVenue}
              node={passData.node}
              isClosed={passData.isClosed}
              activeSlot={activeSlot}
              eventHere={passData.eventHere}
              venueSchedule={passData.venueSchedule}
              relatedChanges={passData.relatedChanges}
              sortedSlots={sortedSlots}
              volSummary={volMap.get(activeSlotId)}
              activeSlotId={activeSlotId}
              onSelectSlot={onSelectSlot}
              onClose={closePass}
            />,
            document.body
          )
        : null}
    </div>
  );
}