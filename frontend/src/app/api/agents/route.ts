import { NextResponse } from "next/server";
import { mastra } from "@/mastra";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sessionId } = body;

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID is required" },
        { status: 400 }
      );
    }

    const agent = mastra.getAgent("reportAgent");
    const result = await agent.generate([
      {
        role: "user",
        content: `Generate a comprehensive classroom report for session ID ${sessionId}.`,
      },
    ]);

    return NextResponse.json({
      html: result.text,
    });
  } catch (error) {
    console.error("Agent error:", error);
    return NextResponse.json(
      { error: "Failed to generate report using AI agent" },
      { status: 500 }
    );
  }
}
