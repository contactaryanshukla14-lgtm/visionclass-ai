import { Agent } from "@mastra/core/agent";
import { google } from "@ai-sdk/google";

export const analyticsAgent = new Agent({
  id: "analyticsAgent",
  name: "Analytics Agent",
  instructions: `
      You are an expert educational data analyst. Your job is to analyze classroom attendance and engagement metrics.
      Given a set of metrics, identify the peak attendance, average attendance, and average engagement.
      Write a concise, professional summary of the classroom session. Focus on facts and data.
      Format your response in plain text without markdown formatting.
  `,
  model: google("gemini-2.5-flash"),
});
