"use client";

import { ReactNode } from "react";
import { Sidebar } from "@/components/Sidebar";
import { useWebSocket } from "@/lib/useWebSocket";
import { createContext, useContext } from "react";

// Share WebSocket state across all pages
const WebSocketContext = createContext<ReturnType<typeof useWebSocket> | null>(null);

export function useWS() {
  const ctx = useContext(WebSocketContext);
  if (!ctx) throw new Error("useWS must be used within AppShell");
  return ctx;
}

export function AppShell({ children }: { children: ReactNode }) {
  const ws = useWebSocket();

  return (
    <WebSocketContext.Provider value={ws}>
      <div className="flex h-screen overflow-hidden">
        <Sidebar
          connectionStatus={ws.status}
          isStreaming={ws.isStreaming}
        />
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          {children}
        </main>
      </div>
    </WebSocketContext.Provider>
  );
}
