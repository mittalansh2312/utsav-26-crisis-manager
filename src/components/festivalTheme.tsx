import React from "react";
import {
  Cpu,
  Crown,
  Gamepad2,
  Music,
  Palette,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { EventCategory } from "@/lib/types";

/* -------------------------------------------------------------------------- */
/*  Typography helpers (class strings so Tailwind can see them)               */
/* -------------------------------------------------------------------------- */

export const DISPLAY = "font-[family-name:var(--font-display)]";
export const MONO = "font-[family-name:var(--font-mono)] tabular-nums";

/* -------------------------------------------------------------------------- */
/*  Royal Twilight palette                                                    */
/* -------------------------------------------------------------------------- */

export const PALETTE = {
  marigold: "#FFB703",
  marigoldSoft: "#FFD166",
  rose: "#F72585",
  saffron: "#FB5607",
  peacock: "#00BBF9",
  emerald: "#10B981",
  amethyst: "#A78BFA",
  crimson: "#FF4D6D",
  lapis: "#7C9CFF",
  ivory: "#FAF6F0",
  lilac: "#DDD3E8",
  mist: "#C9BEDA",
  dim: "#9C8FAE",
  aubergine: "#140D22",
  plum: "#1E1431",
  plumRaised: "#2A1B42",
} as const;

/* -------------------------------------------------------------------------- */
/*  Category / track theme                                                    */
/* -------------------------------------------------------------------------- */

export interface CategoryTheme {
  /** Raw category name from the data */
  label: string;
  /** Festival-facing track name */
  track: string;
  from: string;
  to: string;
  Icon: LucideIcon;
}

export const CATEGORY_THEME: Record<EventCategory, CategoryTheme> = {
  Speaker: {
    label: "Speaker",
    track: "Flagship",
    from: "#FFB703",
    to: "#FFD166",
    Icon: Crown,
  },
  "Pro-Show": {
    label: "Pro-Show",
    track: "Pro-Shows",
    from: "#F72585",
    to: "#FB5607",
    Icon: Music,
  },
  Cultural: {
    label: "Cultural",
    track: "Cultural",
    from: "#FF5FA8",
    to: "#D946EF",
    Icon: Palette,
  },
  Tech: {
    label: "Tech",
    track: "Tech & Robotics",
    from: "#00BBF9",
    to: "#2DD4BF",
    Icon: Cpu,
  },
  Esports: {
    label: "Esports",
    track: "Esports",
    from: "#10B981",
    to: "#A3E635",
    Icon: Gamepad2,
  },
  Workshop: {
    label: "Workshop",
    track: "Workshops",
    from: "#A78BFA",
    to: "#7C3AED",
    Icon: Wrench,
  },
};

export const TRACK_ORDER: EventCategory[] = [
  "Speaker",
  "Pro-Show",
  "Cultural",
  "Tech",
  "Esports",
  "Workshop",
];

/* -------------------------------------------------------------------------- */
/*  Color + money helpers (deterministic: identical on server and client)     */
/* -------------------------------------------------------------------------- */

export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Indian-grouping rupees, e.g. ₹3,50,000 */
export function formatINR(amount: number): string {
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

function trimNumber(value: number): string {
  return Number(value.toFixed(1)).toString();
}

/** Compact rupees for badges, e.g. ₹25k, ₹2.5k, ₹1.2L */
export function compactINR(amount: number): string {
  const n = Math.round(amount);
  if (n >= 100000) return `₹${trimNumber(n / 100000)}L`;
  if (n >= 1000) return `₹${trimNumber(n / 1000)}k`;
  return `₹${n}`;
}

/* -------------------------------------------------------------------------- */
/*  Duotone icon medallion                                                    */
/* -------------------------------------------------------------------------- */

type MedallionSize = "xs" | "sm" | "md" | "lg";

const MEDALLION_SIZES: Record<MedallionSize, { box: string; icon: string }> = {
  xs: { box: "h-6 w-6 rounded-lg", icon: "h-3 w-3" },
  sm: { box: "h-8 w-8 rounded-xl", icon: "h-4 w-4" },
  md: { box: "h-10 w-10 rounded-xl", icon: "h-5 w-5" },
  lg: { box: "h-12 w-12 rounded-xl", icon: "h-6 w-6" },
};

interface DuotoneMedallionProps {
  icon: LucideIcon;
  from: string;
  to?: string;
  size?: MedallionSize;
  className?: string;
}

/**
 * Tactile rounded badge: gradient tint, inner radial glow, luminous top-edge highlight,
 * and a duotone icon (colored stroke + translucent second-tone fill).
 */
export function DuotoneMedallion({
  icon: Icon,
  from,
  to,
  size = "sm",
  className = "",
}: DuotoneMedallionProps) {
  const second = to ?? from;
  const dims = MEDALLION_SIZES[size];

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-white/10 border-t-white/25 ${dims.box} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${withAlpha(from, 0.36)}, ${withAlpha(second, 0.12)})`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.16), 0 4px 14px ${withAlpha(from, 0.24)}`,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 28% 18%, ${withAlpha(second, 0.5)}, transparent 62%)`,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1.5 top-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)",
        }}
      />
      <Icon
        className={`relative ${dims.icon}`}
        strokeWidth={2.1}
        fill={withAlpha(second, 0.3)}
        style={{
          color: from,
          filter: `drop-shadow(0 0 4px ${withAlpha(from, 0.55)})`,
        }}
      />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Category pill                                                             */
/* -------------------------------------------------------------------------- */

export function CategoryPill({
  category,
  count,
  size = "md",
}: {
  category: EventCategory;
  count?: number;
  size?: "sm" | "md";
}) {
  const t = CATEGORY_THEME[category];
  const Icon = t.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold uppercase tracking-wide ${
        size === "sm" ? "px-2 py-0.5 text-[9px]" : "px-2.5 py-1 text-[10px]"
      }`}
      style={{
        color: t.from,
        borderColor: withAlpha(t.from, 0.5),
        backgroundImage: `linear-gradient(90deg, ${withAlpha(t.from, 0.22)}, ${withAlpha(t.to, 0.1)})`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.18), 0 0 14px ${withAlpha(t.from, 0.18)}`,
      }}
    >
      <Icon
        className={size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3"}
        strokeWidth={2.3}
      />
      {t.track}
      {typeof count === "number" && (
        <span
          className={`${MONO} rounded-full px-1.5 text-[10px] text-[#FAF6F0]`}
          style={{ backgroundColor: withAlpha(t.from, 0.28) }}
        >
          {count}
        </span>
      )}
    </span>
  );
}