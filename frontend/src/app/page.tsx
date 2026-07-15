"use client";

import { AppShell, useWS } from "@/components/AppShell";
import { LiveFeed } from "@/components/LiveFeed";
import { StatsCard } from "@/components/StatsCard";
import { EngagementPanel } from "@/components/EngagementPanel";
import { AISummary } from "@/components/AISummary";
import { AttendanceChart } from "@/components/AttendanceChart";
import {
  Users,
  BarChart3,
  GraduationCap,
  Clock,
  ArrowUpDown,
  Armchair,
  Play,
  Square,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDuration } from "@/lib/utils";

function LiveMonitorContent() {
  const ws = useWS();

  return (
    <div className="p-4 lg:p-6 space-y-4">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            Live Monitor
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Real-time classroom analysis
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Camera selector */}
          {ws.cameras.length > 0 && (
            <select
              className="text-xs bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] rounded-lg px-3 py-2 cursor-pointer focus:outline-none focus:border-blue-500/50"
              defaultValue={0}
              id="camera-select"
            >
              {ws.cameras.map((cam) => (
                <option key={cam.index} value={cam.index}>
                  {cam.name} ({cam.resolution})
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => ws.refreshCameras()}
            className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-primary)] transition-all cursor-pointer"
            title="Refresh cameras"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {ws.isStreaming ? (
            <button
              onClick={() => ws.stopStream()}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 transition-all text-sm font-medium cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              Stop Camera
            </button>
          ) : (
            <button
              onClick={() => {
                const select = document.getElementById(
                  "camera-select"
                ) as HTMLSelectElement | null;
                const camIdx = select ? parseInt(select.value, 10) : 0;
                ws.startStream(camIdx);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500/20 transition-all text-sm font-medium animate-pulse-glow cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Start Camera
            </button>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Live Feed (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <LiveFeed
            frame={ws.currentFrame}
            isStreaming={ws.isStreaming}
            fps={ws.metrics?.fps}
            latencyMs={ws.metrics?.detection_latency_ms}
          />

          {/* Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatsCard
              icon={Users}
              label="Students"
              value={ws.metrics?.current_student_count ?? 0}
              subtitle={`Max: ${ws.metrics?.max_attendance ?? 0}`}
              color="blue"
            />
            <StatsCard
              icon={BarChart3}
              label="Occupancy"
              value={`${Math.round(ws.metrics?.occupancy_percentage ?? 0)}%`}
              subtitle={`Capacity: ${ws.metrics?.classroom_capacity ?? 40}`}
              color="amber"
            />
            <StatsCard
              icon={GraduationCap}
              label="Teacher"
              value={ws.metrics?.teacher_present ? "Present" : "Absent"}
              color={ws.metrics?.teacher_present ? "green" : "red"}
            />
            <StatsCard
              icon={Clock}
              label="Duration"
              value={formatDuration(ws.metrics?.session_duration_seconds ?? 0)}
              color="purple"
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatsCard
              icon={ArrowUpDown}
              label="Entries"
              value={ws.metrics?.total_entries ?? 0}
              color="green"
            />
            <StatsCard
              icon={ArrowUpDown}
              label="Exits"
              value={ws.metrics?.total_exits ?? 0}
              color="red"
            />
            <StatsCard
              icon={Users}
              label="Unique Persons"
              value={ws.metrics?.total_unique_persons ?? 0}
              color="purple"
            />
            <StatsCard
              icon={Armchair}
              label="Chairs Detected"
              value={ws.metrics?.total_chairs_detected ?? 0}
              color="blue"
            />
          </div>

          {/* Mini Attendance Chart */}
          <AttendanceChart data={ws.metricsHistory} />
        </div>

        {/* Right: Panels (1 col) */}
        <div className="space-y-4">
          <EngagementPanel engagement={ws.engagement} />
          <AISummary
            metrics={ws.metrics}
            engagement={ws.engagement}
            isStreaming={ws.isStreaming}
          />
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <AppShell>
      <LiveMonitorContent />
    </AppShell>
  );
}
