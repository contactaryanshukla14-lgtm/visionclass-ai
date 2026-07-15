const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

/**
 * REST API client for the VisionClass AI backend.
 */

async function fetchJSON<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`API Error ${res.status}: ${error}`);
  }

  return res.json();
}

// ──────────── Sessions ────────────

export async function getSessions() {
  return fetchJSON<{ sessions: any[] }>("/sessions");
}

export async function getSession(id: number) {
  return fetchJSON<any>(`/sessions/${id}`);
}

// ──────────── Metrics ────────────

export async function getSessionMetrics(sessionId: number) {
  return fetchJSON<{ metrics: any[] }>(`/sessions/${sessionId}/metrics`);
}

// ──────────── Attendance ────────────

export async function getSessionAttendance(sessionId: number) {
  return fetchJSON<{ attendance: any[] }>(`/sessions/${sessionId}/attendance`);
}

// ──────────── Engagement ────────────

export async function getSessionEngagement(sessionId: number) {
  return fetchJSON<{ engagement: any[] }>(`/sessions/${sessionId}/engagement`);
}

// ──────────── Reports ────────────

export async function getReports() {
  return fetchJSON<{ reports: any[] }>("/reports");
}

export async function getReport(id: number) {
  return fetchJSON<any>(`/reports/${id}`);
}

export async function createReport(data: {
  session_id: number;
  title?: string;
  report_type?: string;
  summary_text?: string;
  insights_text?: string;
  recommendations_text?: string;
  full_html?: string;
  metrics_json?: any;
}) {
  const params = new URLSearchParams();
  params.set("session_id", String(data.session_id));
  if (data.title) params.set("title", data.title);
  if (data.report_type) params.set("report_type", data.report_type);
  if (data.summary_text) params.set("summary_text", data.summary_text);
  if (data.insights_text) params.set("insights_text", data.insights_text);
  if (data.recommendations_text) params.set("recommendations_text", data.recommendations_text);
  if (data.full_html) params.set("full_html", data.full_html);

  return fetchJSON<any>(`/reports?${params.toString()}`, {
    method: "POST",
    body: data.metrics_json ? JSON.stringify(data.metrics_json) : undefined,
  });
}

export async function deleteReport(id: number) {
  return fetchJSON<{ deleted: boolean }>(`/reports/${id}`, { method: "DELETE" });
}

// ──────────── Health ────────────

export async function healthCheck() {
  return fetchJSON<{ status: string }>("/health");
}
