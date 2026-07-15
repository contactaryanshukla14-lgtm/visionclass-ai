"use client";

import { useState, useEffect, useCallback, useRef } from "react";

export interface MetricsData {
  timestamp: number;
  current_student_count: number;
  current_total_count: number;
  max_attendance: number;
  avg_attendance: number;
  total_unique_persons: number;
  classroom_capacity: number;
  occupancy_percentage: number;
  total_entries: number;
  total_exits: number;
  teacher_present: boolean;
  teacher_track_id: number | null;
  empty_chairs: number;
  total_chairs_detected: number;
  session_duration_seconds: number;
  avg_session_duration_seconds: number;
  detection_latency_ms: number;
  fps: number;
}

export interface EngagementData {
  timestamp: number;
  engagement_percentage: number;
  activity_level: string;
  attention_estimate: string;
  avg_movement: number;
  standing_count: number;
  sitting_count: number;
  movement_score: number;
}

export interface FrameData {
  frame: string; // base64 JPEG
  metrics: MetricsData;
  engagement: EngagementData;
  attendance_count: number;
  session_id: number | null;
}

export interface CameraInfo {
  index: number;
  name: string;
  resolution: string;
}

type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

interface UseWebSocketReturn {
  status: ConnectionStatus;
  isStreaming: boolean;
  currentFrame: string | null;
  metrics: MetricsData | null;
  engagement: EngagementData | null;
  metricsHistory: MetricsData[];
  engagementHistory: EngagementData[];
  cameras: CameraInfo[];
  sessionId: number | null;
  startStream: (cameraIndex?: number) => void;
  stopStream: () => void;
  refreshCameras: () => void;
  requestMetricsHistory: () => void;
  requestEngagementHistory: () => void;
  requestAttendance: () => void;
  requestSummary: () => void;
  attendanceData: any[];
  sessionSummary: any | null;
}

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/ws/video";
const RECONNECT_DELAY = 2000;
const MAX_RECONNECT_DELAY = 30000;
const MAX_HISTORY = 500;

export function useWebSocket(): UseWebSocketReturn {
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentFrame, setCurrentFrame] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [engagement, setEngagement] = useState<EngagementData | null>(null);
  const [metricsHistory, setMetricsHistory] = useState<MetricsData[]>([]);
  const [engagementHistory, setEngagementHistory] = useState<EngagementData[]>([]);
  const [cameras, setCameras] = useState<CameraInfo[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [sessionSummary, setSessionSummary] = useState<any | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectDelay = useRef(RECONNECT_DELAY);
  const reconnectTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setStatus("connecting");
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      setStatus("connected");
      reconnectDelay.current = RECONNECT_DELAY;
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        switch (msg.type) {
          case "frame":
            setCurrentFrame(msg.data.frame);
            setMetrics(msg.data.metrics);
            setEngagement(msg.data.engagement);
            setSessionId(msg.data.session_id);
            // Append to history (cap at MAX_HISTORY)
            setMetricsHistory((prev) => {
              const updated = [...prev, msg.data.metrics];
              return updated.length > MAX_HISTORY
                ? updated.slice(-MAX_HISTORY)
                : updated;
            });
            setEngagementHistory((prev) => {
              const updated = [...prev, msg.data.engagement];
              return updated.length > MAX_HISTORY
                ? updated.slice(-MAX_HISTORY)
                : updated;
            });
            break;

          case "status":
            setIsStreaming(msg.data.streaming ?? false);
            if (msg.data.cameras) setCameras(msg.data.cameras);
            if (msg.data.session_id) setSessionId(msg.data.session_id);
            break;

          case "cameras":
            setCameras(msg.data);
            break;

          case "metrics_history":
            setMetricsHistory(msg.data);
            break;

          case "engagement_history":
            setEngagementHistory(msg.data);
            break;

          case "attendance_data":
            setAttendanceData(msg.data);
            break;

          case "session_summary":
            setSessionSummary(msg.data);
            break;

          case "error":
            console.error("Server error:", msg.data.message);
            break;
        }
      } catch (e) {
        console.error("Failed to parse WebSocket message:", e);
      }
    };

    ws.onclose = () => {
      setStatus("disconnected");
      setIsStreaming(false);

      // Auto-reconnect with exponential backoff
      reconnectTimeout.current = setTimeout(() => {
        reconnectDelay.current = Math.min(
          reconnectDelay.current * 1.5,
          MAX_RECONNECT_DELAY
        );
        connect();
      }, reconnectDelay.current);
    };

    ws.onerror = () => {
      setStatus("error");
    };

    wsRef.current = ws;
  }, []);

  // Connect on mount
  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeout.current) clearTimeout(reconnectTimeout.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const sendCommand = useCallback((action: string, data?: Record<string, any>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action, ...data }));
    }
  }, []);

  const startStream = useCallback(
    (cameraIndex: number = 0) => {
      // Clear previous history
      setMetricsHistory([]);
      setEngagementHistory([]);
      setAttendanceData([]);
      setSessionSummary(null);
      sendCommand("start", { camera_index: cameraIndex });
    },
    [sendCommand]
  );

  const stopStream = useCallback(() => {
    sendCommand("stop");
    setCurrentFrame(null);
  }, [sendCommand]);

  return {
    status,
    isStreaming,
    currentFrame,
    metrics,
    engagement,
    metricsHistory,
    engagementHistory,
    cameras,
    sessionId,
    startStream,
    stopStream,
    refreshCameras: () => sendCommand("cameras"),
    requestMetricsHistory: () => sendCommand("get_metrics_history"),
    requestEngagementHistory: () => sendCommand("get_engagement_history"),
    requestAttendance: () => sendCommand("get_attendance"),
    requestSummary: () => sendCommand("get_summary"),
    attendanceData,
    sessionSummary,
  };
}
