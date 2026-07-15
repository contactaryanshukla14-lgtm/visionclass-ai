"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface LiveFeedProps {
  frame: string | null;
  isStreaming: boolean;
  fps?: number;
  latencyMs?: number;
  className?: string;
}

export function LiveFeed({
  frame,
  isStreaming,
  fps = 0,
  latencyMs = 0,
  className,
}: LiveFeedProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!frame || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Create or reuse image element
    if (!imgRef.current) {
      imgRef.current = new Image();
    }
    const img = imgRef.current;

    img.onload = () => {
      // Resize canvas to match image aspect ratio
      const containerWidth = canvas.parentElement?.clientWidth || 640;
      const aspectRatio = img.width / img.height;
      canvas.width = containerWidth;
      canvas.height = containerWidth / aspectRatio;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };

    img.src = `data:image/jpeg;base64,${frame}`;
  }, [frame]);

  return (
    <div
      className={cn(
        "glass-card overflow-hidden relative group",
        className
      )}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/50">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-2 h-2 rounded-full",
              isStreaming ? "bg-red-500 animate-pulse-dot" : "bg-[var(--text-muted)]"
            )}
          />
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {isStreaming ? "LIVE" : "OFFLINE"}
          </span>
        </div>
        {isStreaming && (
          <div className="flex items-center gap-3 font-data text-[10px] text-[var(--text-muted)]">
            <span>{fps.toFixed(1)} FPS</span>
            <span>{latencyMs.toFixed(0)}ms</span>
          </div>
        )}
      </div>

      {/* Video Canvas */}
      <div className="relative bg-black aspect-video flex items-center justify-center">
        {isStreaming && frame ? (
          <canvas
            ref={canvasRef}
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-3 text-[var(--text-muted)]">
            <div className="w-16 h-16 rounded-full border-2 border-dashed border-[var(--border-primary)] flex items-center justify-center">
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
            <p className="text-sm">Click &quot;Start Camera&quot; to begin</p>
          </div>
        )}
      </div>
    </div>
  );
}
