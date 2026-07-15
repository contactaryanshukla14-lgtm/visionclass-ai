"use client";

import { useState, useEffect } from "react";
import { Brain, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface AISummaryProps {
  metrics: any;
  engagement: any;
  isStreaming: boolean;
  className?: string;
}

interface SummaryEntry {
  timestamp: Date;
  text: string;
}

export function AISummary({
  metrics,
  engagement,
  isStreaming,
  className,
}: AISummaryProps) {
  const [summaries, setSummaries] = useState<SummaryEntry[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // Generate local summaries based on metrics (no API call needed for basic summaries)
  useEffect(() => {
    if (!isStreaming || !metrics) return;

    const interval = setInterval(() => {
      generateLocalSummary();
    }, 150000); // Every 2.5 minutes

    // Generate initial summary after 10 seconds
    const timeout = setTimeout(() => {
      generateLocalSummary();
    }, 10000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [isStreaming]);

  // Update summaries when metrics change significantly
  useEffect(() => {
    if (!metrics || summaries.length > 0) return;
    if (isStreaming && metrics.current_student_count > 0) {
      generateLocalSummary();
    }
  }, [metrics?.current_student_count]);

  const generateLocalSummary = () => {
    if (!metrics) return;
    setIsGenerating(true);

    const lines: string[] = [];
    const studentCount = metrics.current_student_count || 0;
    const occupancy = metrics.occupancy_percentage || 0;
    const teacherPresent = metrics.teacher_present;
    const engagementPct = engagement?.engagement_percentage || 0;
    const activity = engagement?.activity_level || "Unknown";
    const maxAttendance = metrics.max_attendance || 0;

    if (studentCount > 0) {
      lines.push(`${studentCount} student${studentCount !== 1 ? "s" : ""} currently detected.`);
    } else {
      lines.push("No students currently detected in the classroom.");
    }

    if (occupancy > 80) {
      lines.push(`Classroom is near full capacity (${occupancy.toFixed(0)}% occupied).`);
    } else if (occupancy > 50) {
      lines.push(`Classroom occupancy is moderate at ${occupancy.toFixed(0)}%.`);
    } else if (occupancy > 0) {
      lines.push(`Classroom occupancy is low at ${occupancy.toFixed(0)}%.`);
    }

    lines.push(teacherPresent ? "Teacher is present in the classroom." : "No teacher detected.");

    if (engagementPct >= 70) {
      lines.push(`Engagement is high (${engagementPct.toFixed(0)}%). Students appear attentive.`);
    } else if (engagementPct >= 40) {
      lines.push(`Engagement is moderate (${engagementPct.toFixed(0)}%). Activity level: ${activity}.`);
    } else if (engagementPct > 0) {
      lines.push(`Engagement is low (${engagementPct.toFixed(0)}%). Increased movement observed.`);
    }

    if (maxAttendance > studentCount && studentCount > 0) {
      lines.push(`Peak attendance was ${maxAttendance} students.`);
    }

    const summary: SummaryEntry = {
      timestamp: new Date(),
      text: lines.join(" "),
    };

    setSummaries((prev) => [summary, ...prev].slice(0, 10));

    setTimeout(() => setIsGenerating(false), 500);
  };

  return (
    <div className={cn("glass-card p-4", className)}>
      <div className="flex items-center gap-2 mb-3">
        <Brain className="w-4 h-4 text-purple-400" />
        <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
          AI Summary
        </h3>
        {isGenerating && (
          <div className="flex gap-1 ml-auto">
            <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: "0ms" }} />
            <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: "150ms" }} />
            <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: "300ms" }} />
          </div>
        )}
      </div>

      <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
        {summaries.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] italic">
            {isStreaming
              ? "AI summary will appear shortly..."
              : "Start camera to generate AI summaries"}
          </p>
        ) : (
          summaries.map((entry, i) => (
            <div
              key={i}
              className={cn(
                "p-3 rounded-lg bg-[var(--bg-card)]/50 border border-[var(--border-subtle)]",
                i === 0 && "animate-fade-in border-purple-500/20"
              )}
            >
              <div className="flex items-center gap-1.5 mb-1.5">
                <Clock className="w-3 h-3 text-[var(--text-muted)]" />
                <span className="text-[10px] font-data text-[var(--text-muted)]">
                  {entry.timestamp.toLocaleTimeString()}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {entry.text}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
