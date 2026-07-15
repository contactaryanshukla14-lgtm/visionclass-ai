import { Mastra } from "@mastra/core";
import { analyticsAgent } from "./agents/analytics-agent";
import { insightAgent } from "./agents/insight-agent";
import { reportAgent } from "./agents/report-agent";

export const mastra = new Mastra({
  agents: {
    analyticsAgent,
    insightAgent,
    reportAgent,
  },
});
