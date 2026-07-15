"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils";
import type { EngagementData } from "@/lib/useWebSocket";

interface EngagementChartProps {
  data: EngagementData[];
  className?: string;
}

export function EngagementChart({ data, className }: EngagementChartProps) {
  const chartData = data.map((d, i) => ({
    time: new Date(d.timestamp * 1000).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    engagement: Math.round(d.engagement_percentage),
    movement: Math.round(d.movement_score),
    index: i,
  }));

  const thinned =
    chartData.length > 100
      ? chartData.filter((_, i) => i % Math.ceil(chartData.length / 100) === 0)
      : chartData;

  return (
    <div className={cn("glass-card p-4", className)}>
      <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-4">
        Engagement Trend
      </h3>
      <div className="h-[240px]">
        {thinned.length > 1 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={thinned}>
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
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                contentStyle={{
                  background: "rgba(17, 24, 39, 0.95)",
                  border: "1px solid rgba(16, 185, 129, 0.2)",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  fontSize: "12px",
                  color: "#F1F5F9",
                  backdropFilter: "blur(10px)",
                }}
                labelStyle={{ color: "#94A3B8", marginBottom: "4px" }}
              />
              <Line
                type="monotone"
                dataKey="engagement"
                stroke="#10B981"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: "#10B981", stroke: "#050810", strokeWidth: 2 }}
                name="Engagement %"
              />
              <Line
                type="monotone"
                dataKey="movement"
                stroke="#8B5CF6"
                strokeWidth={1.5}
                dot={false}
                strokeDasharray="4 4"
                activeDot={{ r: 3, fill: "#8B5CF6", stroke: "#050810", strokeWidth: 2 }}
                name="Movement Score"
              />
            </LineChart>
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
