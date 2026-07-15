"use client";

import { AppShell, useWS } from "@/components/AppShell";
import { StatsCard } from "@/components/StatsCard";
import { AttendanceChart } from "@/components/AttendanceChart";
import { OccupancyChart } from "@/components/OccupancyChart";
import { EngagementChart } from "@/components/EngagementChart";
import {
  TrendingUp,
  Users,
  BarChart3,
  Clock,
  ArrowUpDown,
  Brain,
} from "lucide-react";
import { formatDuration } from "@/lib/utils";

function AnalyticsContent() {
  const ws = useWS();

  const avgAttendance = ws.metrics?.avg_attendance ?? 0;
  const maxAttendance = ws.metrics?.max_attendance ?? 0;
  const avgOccupancy =
    ws.metricsHistory.length > 0
      ? ws.metricsHistory.reduce((sum, m) => sum + m.occupancy_percentage, 0) /
        ws.metricsHistory.length
      : 0;
  const sessionDuration = ws.metrics?.session_duration_seconds ?? 0;
  const totalEntries = ws.metrics?.total_entries ?? 0;
  const totalExits = ws.metrics?.total_exits ?? 0;
  const avgEngagement =
    ws.engagementHistory.length > 0
      ? ws.engagementHistory.reduce(
          (sum, e) => sum + e.engagement_percentage,
          0
        ) / ws.engagementHistory.length
      : 0;

  return (
    <div className="p-4 lg:p-6 space-y-4">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          Analytics
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          Classroom metrics and trends
        </p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatsCard
          icon={TrendingUp}
          label="Peak Attendance"
          value={maxAttendance}
          color="blue"
        />
        <StatsCard
          icon={Users}
          label="Avg Attendance"
          value={Math.round(avgAttendance)}
          color="blue"
        />
        <StatsCard
          icon={BarChart3}
          label="Avg Occupancy"
          value={`${Math.round(avgOccupancy)}%`}
          color="amber"
        />
        <StatsCard
          icon={Clock}
          label="Session Duration"
          value={formatDuration(sessionDuration)}
          color="purple"
        />
        <StatsCard
          icon={ArrowUpDown}
          label="Total Movement"
          value={`${totalEntries}↑ ${totalExits}↓`}
          color="green"
        />
        <StatsCard
          icon={Brain}
          label="Avg Engagement"
          value={`${Math.round(avgEngagement)}%`}
          color="green"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AttendanceChart data={ws.metricsHistory} />
        <OccupancyChart data={ws.metricsHistory} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EngagementChart data={ws.engagementHistory} />

        {/* AI Insights Panel */}
        <div className="glass-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="w-4 h-4 text-purple-400" />
            <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
              AI Insights
            </h3>
          </div>

          <div className="space-y-3">
            {ws.metricsHistory.length > 10 ? (
              <>
                <InsightCard
                  title="Attendance Trend"
                  text={
                    maxAttendance > avgAttendance * 1.2
                      ? `Peak attendance (${maxAttendance}) significantly exceeded the average (${Math.round(avgAttendance)}), suggesting fluctuating class participation.`
                      : `Attendance has been relatively stable with a peak of ${maxAttendance} and average of ${Math.round(avgAttendance)} students.`
                  }
                />
                <InsightCard
                  title="Occupancy Analysis"
                  text={
                    avgOccupancy > 75
                      ? `Classroom is well-utilized at ${Math.round(avgOccupancy)}% average occupancy. Consider this room for larger classes.`
                      : avgOccupancy > 40
                      ? `Moderate occupancy at ${Math.round(avgOccupancy)}%. Room usage is reasonable for this class size.`
                      : `Low occupancy at ${Math.round(avgOccupancy)}%. This classroom may be oversized for this group.`
                  }
                />
                <InsightCard
                  title="Engagement Summary"
                  text={
                    avgEngagement >= 70
                      ? `High engagement observed (${Math.round(avgEngagement)}%). Students appear attentive with minimal disruptive movement.`
                      : avgEngagement >= 40
                      ? `Moderate engagement (${Math.round(avgEngagement)}%). Some movement observed — this is typical for interactive sessions.`
                      : `Low engagement estimated (${Math.round(avgEngagement)}%). Significant movement detected — consider reviewing teaching approach.`
                  }
                />
              </>
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">
                {ws.isStreaming
                  ? "Collecting data for insights... (need at least 10 data points)"
                  : "Start camera to generate AI insights"}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InsightCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="p-3 rounded-lg bg-[var(--bg-card)]/50 border border-[var(--border-subtle)]">
      <p className="text-[10px] font-semibold text-purple-400 uppercase tracking-wider mb-1">
        {title}
      </p>
      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
        {text}
      </p>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <AppShell>
      <AnalyticsContent />
    </AppShell>
  );
}
