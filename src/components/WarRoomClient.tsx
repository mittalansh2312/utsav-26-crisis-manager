"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  Download,
  Grid3X3,
  LayoutGrid,
  Lock,
  Map as MapIcon,
  Radio,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  UserCheck,
  Users,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { getBaselineSolverInput } from "@/lib/festivalData";
import { solveFestivalSchedule } from "@/lib/solver";
import {
  ChangeLogEntry,
  CrisisDisruptions,
  EventCategory,
  SolverInput,
  SolverOutput,
} from "@/lib/types";
import { CampusStageMap } from "./CampusStageMap";
import { CustomCrisisPopover } from "./CustomCrisisPopover";
import { DecisionTraceSidebar } from "./DecisionTraceSidebar";
import { JudgeJsonRunner } from "./JudgeJsonRunner";
import { ScheduleGrid } from "./ScheduleGrid";
import {
  CATEGORY_THEME,
  CategoryPill,
  DISPLAY,
  DuotoneMedallion,
  MONO,
  TRACK_ORDER,
  formatINR,
  withAlpha,
} from "./festivalTheme";

interface WarRoomClientProps {
  initialOutput: SolverOutput;
}

type StepKey = "baseline" | "step1" | "step2" | "step3" | "custom";

/* Shared surface: jewel-plum glass with a luminous top-edge light */
const CARD_BASE =
  "rounded-2xl border border-[#FAF6F0]/[0.08] border-t-white/25 bg-[#1E1431]/85 shadow-[0_12px_38px_rgba(10,5,20,0.55)] backdrop-blur-xl";

/**
 * Festive cursor layer (document-level, no React re-renders):
 *  - [data-glow]     → writes --mouse-x / --mouse-y so the diya edge-glow follows the cursor
 *                      (skipped inside [data-glow-local], e.g. the schedule matrix tracks its own)
 *  - [data-magnetic] → writes --mag-x / --mag-y so .magnetic-label glides toward the cursor
 */
function useFestiveCursor() {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;
    let pending: PointerEvent | null = null;
    let activeMagnet: HTMLElement | null = null;

    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const resetMagnet = (el: HTMLElement) => {
      el.style.setProperty("--mag-x", "0px");
      el.style.setProperty("--mag-y", "0px");
    };

    const process = () => {
      rafId = 0;
      const e = pending;
      pending = null;
      if (!e) return;

      const target = e.target instanceof Element ? e.target : null;

      const glowEl = target?.closest<HTMLElement>("[data-glow]") ?? null;
      if (glowEl && !glowEl.closest("[data-glow-local]")) {
        const rect = glowEl.getBoundingClientRect();
        glowEl.style.setProperty("--mouse-x", `${Math.round(e.clientX - rect.left)}px`);
        glowEl.style.setProperty("--mouse-y", `${Math.round(e.clientY - rect.top)}px`);
      }

      const magnetEl =
        e.pointerType === "touch" || reduceMotion.matches
          ? null
          : target?.closest<HTMLElement>("[data-magnetic]") ?? null;

      if (activeMagnet && activeMagnet !== magnetEl) {
        resetMagnet(activeMagnet);
        activeMagnet = null;
      }

      if (magnetEl) {
        activeMagnet = magnetEl;
        const rect = magnetEl.getBoundingClientRect();
        const strength = Number(magnetEl.dataset.magnetic) || 5;
        const nx = clamp((e.clientX - (rect.left + rect.width / 2)) / Math.max(1, rect.width / 2));
        const ny = clamp((e.clientY - (rect.top + rect.height / 2)) / Math.max(1, rect.height / 2));
        magnetEl.style.setProperty("--mag-x", `${(nx * strength).toFixed(2)}px`);
        magnetEl.style.setProperty("--mag-y", `${(ny * strength * 0.6).toFixed(2)}px`);
      }
    };

    const onMove = (e: PointerEvent) => {
      pending = e;
      if (!rafId) rafId = requestAnimationFrame(process);
    };

    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget && activeMagnet) {
        resetMagnet(activeMagnet);
        activeMagnet = null;
      }
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseout", onOut);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseout", onOut);
      if (rafId) cancelAnimationFrame(rafId);
      if (activeMagnet) resetMagnet(activeMagnet);
    };
  }, []);
}

function FestiveToranMotif() {
  const palette = ["#FFB703", "#F72585", "#00BBF9", "#FB5607", "#10B981"];
  return (
    <svg
      className="pointer-events-none h-4 w-full opacity-70"
      preserveAspectRatio="none"
      viewBox="0 0 1200 24"
      fill="none"
      aria-hidden="true"
    >
      {Array.from({ length: 24 }).map((_, i) => {
        const x = i * 50;
        const color = palette[i % palette.length];
        const bead = palette[(i + 2) % palette.length];
        return (
          <g key={i}>
            <path
              d={`M ${x} 0 Q ${x + 25} 20 ${x + 50} 0`}
              stroke={color}
              strokeWidth="1.6"
              fill="none"
            />
            <circle cx={x + 25} cy={13} r="2.6" fill={bead} />
          </g>
        );
      })}
    </svg>
  );
}

function RuleChip({
  icon,
  label,
  detail,
  ok,
}: {
  icon: LucideIcon;
  label: string;
  detail: string;
  ok: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2 rounded-xl border border-t-white/25 py-1 pl-1.5 pr-3 ${
        ok
          ? "border-[#10B981]/30 bg-[#10B981]/[0.09]"
          : "border-[#FF4D6D]/45 bg-[#FF4D6D]/[0.13]"
      }`}
    >
      <DuotoneMedallion
        icon={icon}
        from={ok ? "#10B981" : "#FF4D6D"}
        to={ok ? "#00BBF9" : "#FB5607"}
        size="xs"
      />
      <div className="leading-tight">
        <div
          className={`${DISPLAY} text-[11px] font-bold tracking-wide ${
            ok ? "text-[#34D399]" : "text-[#FF8FA3]"
          }`}
        >
          {label}
        </div>
        <div className={`${MONO} text-[10px] text-[#C9BEDA]`}>{detail}</div>
      </div>
    </div>
  );
}

function KpiCard({
  icon,
  from,
  to,
  label,
  badge,
  children,
}: {
  icon: LucideIcon;
  from: string;
  to: string;
  label: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      data-glow
      className={`${CARD_BASE} glow-card relative overflow-hidden p-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5`}
      style={{
        backgroundImage: `linear-gradient(160deg, ${withAlpha(from, 0.16)}, transparent 55%)`,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-0.5"
        style={{ background: `linear-gradient(90deg, ${from}, ${to})` }}
      />
      <div className="flex items-start gap-3">
        <DuotoneMedallion icon={icon} from={from} to={to} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#DDD3E8]">{label}</span>
            {badge}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function HudButton({
  keyLabel,
  label,
  kbdColor,
  hoverClass,
  onClick,
}: {
  keyLabel: string;
  label: string;
  kbdColor: string;
  hoverClass: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-glow
      data-magnetic="4"
      onClick={onClick}
      className={`glow-card glow-btn relative inline-flex cursor-pointer items-center rounded-xl border border-white/10 border-t-white/25 bg-[#140D22] px-2.5 py-1 text-[11px] font-semibold text-[#FAF6F0] transition-colors duration-300 ${hoverClass}`}
    >
      <span className="magnetic-label inline-flex items-center gap-1.5">
        <kbd
          className={`${MONO} rounded px-1.5 py-0.5 text-[10px] font-bold`}
          style={{ color: kbdColor, backgroundColor: withAlpha(kbdColor, 0.22) }}
        >
          {keyLabel}
        </kbd>
        {label}
      </span>
    </button>
  );
}

export function WarRoomClient({ initialOutput }: WarRoomClientProps) {
  useFestiveCursor();

  const [activeTab, setActiveTab] = useState<
    "campus-map" | "matrix" | "json-runner"
  >("campus-map");
  const [activeStep, setActiveStep] = useState<StepKey>("baseline");
  const [activeSlotId, setActiveSlotId] = useState<string>("slot-3");
  const [highlightedVenueId, setHighlightedVenueId] = useState<string | null>(
    null
  );
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(
    null
  );

  const [currentInput, setCurrentInput] = useState<SolverInput>(() =>
    getBaselineSolverInput()
  );
  const [output, setOutput] = useState<SolverOutput>(initialOutput);
  const [prevOutput, setPrevOutput] = useState<SolverOutput | null>(null);

  const runWithDisruptions = useCallback(
    (
      disruptions: CrisisDisruptions,
      stepKey: StepKey,
      diffFromPrevious = true,
      focusSlotId?: string
    ) => {
      const base = getBaselineSolverInput();
      const nextInput: SolverInput = {
        ...base,
        disruptions: {
          ...base.disruptions,
          ...disruptions,
        },
        previous_schedule:
          diffFromPrevious && stepKey !== "baseline"
            ? output.schedule
            : undefined,
      };
      const solved = solveFestivalSchedule(nextInput);
      setPrevOutput(stepKey === "baseline" ? null : output);
      setCurrentInput(nextInput);
      setOutput(solved);
      setActiveStep(stepKey);
      setHighlightedVenueId(null);
      setHighlightedEventId(null);

      if (focusSlotId) {
        setActiveSlotId(focusSlotId);
      } else if (solved.change_log.length > 0) {
        const firstSwap = solved.change_log.find(
          (c) => c.action === "swapped" || c.action === "moved"
        );
        if (firstSwap) {
          setActiveSlotId(firstSwap.to?.slot_id ?? firstSwap.from.slot_id);
        }
      }
    },
    [output]
  );

  const handleReset = useCallback(() => {
    runWithDisruptions(
      {
        closed_venue_ids: [],
        cancelled_event_ids: [],
        cancelled_speakers: [],
        revised_budget: 500000,
        current_slot_order: 1,
        scenario_label: "Baseline Festival Schedule (30 Events)",
      },
      "baseline",
      false,
      "slot-3"
    );
  }, [runWithDisruptions]);

  const handleStep1 = useCallback(() => {
    runWithDisruptions(
      {
        closed_venue_ids: [],
        cancelled_event_ids: ["EVT-08"],
        cancelled_speakers: [],
        revised_budget: 500000,
        current_slot_order: 1,
        scenario_label: "Step 1: Keynote Speaker Cancels (EVT-08)",
      },
      "step1",
      true,
      "slot-2"
    );
  }, [runWithDisruptions]);

  const handleStep2 = useCallback(() => {
    runWithDisruptions(
      {
        closed_venue_ids: ["v-audi-a", "v-sac-hall"],
        cancelled_event_ids: ["EVT-08"],
        cancelled_speakers: [],
        revised_budget: 500000,
        current_slot_order: 1,
        scenario_label:
          "Step 2: 2 Venues Closed (AUD-A & SAC-H) — Smart Swap Active",
      },
      "step2",
      true,
      "slot-3"
    );
  }, [runWithDisruptions]);

  const handleStep3 = useCallback(() => {
    runWithDisruptions(
      {
        closed_venue_ids: ["v-audi-a", "v-sac-hall"],
        cancelled_event_ids: ["EVT-08"],
        cancelled_speakers: [],
        revised_budget: 350000,
        current_slot_order: 1,
        scenario_label:
          "Step 3: Sponsor Pulls Out (-30% Budget -> ₹3,50,000 Cap)",
      },
      "step3",
      true
    );
  }, [runWithDisruptions]);

  const handleSelectChangeLogEntry = (entry: ChangeLogEntry) => {
    const targetSlot = entry.to?.slot_id ?? entry.from.slot_id;
    const targetVenue = entry.to?.venue_id ?? entry.from.venue_id;
    setActiveSlotId(targetSlot);
    setHighlightedVenueId(targetVenue);
    setHighlightedEventId(entry.event_id);
    if (activeTab === "json-runner") {
      setActiveTab("campus-map");
    }
  };

  const handleDownloadPlan = useCallback(() => {
    const payload = {
      festival: output.festival_name,
      exported_at: new Date().toISOString(),
      scenario: output.scenario_label,
      scenario_step: activeStep,
      summary: {
        budget: output.budget,
        total_spend: output.total_spend,
        remaining_funds: output.remaining_funds,
        events_running: output.events_running,
        events_total: output.events_total,
        events_cancelled: output.events_cancelled,
        peak_deployed_volunteers: output.peak_deployed_volunteers,
        total_volunteers: output.total_volunteers,
        closed_venue_ids: output.closed_venue_ids,
      },
      constraint_audit: output.constraint_audit,
      schedule: output.schedule,
      cancelled_events: output.cancelled_events,
      change_log: output.change_log,
      volunteer_breakdown: output.volunteer_breakdown,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `utsav26-revised-plan-${activeStep}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, [output, activeStep]);

  // Keyboard shortcuts: [1], [2], [3], [R]
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "1") {
        e.preventDefault();
        handleStep1();
      } else if (e.key === "2") {
        e.preventDefault();
        handleStep2();
      } else if (e.key === "3") {
        e.preventDefault();
        handleStep3();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        handleReset();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleReset, handleStep1, handleStep2, handleStep3]);

  // Track (category) intelligence for color-coded UI
  const categoryByEvent = useMemo(() => {
    const m: Record<string, EventCategory> = {};
    for (const s of output.schedule) m[s.event_id] = s.category;
    for (const c of output.cancelled_events) m[c.event_id] = c.category;
    return m;
  }, [output.schedule, output.cancelled_events]);

  const trackCounts = useMemo(() => {
    const counts: Record<EventCategory, number> = {
      Speaker: 0,
      "Pro-Show": 0,
      Cultural: 0,
      Tech: 0,
      Esports: 0,
      Workshop: 0,
    };
    for (const s of output.schedule) counts[s.category] += 1;
    return counts;
  }, [output.schedule]);

  const trackTotal = Math.max(1, output.schedule.length);

  const eventsDelta = prevOutput
    ? output.events_running - prevOutput.events_running
    : 0;
  const remainingDelta = prevOutput
    ? output.remaining_funds - prevOutput.remaining_funds
    : 0;
  const volDelta = prevOutput
    ? output.peak_deployed_volunteers - prevOutput.peak_deployed_volunteers
    : 0;

  const budgetUsedPct = Math.min(
    100,
    Math.round((output.total_spend / Math.max(1, output.budget)) * 100)
  );

  const audit = output.constraint_audit;

  const tickerMessages = [
    `DISPATCH: ${output.scenario_label}`,
    `AUDIT: ${audit.feasible ? "100% FEASIBLE • 0 CONFLICTS" : `${audit.conflicts} CONFLICTS`}`,
    `EVENTS: ${output.events_running}/${output.events_total} RUNNING (${output.events_cancelled} CANCELLED)`,
    `BUDGET: ${formatINR(output.total_spend)} SPENT • ${formatINR(output.remaining_funds)} REMAINING`,
    `VOLUNTEERS: ${output.peak_deployed_volunteers}/${output.total_volunteers} PEAK DEPLOYED • ${output.unassigned_volunteers} STANDBY`,
    ...output.change_log
      .slice(0, 3)
      .map((c) => `${c.action.toUpperCase()}: ${c.event_name} — ${c.reason}`),
  ];

  const stepBtn = (
    key: StepKey,
    activeClasses: string,
    hoverClass: string
  ): string =>
    `glow-card glow-btn relative inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-t-white/25 px-3 py-1.5 text-xs font-bold transition-all duration-300 ${
      activeStep === key
        ? activeClasses
        : `border-white/10 bg-[#140D22]/80 text-[#FAF6F0] ${hoverClass}`
    }`;

  const tabBtn = (tab: "campus-map" | "matrix" | "json-runner"): string =>
    `glow-card glow-btn relative inline-flex cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-300 ${
      activeTab === tab
        ? "bg-gradient-to-r from-[#FFB703] to-[#F72585] text-[#140D22] shadow-[0_0_20px_rgba(247,37,133,0.4)]"
        : "text-[#DDD3E8] hover:text-[#FAF6F0]"
    }`;

  return (
    <div
      className={[
        "relative min-h-screen overflow-x-hidden pb-32 text-[#FAF6F0]",
        // Route JetBrains Mono + tabular-nums to every .font-mono-num in child components
        "[&_.font-mono-num]:font-[family-name:var(--font-mono)]",
        "[&_.font-mono-num]:tabular-nums",
        // Route Space Grotesk to stage / section headings rendered by child components
        "[&_h2]:font-[family-name:var(--font-display)]",
        "[&_h3]:font-[family-name:var(--font-display)]",
        "[&_h4]:font-[family-name:var(--font-display)]",
      ].join(" ")}
    >
      {/* Royal Twilight canvas: layered jewel washes + architectural grid */}
      <div
        aria-hidden="true"
        className="royal-canvas pointer-events-none fixed inset-0 z-0"
      />
      <div
        aria-hidden="true"
        className="royal-grid pointer-events-none fixed inset-0 z-0 opacity-[0.04]"
      />

      {/* Top LIVE WALKIE-TALKIE ALERT Ticker */}
      <div className="relative z-20 overflow-hidden border-b border-[#FFB703]/30 bg-[#170F28]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center">
          <div
            className={`${DISPLAY} z-10 flex shrink-0 items-center gap-2 border-r border-[#FFB703]/30 bg-gradient-to-r from-[#FFB703] via-[#FB5607] to-[#F72585] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#140D22]`}
          >
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            Live Walkie-Talkie Alert
          </div>
          <div className="relative flex-1 overflow-hidden py-1.5">
            <div
              className={`animate-ticker whitespace-nowrap text-xs font-medium text-[#FAF6F0] ${MONO}`}
            >
              {[...tickerMessages, ...tickerMessages].map((msg, idx) => (
                <span key={idx} className="mx-6 inline-flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: [
                        "#FFB703",
                        "#F72585",
                        "#00BBF9",
                        "#FB5607",
                      ][idx % 4],
                    }}
                  />
                  {msg}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Header with Festive Toran Motif */}
      <header className="relative z-20 border-b border-white/10 border-t border-t-white/20 bg-[#1A1230]/80 backdrop-blur-xl">
        <FestiveToranMotif />
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-4 pb-4 pt-1 sm:px-6">
          <div className="flex items-center gap-3.5">
            <DuotoneMedallion icon={Sparkles} from="#FFB703" to="#F72585" size="lg" />
            <div>
              <div className="flex items-center gap-2.5">
                <h1
                  data-magnetic="7"
                  className={`${DISPLAY} -mx-1.5 cursor-default select-none px-1.5 py-0.5 text-3xl font-bold tracking-tight`}
                >
                  <span className="magnetic-label bg-gradient-to-r from-[#FFB703] via-[#FFE3A3] to-[#F72585] bg-clip-text text-transparent">
                    UTSAV ’26
                  </span>
                </h1>
                <span
                  className={`${DISPLAY} rounded-full border border-[#F72585]/55 bg-[#F72585]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FF7AB6]`}
                >
                  Chaos Control
                </span>
              </div>
              <p className="text-xs text-[#C9BEDA]">
                Live Festival Stage Map & Crisis Rescheduler • Deterministic
                Constraint Engine
              </p>
            </div>
          </div>

          {/* 3-View Navigation Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 border-t-white/25 bg-[#140D22]/75 p-1.5 backdrop-blur-md">
            <button
              type="button"
              data-glow
              onClick={() => setActiveTab("campus-map")}
              className={tabBtn("campus-map")}
            >
              <DuotoneMedallion icon={MapIcon} from="#00BBF9" to="#10B981" size="xs" />
              Campus Stage Map
            </button>
            <button
              type="button"
              data-glow
              onClick={() => setActiveTab("matrix")}
              className={tabBtn("matrix")}
            >
              <DuotoneMedallion icon={Grid3X3} from="#A78BFA" to="#F72585" size="xs" />
              Schedule Matrix
            </button>
            <button
              type="button"
              data-glow
              onClick={() => setActiveTab("json-runner")}
              className={tabBtn("json-runner")}
            >
              <DuotoneMedallion icon={Terminal} from="#FFB703" to="#FB5607" size="xs" />
              Judge JSON Runner
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1600px] space-y-5 px-4 py-5 pb-32 sm:px-6">
        {/* 4 Hard Rules Enforced: guarantee bar + export */}
        <section
          className={`${CARD_BASE} flex flex-wrap items-center justify-between gap-3 px-4 py-3`}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 pr-1">
              <Lock className="h-4 w-4 text-[#FFB703]" />
              <span
                className={`${DISPLAY} text-xs font-bold uppercase tracking-wider text-[#FFB703]`}
              >
                4 Hard Rules Enforced
              </span>
            </div>
            <RuleChip
              icon={Users}
              label="Capacity"
              detail={`${audit.capacity_violations} violations`}
              ok={audit.capacity_violations === 0}
            />
            <RuleChip
              icon={LayoutGrid}
              label="One Event / Room"
              detail={`${audit.double_bookings} double-bookings`}
              ok={audit.double_bookings === 0}
            />
            <RuleChip
              icon={UserCheck}
              label="Volunteer Limit"
              detail={`${audit.volunteer_overflows} overflows`}
              ok={audit.volunteer_overflows === 0}
            />
            <RuleChip
              icon={Wallet}
              label="Budget Cap"
              detail={audit.budget_exceeded ? "exceeded" : "within cap"}
              ok={!audit.budget_exceeded}
            />
            <span className="hidden items-center gap-1 text-[11px] text-[#C9BEDA] lg:inline-flex">
              <Lock className="h-3 w-3 text-[#9C8FAE]" />
              Completed events stay frozen
              <span className={`${MONO} text-[#DDD3E8]`}>
                ({audit.locked_violations} breaches)
              </span>
            </span>
          </div>

          <button
            type="button"
            data-glow
            onClick={handleDownloadPlan}
            className={`${DISPLAY} glow-card glow-btn relative inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#FFB703]/60 border-t-white/25 bg-gradient-to-r from-[#FFB703]/20 to-[#F72585]/20 px-3.5 py-2 text-xs font-bold text-[#FFD166] shadow-[0_0_20px_rgba(255,183,3,0.18)] transition-all duration-300 hover:from-[#FFB703]/30 hover:to-[#F72585]/30`}
          >
            <Download className="h-4 w-4" />
            Download Revised Plan (.json)
          </button>
        </section>

        {/* Top Telemetry Bar (4 jewel KPI cards) */}
        <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {/* 1. Events Running */}
          <KpiCard
            icon={CalendarCheck}
            from="#FFB703"
            to="#FB5607"
            label="Events Running"
            badge={
              eventsDelta !== 0 ? (
                <span
                  className={`${MONO} rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    eventsDelta < 0
                      ? "bg-[#FF4D6D]/20 text-[#FF8FA3]"
                      : "bg-[#10B981]/20 text-[#34D399]"
                  }`}
                >
                  {eventsDelta > 0 ? `+${eventsDelta}` : eventsDelta} vs prev
                </span>
              ) : (
                <span
                  className={`${MONO} rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[11px] font-bold text-[#34D399]`}
                >
                  Live
                </span>
              )
            }
          >
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className={`${MONO} text-2xl font-extrabold text-[#FAF6F0]`}>
                {output.events_running}/{output.events_total}
              </span>
              <span className="text-xs text-[#C9BEDA]">
                (<span className={MONO}>{output.events_cancelled}</span>{" "}
                cancelled)
              </span>
            </div>
          </KpiCard>

          {/* 2. Budget Remaining */}
          <KpiCard
            icon={Wallet}
            from="#10B981"
            to="#00BBF9"
            label="Budget Remaining"
            badge={
              remainingDelta !== 0 ? (
                <span
                  className={`${MONO} rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    remainingDelta < 0
                      ? "bg-[#FF4D6D]/20 text-[#FF8FA3]"
                      : "bg-[#10B981]/20 text-[#34D399]"
                  }`}
                >
                  {remainingDelta > 0 ? "+" : ""}
                  {formatINR(remainingDelta)}
                </span>
              ) : undefined
            }
          >
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className={`${MONO} text-2xl font-extrabold text-[#FFD166]`}>
                {formatINR(output.remaining_funds)}
              </span>
              <span className={`${MONO} text-xs text-[#C9BEDA]`}>
                / {formatINR(output.budget)}
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  budgetUsedPct > 95
                    ? "bg-gradient-to-r from-[#FFB703] to-[#F72585]"
                    : "bg-gradient-to-r from-[#10B981] via-[#00BBF9] to-[#FFB703]"
                }`}
                style={{ width: `${budgetUsedPct}%` }}
              />
            </div>
          </KpiCard>

          {/* 3. Volunteer Pool */}
          <KpiCard
            icon={Users}
            from="#F72585"
            to="#A78BFA"
            label="Volunteer Pool"
            badge={
              volDelta !== 0 ? (
                <span
                  className={`${MONO} rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[11px] font-bold text-[#34D399]`}
                >
                  {volDelta > 0 ? `+${volDelta}` : volDelta} peak
                </span>
              ) : undefined
            }
          >
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className={`${MONO} text-2xl font-extrabold text-[#FAF6F0]`}>
                {output.peak_deployed_volunteers}/{output.total_volunteers}
              </span>
              <span className="text-xs text-[#C9BEDA]">
                deployed,{" "}
                <span className={MONO}>{output.unassigned_volunteers}</span>{" "}
                standby
              </span>
            </div>
          </KpiCard>

          {/* 4. Constraint Audit */}
          <KpiCard
            icon={audit.feasible ? ShieldCheck : ShieldAlert}
            from={audit.feasible ? "#00BBF9" : "#FF4D6D"}
            to={audit.feasible ? "#10B981" : "#FB5607"}
            label="Constraint Audit"
            badge={
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#34D399]">
                <Zap className="h-3 w-3" />
                Zero-Drift
              </span>
            }
          >
            <div className="mt-1.5">
              {audit.feasible ? (
                <>
                  <div className={`${MONO} text-sm font-extrabold text-[#34D399]`}>
                    100% FEASIBLE • 0 CONFLICTS
                  </div>
                  <div className="text-[11px] text-[#C9BEDA]">
                    Cap, Room, Vol & Budget Hard-Checked
                  </div>
                </>
              ) : (
                <>
                  <div className={`${MONO} text-sm font-extrabold text-[#FF8FA3]`}>
                    {audit.conflicts} CONFLICTS DETECTED
                  </div>
                  <div className="text-[11px] text-[#C9BEDA]">
                    Review budget or locked event constraints
                  </div>
                </>
              )}
            </div>
          </KpiCard>
        </section>

        {/* Festival Tracks: color-coded category key with live counts */}
        <section className={`${CARD_BASE} px-4 py-3`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#FFB703]" />
              <span
                className={`${DISPLAY} text-xs font-bold uppercase tracking-wider text-[#FFB703]`}
              >
                Festival Tracks
              </span>
            </span>
            {TRACK_ORDER.map((cat) => (
              <CategoryPill key={cat} category={cat} count={trackCounts[cat]} />
            ))}
          </div>
          <div className="mt-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            {TRACK_ORDER.map((cat) =>
              trackCounts[cat] > 0 ? (
                <div
                  key={cat}
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${(trackCounts[cat] / trackTotal) * 100}%`,
                    background: `linear-gradient(90deg, ${CATEGORY_THEME[cat].from}, ${CATEGORY_THEME[cat].to})`,
                  }}
                />
              ) : null
            )}
          </div>
        </section>

        {activeTab !== "json-runner" ? (
          <>
            {/* Interactive Scenario Bar */}
            <section
              className={`${CARD_BASE} flex flex-wrap items-center justify-between gap-3 px-4 py-3`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-glow
                  onClick={handleReset}
                  className={stepBtn(
                    "baseline",
                    "border-[#10B981] bg-[#10B981]/15 text-[#34D399]",
                    "hover:border-[#10B981]/60"
                  )}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Baseline
                </button>

                <button
                  type="button"
                  data-glow
                  onClick={handleStep1}
                  className={stepBtn(
                    "step1",
                    "border-[#FFB703] bg-[#FFB703]/20 text-[#FFD166]",
                    "hover:border-[#FFB703]/60"
                  )}
                >
                  Step 1: Keynote Speaker Cancels
                </button>

                <button
                  type="button"
                  data-glow
                  onClick={handleStep2}
                  className={stepBtn(
                    "step2",
                    "border-[#FB5607] bg-[#FB5607]/20 text-[#FFA66B] shadow-[0_0_16px_rgba(251,86,7,0.3)]",
                    "hover:border-[#FB5607]/60"
                  )}
                >
                  Step 2: Close 2 Venues (Triggers Smart Swap)
                </button>

                <button
                  type="button"
                  data-glow
                  onClick={handleStep3}
                  className={stepBtn(
                    "step3",
                    "border-[#F72585] bg-[#F72585]/20 text-[#FF7AB6]",
                    "hover:border-[#F72585]/60"
                  )}
                >
                  Step 3: Sponsor Pulls Out (-30% Budget)
                </button>
              </div>

              <CustomCrisisPopover
                venues={currentInput.venues}
                events={currentInput.events}
                currentBudget={output.budget}
                currentClosedVenues={output.closed_venue_ids}
                currentCancelledIds={
                  currentInput.disruptions?.cancelled_event_ids ?? []
                }
                onApply={(d) => runWithDisruptions(d, "custom", true)}
              />
            </section>

            {/* Main Workspace. min-w-0 lets the matrix scroll sideways instead of pushing into the sidebar. */}
            <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="min-w-0 xl:col-span-9">
                {activeTab === "campus-map" ? (
                  <CampusStageMap
                    venues={currentInput.venues}
                    slots={currentInput.slots}
                    schedule={output.schedule}
                    changeLog={output.change_log}
                    closedVenueIds={output.closed_venue_ids}
                    volunteerBreakdown={output.volunteer_breakdown}
                    activeSlotId={activeSlotId}
                    onSelectSlot={(sId) => {
                      setActiveSlotId(sId);
                      setHighlightedVenueId(null);
                      setHighlightedEventId(null);
                    }}
                    highlightedVenueId={highlightedVenueId}
                    onSelectVenue={(vId) => setHighlightedVenueId(vId)}
                  />
                ) : (
                  <ScheduleGrid
                    venues={currentInput.venues}
                    slots={currentInput.slots}
                    schedule={output.schedule}
                    cancelledEvents={output.cancelled_events}
                    closedVenueIds={output.closed_venue_ids}
                    volunteerBreakdown={output.volunteer_breakdown}
                  />
                )}
              </div>

              <div className="min-w-0 xl:col-span-3">
                <DecisionTraceSidebar
                  scenarioLabel={output.scenario_label}
                  changeLog={output.change_log}
                  volunteerBreakdown={output.volunteer_breakdown}
                  highlightedEventId={highlightedEventId}
                  onSelectChangeLogEntry={handleSelectChangeLogEntry}
                  categoryByEvent={categoryByEvent}
                />
              </div>
            </section>
          </>
        ) : (
          <JudgeJsonRunner currentInput={currentInput} initialOutput={output} />
        )}

        {/* Spacer guarantees the floating Director HUD never covers the last content */}
        <div aria-hidden="true" className="h-8" />
      </main>

      {/* Floating Bottom Director HUD */}
      <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#FFB703]/35 border-t-white/25 bg-[#1E1431]/95 px-4 py-2.5 shadow-[0_12px_45px_rgba(10,5,20,0.85)] backdrop-blur-xl">
          <div
            className={`${DISPLAY} flex items-center gap-2 text-xs font-bold tracking-wide text-[#FFB703]`}
          >
            <DuotoneMedallion icon={Zap} from="#FFB703" to="#F72585" size="xs" />
            <span>DIRECTOR HUD</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <HudButton
              keyLabel="1"
              label="Speaker Cancels"
              kbdColor="#FFB703"
              hoverClass="hover:border-[#FFB703]/70"
              onClick={handleStep1}
            />
            <HudButton
              keyLabel="2"
              label="Close 2 Venues"
              kbdColor="#FB5607"
              hoverClass="hover:border-[#FB5607]/70"
              onClick={handleStep2}
            />
            <HudButton
              keyLabel="3"
              label="-30% Budget Cut"
              kbdColor="#F72585"
              hoverClass="hover:border-[#F72585]/70"
              onClick={handleStep3}
            />
            <HudButton
              keyLabel="R"
              label="Reset"
              kbdColor="#10B981"
              hoverClass="hover:border-[#10B981]/70"
              onClick={handleReset}
            />
          </div>
        </div>
      </div>
    </div>
  );
}