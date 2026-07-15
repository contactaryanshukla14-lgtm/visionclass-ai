import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VisionClass AI — Classroom Intelligence Platform",
  description:
    "AI-powered classroom analytics platform that transforms any webcam into an intelligent monitoring system. Real-time student detection, attendance tracking, engagement estimation, and AI-generated reports.",
  keywords: [
    "classroom AI",
    "computer vision",
    "attendance tracking",
    "education technology",
    "YOLOv11",
    "real-time analytics",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-grid-pattern">
        <div className="bg-gradient-radial min-h-screen">
          {children}
        </div>
      </body>
    </html>
  );
}
