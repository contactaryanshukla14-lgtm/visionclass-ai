import { Agent } from "@mastra/core/agent";
import { google } from "@ai-sdk/google";

export const insightAgent = new Agent({
  id: "insightAgent",
  name: "Insight Agent",
  instructions: `
      You are an insightful educational consultant. Your job is to look at classroom analytics and provide actionable insights and recommendations.
      Look for trends: Did attendance drop off? Is engagement low? Was the teacher absent?
      Provide 2-3 specific insights and 1-2 practical recommendations.
      Format your response in plain text without markdown formatting.
  `,
  model: google("gemini-2.5-flash"),
});
