"use client";

import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatsCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  subtitle?: string;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  color?: "blue" | "amber" | "green" | "red" | "purple";
  className?: string;
}

const colorMap = {
  blue: {
    icon: "text-blue-400",
    glow: "group-hover:shadow-blue-500/20",
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
    accent: "text-blue-400",
  },
  amber: {
    icon: "text-amber-400",
    glow: "group-hover:shadow-amber-500/20",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    accent: "text-amber-400",
  },
  green: {
    icon: "text-emerald-400",
    glow: "group-hover:shadow-emerald-500/20",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    accent: "text-emerald-400",
  },
  red: {
    icon: "text-red-400",
    glow: "group-hover:shadow-red-500/20",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
    accent: "text-red-400",
  },
  purple: {
    icon: "text-purple-400",
    glow: "group-hover:shadow-purple-500/20",
    bg: "bg-purple-500/10",
    border: "border-purple-500/20",
    accent: "text-purple-400",
  },
};

export function StatsCard({
  icon: Icon,
  label,
  value,
  subtitle,
  trend,
  trendValue,
  color = "blue",
  className,
}: StatsCardProps) {
  const colors = colorMap[color];

  return (
    <div
      className={cn(
        "glass-card group p-4 relative overflow-hidden cursor-default",
        "transition-all duration-300",
        "hover:translate-y-[-2px]",
        className
      )}
    >
      {/* Background glow effect */}
      <div
        className={cn(
          "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500",
          "bg-gradient-to-br",
          color === "blue" && "from-blue-500/5 to-transparent",
          color === "amber" && "from-amber-500/5 to-transparent",
          color === "green" && "from-emerald-500/5 to-transparent",
          color === "red" && "from-red-500/5 to-transparent",
          color === "purple" && "from-purple-500/5 to-transparent"
        )}
      />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div
            className={cn(
              "w-9 h-9 rounded-lg flex items-center justify-center",
              colors.bg,
              "border",
              colors.border
            )}
          >
            <Icon className={cn("w-4.5 h-4.5", colors.icon)} />
          </div>
          {trend && trendValue && (
            <span
              className={cn(
                "text-xs font-medium font-data px-2 py-0.5 rounded-full",
                trend === "up" && "bg-emerald-500/10 text-emerald-400",
                trend === "down" && "bg-red-500/10 text-red-400",
                trend === "neutral" && "bg-[var(--bg-card)] text-[var(--text-muted)]"
              )}
            >
              {trend === "up" && "↑ "}
              {trend === "down" && "↓ "}
              {trendValue}
            </span>
          )}
        </div>

        <p className="text-2xl font-bold font-data text-[var(--text-primary)] leading-none mb-1">
          {value}
        </p>
        <p className="text-xs text-[var(--text-secondary)] font-medium">
          {label}
        </p>
        {subtitle && (
          <p className="text-[10px] text-[var(--text-muted)] mt-1">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
