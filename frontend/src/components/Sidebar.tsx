"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Camera,
  BarChart3,
  FileText,
  Brain,
  Wifi,
  WifiOff,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface SidebarProps {
  connectionStatus: "connecting" | "connected" | "disconnected" | "error";
  isStreaming: boolean;
}

const navItems = [
  {
    href: "/",
    label: "Live Monitor",
    icon: Camera,
    description: "Real-time classroom view",
  },
  {
    href: "/analytics",
    label: "Analytics",
    icon: BarChart3,
    description: "Charts & metrics",
  },
  {
    href: "/reports",
    label: "Reports",
    icon: FileText,
    description: "AI-generated reports",
  },
];

export function Sidebar({ connectionStatus, isStreaming }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "h-screen flex flex-col border-r transition-all duration-300 ease-out",
        "bg-[var(--bg-secondary)] border-[var(--border-subtle)]",
        collapsed ? "w-[68px]" : "w-[240px]"
      )}
    >
      {/* Brand */}
      <div className="flex items-center gap-3 p-4 border-b border-[var(--border-subtle)]">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/20">
          <Eye className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="animate-fade-in">
            <h1 className="text-sm font-bold text-[var(--text-primary)] leading-tight">
              VisionClass
            </h1>
            <p className="text-[10px] font-medium text-blue-400 tracking-wider uppercase">
              AI Platform
            </p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 px-2 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group cursor-pointer",
                "hover:bg-[var(--bg-card)] hover:border-[var(--border-primary)]",
                isActive
                  ? "bg-blue-500/10 border border-blue-500/30 text-blue-400"
                  : "border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              <item.icon
                className={cn(
                  "w-5 h-5 flex-shrink-0 transition-colors",
                  isActive ? "text-blue-400" : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                )}
              />
              {!collapsed && (
                <div className="animate-fade-in min-w-0">
                  <p className="text-sm font-medium truncate">{item.label}</p>
                  <p className="text-[10px] text-[var(--text-muted)] truncate">
                    {item.description}
                  </p>
                </div>
              )}
              {isActive && !collapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse-dot" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Status Footer */}
      <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
        {/* AI Status */}
        <div className="flex items-center gap-2 px-2">
          <Brain
            className={cn(
              "w-4 h-4 flex-shrink-0",
              isStreaming ? "text-green-400" : "text-[var(--text-muted)]"
            )}
          />
          {!collapsed && (
            <div className="flex items-center gap-2 animate-fade-in">
              <span className="text-xs text-[var(--text-secondary)]">AI Engine</span>
              <span
                className={cn(
                  "text-[10px] font-medium px-1.5 py-0.5 rounded-full",
                  isStreaming
                    ? "bg-green-500/10 text-green-400"
                    : "bg-[var(--bg-card)] text-[var(--text-muted)]"
                )}
              >
                {isStreaming ? "Active" : "Idle"}
              </span>
            </div>
          )}
        </div>

        {/* Connection Status */}
        <div className="flex items-center gap-2 px-2">
          {connectionStatus === "connected" ? (
            <Wifi className="w-4 h-4 text-green-400 flex-shrink-0" />
          ) : (
            <WifiOff className="w-4 h-4 text-red-400 flex-shrink-0" />
          )}
          {!collapsed && (
            <div className="flex items-center gap-2 animate-fade-in">
              <span className="text-xs text-[var(--text-secondary)]">Server</span>
              <span
                className={cn(
                  "status-dot",
                  connectionStatus === "connected" && "connected",
                  connectionStatus === "disconnected" && "disconnected",
                  connectionStatus === "connecting" && "connecting",
                  connectionStatus === "error" && "disconnected"
                )}
              />
            </div>
          )}
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center py-1.5 rounded-md hover:bg-[var(--bg-card)] transition-colors text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>
    </aside>
  );
}
