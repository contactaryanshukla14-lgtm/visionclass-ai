"use client";

import { useState, useEffect } from "react";
import { AppShell, useWS } from "@/components/AppShell";
import {
  FileText,
  Download,
  Trash2,
  Plus,
  X,
  Clock,
  Users,
  BarChart3,
  Brain,
  Loader2,
} from "lucide-react";
import { cn, formatDuration } from "@/lib/utils";
import { getReports, deleteReport, createReport } from "@/lib/api";

interface Report {
  id: number;
  session_id: number;
  created_at: string;
  title: string;
  report_type: string;
  summary_text: string;
  insights_text: string;
  recommendations_text: string;
  full_html: string;
  metrics_json: any;
}

function ReportsContent() {
  const ws = useWS();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [previewReport, setPreviewReport] = useState<Report | null>(null);

  // Fetch reports on mount
  useEffect(() => {
    fetchReports();
  }, []);

  async function fetchReports() {
    try {
      setLoading(true);
      const data = await getReports();
      setReports(data.reports);
    } catch (e) {
      console.error("Failed to fetch reports:", e);
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateReport() {
    if (!ws.sessionId || !ws.metrics) return;

    setGenerating(true);

    try {
      const metrics = ws.metrics;
      const engagement = ws.engagement;
      const m = ws.metricsHistory;
      const avgOccupancy =
        m.length > 0
          ? m.reduce((s, x) => s + x.occupancy_percentage, 0) / m.length
          : 0;

      // Generate report content locally
      const summaryText = generateSummaryText(metrics, engagement);
      const insightsText = generateInsightsText(metrics, engagement, m);
      const recommendationsText = generateRecommendations(metrics, avgOccupancy);
      const fullHtml = generateReportHTML(
        metrics,
        engagement,
        summaryText,
        insightsText,
        recommendationsText
      );

      await createReport({
        session_id: ws.sessionId,
        title: `Classroom Report — ${new Date().toLocaleDateString()}`,
        report_type: "inspection",
        summary_text: summaryText,
        insights_text: insightsText,
        recommendations_text: recommendationsText,
        full_html: fullHtml,
        metrics_json: metrics,
      });

      await fetchReports();
    } catch (e) {
      console.error("Failed to generate report:", e);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteReport(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      console.error("Failed to delete report:", e);
    }
  }

  async function handleDownloadPDF(report: Report) {
    // Dynamic import of html2pdf.js
    const html2pdf = (await import("html2pdf.js")).default;
    const element = document.createElement("div");
    element.innerHTML = report.full_html;
    element.style.width = "210mm";
    document.body.appendChild(element);

    await html2pdf()
      .set({
        margin: 10,
        filename: `${report.title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`,
        image: { type: "jpeg", quality: 0.95 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      })
      .from(element)
      .save();

    document.body.removeChild(element);
  }

  return (
    <div className="p-4 lg:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            Reports
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            AI-generated classroom reports
          </p>
        </div>

        <button
          onClick={handleGenerateReport}
          disabled={!ws.sessionId || generating}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer",
            ws.sessionId && !generating
              ? "bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500/20"
              : "bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed"
          )}
        >
          {generating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          {generating ? "Generating..." : "Generate Report"}
        </button>
      </div>

      {!ws.sessionId && !ws.isStreaming && (
        <div className="glass-card p-8 text-center">
          <Brain className="w-12 h-12 text-[var(--text-muted)] mx-auto mb-3" />
          <p className="text-sm text-[var(--text-secondary)]">
            Start a camera session to generate reports
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Reports require an active or completed session
          </p>
        </div>
      )}

      {/* Reports List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
        </div>
      ) : reports.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <FileText className="w-12 h-12 text-[var(--text-muted)] mx-auto mb-3" />
          <p className="text-sm text-[var(--text-secondary)]">
            No reports generated yet
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <div
              key={report.id}
              className="glass-card p-4 flex items-center justify-between group animate-fade-in"
            >
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-blue-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {report.title}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(report.created_at).toLocaleString()}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--bg-card)]">
                      {report.report_type}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setPreviewReport(report)}
                  className="p-2 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
                  title="Preview"
                >
                  <FileText className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDownloadPDF(report)}
                  className="p-2 rounded-lg hover:bg-blue-500/10 text-[var(--text-muted)] hover:text-blue-400 transition-all cursor-pointer"
                  title="Download PDF"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(report.id)}
                  className="p-2 rounded-lg hover:bg-red-500/10 text-[var(--text-muted)] hover:text-red-400 transition-all cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {previewReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setPreviewReport(null)}
        >
          <div
            className="glass-card max-w-3xl w-full max-h-[80vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                {previewReport.title}
              </h2>
              <button
                onClick={() => setPreviewReport(null)}
                className="p-1 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              className="prose prose-invert prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: previewReport.full_html }}
            />
            <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-[var(--border-subtle)]">
              <button
                onClick={() => handleDownloadPDF(previewReport)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500/20 text-sm font-medium cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ──────────── Report Content Generators ────────────

function generateSummaryText(metrics: any, engagement: any): string {
  const lines = [];
  lines.push(`Classroom monitoring session recorded on ${new Date().toLocaleDateString()}.`);
  lines.push(`Maximum attendance observed: ${metrics.max_attendance} students.`);
  lines.push(`Average attendance: ${Math.round(metrics.avg_attendance)} students.`);
  lines.push(`Classroom capacity: ${metrics.classroom_capacity} (${Math.round(metrics.occupancy_percentage)}% occupied at end of session).`);
  lines.push(metrics.teacher_present ? "Teacher was present throughout the observation period." : "No teacher was detected during the observation period.");
  if (engagement) {
    lines.push(`Estimated engagement level: ${Math.round(engagement.engagement_percentage)}% (${engagement.activity_level} activity).`);
  }
  lines.push(`Session duration: ${formatDuration(metrics.session_duration_seconds)}.`);
  return lines.join(" ");
}

function generateInsightsText(metrics: any, engagement: any, history: any[]): string {
  const lines = [];
  const avgOccupancy = history.length > 0
    ? history.reduce((s: number, m: any) => s + m.occupancy_percentage, 0) / history.length
    : 0;

  if (metrics.max_attendance > metrics.avg_attendance * 1.3) {
    lines.push("Attendance showed significant variation during the session, suggesting students arrived or left at different times.");
  } else {
    lines.push("Attendance remained relatively stable throughout the session.");
  }

  if (avgOccupancy > 75) {
    lines.push("The classroom was well-utilized with high occupancy throughout.");
  } else if (avgOccupancy > 40) {
    lines.push("Classroom utilization was moderate, with room for additional students.");
  } else {
    lines.push("Low classroom utilization observed — this space may be oversized for this group.");
  }

  if (engagement && engagement.engagement_percentage >= 70) {
    lines.push("High engagement estimated. Student movement patterns suggest attentive participation.");
  } else if (engagement && engagement.engagement_percentage >= 40) {
    lines.push("Moderate engagement levels observed with typical movement patterns.");
  }

  return lines.join(" ");
}

function generateRecommendations(metrics: any, avgOccupancy: number): string {
  const lines = [];
  if (avgOccupancy < 40) {
    lines.push("Consider using a smaller classroom to improve group dynamics and reduce resource usage.");
  }
  if (metrics.total_exits > metrics.total_entries * 0.5) {
    lines.push("Significant student departures observed. Consider reviewing class timing or content engagement.");
  }
  if (!metrics.teacher_present) {
    lines.push("No teacher detected during the session. Verify instructor attendance.");
  }
  if (metrics.max_attendance < metrics.classroom_capacity * 0.3) {
    lines.push("Very low attendance relative to capacity. Review scheduling or student communication.");
  }
  if (lines.length === 0) {
    lines.push("No specific concerns identified. Continue monitoring for long-term trend analysis.");
  }
  return lines.join(" ");
}

function generateReportHTML(
  metrics: any,
  engagement: any,
  summary: string,
  insights: string,
  recommendations: string
): string {
  return `
    <div style="font-family: 'Fira Sans', Arial, sans-serif; color: #1a1a1a; padding: 24px; max-width: 800px;">
      <div style="text-align: center; margin-bottom: 32px; border-bottom: 2px solid #1E40AF; padding-bottom: 16px;">
        <h1 style="font-size: 24px; color: #1E40AF; margin: 0;">VisionClass AI</h1>
        <p style="color: #666; font-size: 12px; margin-top: 4px;">Classroom Intelligence Report</p>
      </div>

      <table style="width: 100%; margin-bottom: 24px; font-size: 13px;">
        <tr>
          <td style="padding: 4px 0;"><strong>Date:</strong> ${new Date().toLocaleDateString()}</td>
          <td style="padding: 4px 0;"><strong>Time:</strong> ${new Date().toLocaleTimeString()}</td>
        </tr>
        <tr>
          <td style="padding: 4px 0;"><strong>Duration:</strong> ${formatDuration(metrics.session_duration_seconds)}</td>
          <td style="padding: 4px 0;"><strong>Capacity:</strong> ${metrics.classroom_capacity}</td>
        </tr>
      </table>

      <h2 style="font-size: 16px; color: #1E40AF; border-bottom: 1px solid #ddd; padding-bottom: 6px;">Attendance Summary</h2>
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin: 12px 0 24px;">
        <div style="background: #F0F4FF; padding: 12px; border-radius: 8px; text-align: center;">
          <div style="font-size: 24px; font-weight: bold; color: #1E40AF;">${metrics.max_attendance}</div>
          <div style="font-size: 11px; color: #666;">Peak Attendance</div>
        </div>
        <div style="background: #FFF7ED; padding: 12px; border-radius: 8px; text-align: center;">
          <div style="font-size: 24px; font-weight: bold; color: #D97706;">${Math.round(metrics.avg_attendance)}</div>
          <div style="font-size: 11px; color: #666;">Avg Attendance</div>
        </div>
        <div style="background: #F0FDF4; padding: 12px; border-radius: 8px; text-align: center;">
          <div style="font-size: 24px; font-weight: bold; color: #10B981;">${Math.round(metrics.occupancy_percentage)}%</div>
          <div style="font-size: 11px; color: #666;">Occupancy</div>
        </div>
      </div>

      <h2 style="font-size: 16px; color: #1E40AF; border-bottom: 1px solid #ddd; padding-bottom: 6px;">Summary</h2>
      <p style="font-size: 13px; line-height: 1.6; margin: 12px 0 24px;">${summary}</p>

      <h2 style="font-size: 16px; color: #1E40AF; border-bottom: 1px solid #ddd; padding-bottom: 6px;">Insights</h2>
      <p style="font-size: 13px; line-height: 1.6; margin: 12px 0 24px;">${insights}</p>

      <h2 style="font-size: 16px; color: #1E40AF; border-bottom: 1px solid #ddd; padding-bottom: 6px;">Recommendations</h2>
      <p style="font-size: 13px; line-height: 1.6; margin: 12px 0 24px;">${recommendations}</p>

      <div style="text-align: center; margin-top: 32px; padding-top: 16px; border-top: 1px solid #ddd; font-size: 10px; color: #999;">
        Generated by VisionClass AI — AI-Powered Classroom Intelligence Platform<br/>
        ${new Date().toISOString()}
      </div>
    </div>
  `;
}

export default function ReportsPage() {
  return (
    <AppShell>
      <ReportsContent />
    </AppShell>
  );
}
