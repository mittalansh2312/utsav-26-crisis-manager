"use client";

import React from "react";
import {
  ArrowLeftRight,
  Ban,
  Clock,
  MoveRight,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import {
  ChangeLogEntry,
  EventCategory,
  SlotVolunteerSummary,
} from "@/lib/types";
import {
  CATEGORY_THEME,
  DISPLAY,
  DuotoneMedallion,
  MONO,
} from "./festivalTheme";

interface DecisionTraceSidebarProps {
  scenarioLabel: string;
  changeLog: ChangeLogEntry[];
  volunteerBreakdown: SlotVolunteerSummary[];
  highlightedEventId: string | null;
  onSelectChangeLogEntry: (entry: ChangeLogEntry) => void;
  /** Optional: lets each log entry pick up its track color */
  categoryByEvent?: Record<string, EventCategory>;
}

const CARD =
  "min-w-0 overflow-hidden rounded-2xl border border-[#FAF6F0]/[0.08] border-t-white/25 bg-[#1E1431]/85 shadow-[0_12px_40px_rgba(10,5,20,0.55)] backdrop-blur-xl";

export function DecisionTraceSidebar({
  scenarioLabel,
  changeLog,
  volunteerBreakdown,
  highlightedEventId,
  onSelectChangeLogEntry,
  categoryByEvent,
}: DecisionTraceSidebarProps) {
  return (
    <aside className="min-w-0 space-y-4">
      {/* Live Decision Trace */}
      <div className={CARD}>
        <div
          className="border-b border-white/10 px-4 py-3"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 80% 140% at 0% 0%, rgba(255,183,3,0.18), transparent 62%), radial-gradient(ellipse 60% 140% at 100% 0%, rgba(247,37,133,0.16), transparent 62%)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <DuotoneMedallion icon={Sparkles} from="#FFB703" to="#F72585" size="sm" />
              <h2 className={`${DISPLAY} text-sm font-bold text-[#FAF6F0]`}>
                Live Decision Trace
              </h2>
            </div>
            <span
              className={`${MONO} rounded-full border border-[#FFB703]/40 bg-[#FFB703]/18 px-2 py-0.5 text-[11px] font-bold text-[#FFD166]`}
            >
              {changeLog.length}
            </span>
          </div>
          <p className="mt-1 truncate text-[11px] text-[#C9BEDA]">
            {scenarioLabel}
          </p>
        </div>

        <div className="max-h-[450px] divide-y divide-white/[0.07] overflow-y-auto">
          {changeLog.length === 0 ? (
            <div className="px-4 py-9 text-center">
              <div className="mx-auto w-fit">
                <DuotoneMedallion icon={ShieldCheck} from="#10B981" to="#00BBF9" size="lg" />
              </div>
              <p className="mt-3 text-xs font-semibold text-[#FAF6F0]">
                Baseline Optimal State
              </p>
              <p className="mt-1 text-[11px] text-[#C9BEDA]">
                Trigger a crisis step below to watch the Campus Stage Map
                re-optimize in real time.
              </p>
            </div>
          ) : (
            changeLog.map((entry) => {
              const isSwap = entry.action === "swapped";
              const isCancel = entry.action === "cancelled";
              const isSelected = highlightedEventId === entry.event_id;

              const actionTint = isSwap
                ? { from: "#FFB703", to: "#FB5607", Icon: ArrowLeftRight }
                : isCancel
                ? { from: "#FF4D6D", to: "#F72585", Icon: Ban }
                : { from: "#00BBF9", to: "#10B981", Icon: MoveRight };

              const category = categoryByEvent?.[entry.event_id];
              const theme = category ? CATEGORY_THEME[category] : undefined;
              const barFrom = theme?.from ?? actionTint.from;
              const barTo = theme?.to ?? actionTint.to;

              return (
                <button
                  key={entry.id}
                  type="button"
                  data-glow
                  onClick={() => onSelectChangeLogEntry(entry)}
                  className={`glow-card relative w-full cursor-pointer p-3.5 pl-5 text-left transition-colors ${
                    isSelected ? "bg-[#F72585]/14" : "hover:bg-white/[0.03]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1"
                    style={{
                      background: `linear-gradient(180deg, ${barFrom}, ${barTo})`,
                    }}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <DuotoneMedallion
                        icon={actionTint.Icon}
                        from={actionTint.from}
                        to={actionTint.to}
                        size="xs"
                      />
                      <span
                        className={`${MONO} text-[11px] font-bold text-[#DDD3E8]`}
                      >
                        {entry.event_id}
                      </span>
                    </span>
                    {isSwap && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#FFB703]/60 bg-gradient-to-r from-[#FFB703]/28 to-[#F72585]/22 px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FFD166] shadow-[0_0_12px_rgba(255,183,3,0.45)]">
                        ⚡ Smart Swap
                      </span>
                    )}
                    {entry.action === "moved" && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#00BBF9]/55 bg-[#00BBF9]/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#5EDBFF]">
                        <MoveRight className="h-2.5 w-2.5" /> Moved
                      </span>
                    )}
                    {isCancel && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#FF4D6D]/55 bg-[#FF4D6D]/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FF8FA3]">
                        <Ban className="h-2.5 w-2.5" /> Cancelled
                      </span>
                    )}
                  </div>

                  <div
                    className={`${DISPLAY} mt-1.5 text-xs font-bold text-[#FAF6F0]`}
                  >
                    {entry.event_name}
                  </div>

                  <div
                    className={`${MONO} mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#C9BEDA]`}
                  >
                    <span className="rounded bg-white/[0.07] px-1.5 py-0.5 text-[#DDD3E8]">
                      {entry.from.venue_code} •{" "}
                      {entry.from.slot_label.split("•")[0].trim()}
                    </span>
                    <span>→</span>
                    {entry.to ? (
                      <span className="rounded bg-[#FFB703]/15 px-1.5 py-0.5 text-[#FFD166]">
                        {entry.to.venue_code} •{" "}
                        {entry.to.slot_label.split("•")[0].trim()}
                      </span>
                    ) : (
                      <span className="rounded bg-[#FF4D6D]/15 px-1.5 py-0.5 text-[#FF8FA3]">
                        CANCELLED
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-[11px] leading-relaxed text-[#DDD3E8]">
                    {entry.reason}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Per-Slot Volunteer Shift Meter */}
      <div className={`${CARD} p-4`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <DuotoneMedallion icon={Users} from="#F72585" to="#A78BFA" size="sm" />
            <h3
              className={`${DISPLAY} text-xs font-bold uppercase tracking-wider text-[#FAF6F0]`}
            >
              Volunteer Shift Audit
            </h3>
          </div>
          <span className={`${MONO} text-[11px] text-[#C9BEDA]`}>
            Cap: 50 / slot
          </span>
        </div>

        <div className="space-y-3">
          {volunteerBreakdown.map((vb) => {
            const pct = Math.min(
              100,
              Math.round((vb.deployed_volunteers / vb.volunteer_limit) * 100)
            );
            return (
              <div key={vb.slot_id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
                  <span className="flex min-w-0 items-center gap-1.5 font-medium text-[#DDD3E8]">
                    <DuotoneMedallion icon={Clock} from="#00BBF9" to="#10B981" size="xs" />
                    <span className="truncate">{vb.slot_label}</span>
                  </span>
                  <span className={`${MONO} shrink-0 text-[#DDD3E8]`}>
                    <span className="font-bold text-[#34D399]">
                      {vb.deployed_volunteers}
                    </span>
                    /{vb.volunteer_limit} ({vb.unassigned_volunteers} standby)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      pct >= 90
                        ? "bg-gradient-to-r from-[#FFB703] to-[#F72585]"
                        : "bg-gradient-to-r from-[#10B981] via-[#00BBF9] to-[#FFB703]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}