"use client";

import React, {
  useRef,
  useState,
  useEffect,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { Ban, Flame, MapPin, Plus, Wallet, X } from "lucide-react";
import { CrisisDisruptions, FestivalEvent, Venue } from "@/lib/types";
import {
  CATEGORY_THEME,
  DISPLAY,
  DuotoneMedallion,
  MONO,
  formatINR,
  withAlpha,
} from "./festivalTheme";

interface CustomCrisisPopoverProps {
  venues: Venue[];
  events: FestivalEvent[];
  currentBudget: number;
  currentClosedVenues: string[];
  currentCancelledIds: string[];
  onApply: (disruptions: CrisisDisruptions) => void;
}

const BUDGET_PRESETS: { label: string; value: number }[] = [
  { label: "Baseline", value: 500000 },
  { label: "-30%", value: 350000 },
  { label: "-50%", value: 250000 },
];

function subscribeNoop(): () => void {
  return () => {};
}

export function CustomCrisisPopover({
  venues,
  events,
  currentBudget,
  currentClosedVenues,
  currentCancelledIds,
  onApply,
}: CustomCrisisPopoverProps) {
  const [open, setOpen] = useState(false);
  const [closedVenues, setClosedVenues] = useState<string[]>(currentClosedVenues);
  const [cancelledEventIds, setCancelledEventIds] =
    useState<string[]>(currentCancelledIds);
  const [revisedBudget, setRevisedBudget] = useState<string>(
    String(currentBudget)
  );

  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const panelRef = useRef<HTMLDivElement>(null);
  const budgetRef = useRef<HTMLInputElement>(null);

  const upcomingEvents = events.filter((e) => e.status !== "completed");

  const parsedBudget = Number(revisedBudget);
  const effectiveBudget =
    Number.isFinite(parsedBudget) && parsedBudget > 0
      ? parsedBudget
      : currentBudget;

  const handleOpen = () => {
    setClosedVenues(currentClosedVenues);
    setCancelledEventIds(currentCancelledIds);
    setRevisedBudget(String(currentBudget));
    setOpen(true);
  };

  const toggleVenue = (id: string) => {
    setClosedVenues((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
    );
  };

  const toggleEvent = (id: string) => {
    setCancelledEventIds((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      closed_venue_ids: closedVenues,
      cancelled_event_ids: cancelledEventIds,
      revised_budget: effectiveBudget,
      current_slot_order: 1,
      scenario_label: `Custom Crisis (${closedVenues.length} closed, ${formatINR(effectiveBudget)} cap)`,
    });
    setOpen(false);
  };

  // Modal behaviour: scroll lock, focus management, Esc-to-close, shortcut isolation
  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    budgetRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        return;
      }
      // Keep the page-level 1/2/3/R scenario shortcuts from firing behind the dialog.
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
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const focusables = panelRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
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

  const modal = (
    <div
      className="animate-royal-fade fixed inset-0 z-[9999] flex items-center justify-center bg-[#0B0617]/75 p-4 backdrop-blur-md"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      {/* Marigold → Saffron → Magenta luminous border */}
      <div className="animate-royal-pop w-full max-w-[580px] rounded-3xl bg-gradient-to-br from-[#FFB703] via-[#FB5607] to-[#F72585] p-[1.5px] shadow-[0_0_70px_rgba(247,37,133,0.35),0_0_110px_rgba(255,183,3,0.2)]">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="crisis-dialog-title"
          tabIndex={-1}
          onKeyDown={handleKeyDown}
          className="relative flex max-h-[88vh] flex-col overflow-hidden rounded-[22px] bg-[#1A1030]/[0.97] outline-none"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-44"
            style={{
              background:
                "radial-gradient(ellipse 70% 100% at 50% 0%, rgba(247,37,133,0.24), transparent 72%)",
            }}
          />

          {/* Header */}
          <div className="relative flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-3">
              <DuotoneMedallion icon={Flame} from="#FFB703" to="#F72585" size="md" />
              <div>
                <h3
                  id="crisis-dialog-title"
                  className={`${DISPLAY} text-lg font-bold leading-tight text-[#FAF6F0]`}
                >
                  Inject Custom Crisis
                </h3>
                <p className="text-[11px] text-[#C9BEDA]">
                  Close stages, cancel acts, cut the budget, then watch the
                  solver re-plan live.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close dialog"
              className="cursor-pointer rounded-lg border border-white/10 border-t-white/25 bg-white/5 p-1.5 text-[#DDD3E8] transition-colors hover:border-[#FF4D6D]/60 hover:text-[#FAF6F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="relative flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Budget */}
              <div>
                <label
                  htmlFor="crisis-budget"
                  className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-[#DDD3E8]"
                >
                  <DuotoneMedallion icon={Wallet} from="#10B981" to="#00BBF9" size="xs" />
                  Revised Budget (INR)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="crisis-budget"
                    ref={budgetRef}
                    type="number"
                    min={50000}
                    step={10000}
                    value={revisedBudget}
                    onChange={(e) => setRevisedBudget(e.target.value)}
                    className={`${MONO} min-w-[150px] flex-1 rounded-xl border border-white/15 bg-[#140D22] px-3 py-2 text-sm text-[#FAF6F0] focus:border-[#FFB703] focus:outline-none focus:ring-2 focus:ring-[#FFB703]/30`}
                  />
                  {BUDGET_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setRevisedBudget(String(p.value))}
                      className={`${MONO} cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                        Number(revisedBudget) === p.value
                          ? "border-[#FFB703] bg-[#FFB703]/20 text-[#FFD166]"
                          : "border-white/15 bg-white/[0.04] text-[#DDD3E8] hover:border-[#FFB703]/50"
                      }`}
                    >
                      {p.label} • {formatINR(p.value)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Close venues */}
              <div>
                <div className="mb-1.5 text-xs font-semibold text-[#DDD3E8]">
                  Close Venues{" "}
                  <span className={`${MONO} text-[#FFB703]`}>
                    ({closedVenues.length} selected)
                  </span>
                </div>
                <div className="grid max-h-44 grid-cols-2 gap-2 overflow-y-auto pr-1">
                  {venues.map((v) => {
                    const active = closedVenues.includes(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => toggleVenue(v.id)}
                        aria-pressed={active}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition-colors ${
                          active
                            ? "border-[#FF4D6D]/70 bg-[#FF4D6D]/15"
                            : "border-white/10 bg-[#140D22]/80 hover:border-[#00BBF9]/40"
                        }`}
                      >
                        <DuotoneMedallion
                          icon={active ? Ban : MapPin}
                          from={active ? "#FF4D6D" : "#00BBF9"}
                          to={active ? "#FB5607" : "#10B981"}
                          size="xs"
                        />
                        <span className="min-w-0 flex-1">
                          <span
                            className={`${DISPLAY} block truncate text-[11px] font-bold ${
                              active ? "text-[#FF8FA3]" : "text-[#FAF6F0]"
                            }`}
                          >
                            {v.name}
                          </span>
                          <span className={`${MONO} block text-[10px] text-[#9C8FAE]`}>
                            {v.code} • {v.capacity} seats
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cancel events */}
              <div>
                <div className="mb-1.5 text-xs font-semibold text-[#DDD3E8]">
                  Cancel Upcoming Event / Speaker{" "}
                  <span className={`${MONO} text-[#FFB703]`}>
                    ({cancelledEventIds.length} selected)
                  </span>
                </div>
                <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                  {upcomingEvents.map((ev) => {
                    const active = cancelledEventIds.includes(ev.id);
                    const theme = CATEGORY_THEME[ev.category];
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => toggleEvent(ev.id)}
                        aria-pressed={active}
                        className={`relative flex w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl border py-1.5 pl-3.5 pr-2.5 text-left transition-colors ${
                          active
                            ? "border-[#FF4D6D]/70 bg-[#FF4D6D]/15"
                            : "border-white/10 bg-[#140D22]/80 hover:border-white/30"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 left-0 w-1"
                          style={{
                            background: `linear-gradient(180deg, ${theme.from}, ${theme.to})`,
                          }}
                        />
                        <DuotoneMedallion
                          icon={theme.Icon}
                          from={theme.from}
                          to={theme.to}
                          size="xs"
                        />
                        <span
                          className={`min-w-0 flex-1 truncate text-[11px] ${
                            active ? "text-[#FF8FA3]" : "text-[#FAF6F0]"
                          }`}
                        >
                          <span className={`${MONO} mr-1.5 text-[#9C8FAE]`}>
                            {ev.id}
                          </span>
                          <span className="font-semibold">{ev.name}</span>
                        </span>
                        {active && (
                          <span className="rounded-full bg-[#FF4D6D]/25 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#FF4D6D]">
                            Cancel
                          </span>
                        )}
                        <span
                          className={`${MONO} shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold`}
                          style={{
                            color: theme.from,
                            backgroundColor: withAlpha(theme.from, 0.16),
                          }}
                        >
                          P{ev.priority}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#140D22]/70 px-5 py-3">
              <span className={`${MONO} text-[11px] text-[#C9BEDA]`}>
                {closedVenues.length} closed • {cancelledEventIds.length} cancelled •{" "}
                {formatINR(effectiveBudget)} cap
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="cursor-pointer rounded-xl border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-[#DDD3E8] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#FFB703] via-[#FB5607] to-[#F72585] px-4 py-1.5 text-xs font-extrabold text-[#140D22] shadow-[0_0_22px_rgba(247,37,133,0.4)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Apply &amp; Re-Solve
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        data-glow
        data-magnetic="4"
        onClick={() => (open ? setOpen(false) : handleOpen())}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="glow-card glow-btn relative inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#F72585]/60 border-t-white/25 bg-gradient-to-r from-[#FFB703]/18 to-[#F72585]/18 px-3.5 py-1.5 text-xs font-bold text-[#FFD166] transition-all duration-300 hover:from-[#FFB703]/30 hover:to-[#F72585]/30"
      >
        <span className="magnetic-label inline-flex items-center gap-1.5">
          <Plus className="h-3.5 w-3.5" />
          Custom Crisis
        </span>
      </button>

      {/* Portal to <body> so no sidebar, matrix or HUD stacking context can ever cover it */}
      {mounted && open ? createPortal(modal, document.body) : null}
    </>
  );
}