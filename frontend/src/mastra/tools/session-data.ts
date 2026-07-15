import { createTool } from "@mastra/core/tools";
import { z } from "zod";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export const sessionDataTool = createTool({
  id: "fetch-session-data",
  description: "Fetches detailed classroom metrics and attendance data for a given session ID.",
  inputSchema: z.object({
    sessionId: z.number().describe("The ID of the session to fetch data for"),
  }),
  execute: async ({ context, sessionId }: any) => {
    sessionId = sessionId || context?.sessionId;
    try {
      // Fetch session details
      const sessionRes = await fetch(`${API_URL}/sessions/${sessionId}`);
      if (!sessionRes.ok) throw new Error("Failed to fetch session details");
      const sessionData = await sessionRes.json();

      // Fetch metrics
      const metricsRes = await fetch(`${API_URL}/sessions/${sessionId}/metrics`);
      const metricsData = metricsRes.ok ? await metricsRes.json() : { metrics: [] };

      // Fetch engagement
      const engRes = await fetch(`${API_URL}/sessions/${sessionId}/engagement`);
      const engData = engRes.ok ? await engRes.json() : { engagement: [] };

      return {
        session: sessionData,
        metrics: metricsData.metrics,
        engagement: engData.engagement,
      };
    } catch (error) {
      console.error("Tool execution failed:", error);
      return { error: String(error) };
    }
  },
});
