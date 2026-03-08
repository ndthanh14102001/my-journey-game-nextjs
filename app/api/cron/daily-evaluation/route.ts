import { NextResponse } from "next/server";
import { evaluateTasks } from "@/lib/services/task-evaluation";

/**
 * GET /api/cron/daily-evaluation
 *
 * Cron endpoint that runs daily at 1 PM to evaluate tasks
 *
 * Authorization: Vercel Cron Secret
 * Configure in vercel.json with schedule: "0 13 * * *" (1 PM UTC)
 *
 * For security, verify the Authorization header matches CRON_SECRET
 */
export async function GET(request: Request) {

  try {
    const evaluationDate = new Date();
    const result = await evaluateTasks(evaluationDate);

    if (!result.success) {
      console.error("Cron task evaluation failed:", result.error);
      return NextResponse.json(
        {
          success: false,
          error: result.error || "Task evaluation failed",
          timestamp: new Date().toISOString(),
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      results: result.results,
      evaluatedAt: new Date().toISOString(),
      tasksProcessed: result.results.length,
      completedTasks: result.results.filter((r) => r.wasCompleted).length,
      incompleteTasks: result.results.filter((r) => !r.wasCompleted).length,
    });
  } catch (error) {
    console.error("Cron execution error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    );
  }
}
