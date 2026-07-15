import { Agent } from "@mastra/core/agent";
import { google } from "@ai-sdk/google";
import { sessionDataTool } from "../tools/session-data";

export const reportAgent = new Agent({
  id: "reportAgent",
  name: "Report Generation Agent",
  instructions: `
      You are an expert report writer for an educational institution.
      Your job is to generate a comprehensive, well-structured HTML report based on raw classroom session data.
      Use the \`fetch-session-data\` tool to get the data for the given session ID.
      The report MUST contain:
      1. A professional header with "VisionClass AI Classroom Report".
      2. Session details (Date, Time, Duration, Capacity).
      3. A summary of attendance and engagement (Peak, Avg, Occupancy).
      4. Insights and Observations based on the data.
      5. Actionable Recommendations.

      Output ONLY valid HTML. Do not wrap it in markdown code blocks.
      Use inline CSS for styling to make it look professional, clean, and modern.
  `,
  model: google("gemini-2.5-flash"),
  tools: { sessionDataTool },
});
