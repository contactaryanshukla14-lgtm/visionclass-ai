"use client";

import { cn } from "@/lib/utils";
import type { EngagementData } from "@/lib/useWebSocket";

interface EngagementPanelProps {
  engagement: EngagementData | null;
  className?: string;
}

function CircularProgress({
  value,
  size = 80,
  strokeWidth = 6,
  color,
  label,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  label: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="circular-progress" width={size} height={size}>
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={strokeWidth}
          />
          {/* Progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 6px ${color}40)` }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-bold font-data text-[var(--text-primary)]">
            {Math.round(value)}%
          </span>
        </div>
      </div>
      <span className="text-[10px] font-medium text-[var(--text-secondary)] uppercase tracking-wider">
        {label}
      </span>
    </div>
  );
}

function StatusBadge({ value, color }: { value: string; color: string }) {
  return (
    <span
      className={cn(
        "px-2.5 py-1 rounded-full text-xs font-medium",
        "border"
      )}
      style={{
        backgroundColor: `${color}15`,
        borderColor: `${color}30`,
        color: color,
      }}
    >
      {value}
    </span>
  );
}

export function EngagementPanel({ engagement, className }: EngagementPanelProps) {
  const engagementPct = engagement?.engagement_percentage ?? 0;
  const activity = engagement?.activity_level ?? "N/A";
  const attention = engagement?.attention_estimate ?? "N/A";
  const standing = engagement?.standing_count ?? 0;
  const sitting = engagement?.sitting_count ?? 0;

  const engagementColor =
    engagementPct >= 70 ? "#10B981" : engagementPct >= 40 ? "#F59E0B" : "#EF4444";
  const activityColor =
    activity === "High" ? "#F59E0B" : activity === "Moderate" ? "#3B82F6" : "#64748B";
  const attentionColor =
    attention === "High" ? "#10B981" : attention === "Moderate" ? "#F59E0B" : "#EF4444";

  return (
    <div className={cn("glass-card p-4", className)}>
      <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-4">
        Engagement Estimates
      </h3>

      <div className="flex items-center justify-around mb-4">
        <CircularProgress
          value={engagementPct}
          color={engagementColor}
          label="Engagement"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col items-center p-2 rounded-lg bg-[var(--bg-card)]/50">
          <span className="text-[10px] text-[var(--text-muted)] mb-1">Activity</span>
          <StatusBadge value={activity} color={activityColor} />
        </div>
        <div className="flex flex-col items-center p-2 rounded-lg bg-[var(--bg-card)]/50">
          <span className="text-[10px] text-[var(--text-muted)] mb-1">Attention</span>
          <StatusBadge value={attention} color={attentionColor} />
        </div>
        <div className="flex flex-col items-center p-2 rounded-lg bg-[var(--bg-card)]/50">
          <span className="text-[10px] text-[var(--text-muted)] mb-1">Standing</span>
          <span className="text-sm font-bold font-data text-[var(--text-primary)]">
            {standing}
          </span>
        </div>
        <div className="flex flex-col items-center p-2 rounded-lg bg-[var(--bg-card)]/50">
          <span className="text-[10px] text-[var(--text-muted)] mb-1">Sitting</span>
          <span className="text-sm font-bold font-data text-[var(--text-primary)]">
            {sitting}
          </span>
        </div>
      </div>

      <p className="text-[9px] text-[var(--text-muted)] text-center mt-3 italic">
        * Estimates derived from observable movement patterns
      </p>
    </div>
  );
}
