"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils";
import type { MetricsData } from "@/lib/useWebSocket";

interface AttendanceChartProps {
  data: MetricsData[];
  className?: string;
}

export function AttendanceChart({ data, className }: AttendanceChartProps) {
  const chartData = data.map((d, i) => ({
    time: new Date(d.timestamp * 1000).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    students: d.current_student_count,
    total: d.current_total_count,
    index: i,
  }));

  // Thin down data for rendering performance
  const thinned =
    chartData.length > 100
      ? chartData.filter((_, i) => i % Math.ceil(chartData.length / 100) === 0)
      : chartData;

  return (
    <div className={cn("glass-card p-4", className)}>
      <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-4">
        Attendance Timeline
      </h3>
      <div className="h-[240px]">
        {thinned.length > 1 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={thinned}>
              <defs>
                <linearGradient id="attendanceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(148, 163, 184, 0.08)"
                vertical={false}
              />
              <XAxis
                dataKey="time"
                tick={{ fill: "#64748B", fontSize: 10 }}
                tickLine={false}
                axisLine={{ stroke: "rgba(148, 163, 184, 0.1)" }}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: "#64748B", fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  background: "rgba(17, 24, 39, 0.95)",
                  border: "1px solid rgba(59, 130, 246, 0.2)",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  fontSize: "12px",
                  color: "#F1F5F9",
                  backdropFilter: "blur(10px)",
                }}
                labelStyle={{ color: "#94A3B8", marginBottom: "4px" }}
              />
              <Area
                type="monotone"
                dataKey="students"
                stroke="#3B82F6"
                strokeWidth={2}
                fill="url(#attendanceGradient)"
                animationDuration={500}
                name="Students"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full text-[var(--text-muted)] text-xs">
            Waiting for data...
          </div>
        )}
      </div>
    </div>
  );
}
