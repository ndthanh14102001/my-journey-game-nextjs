import { NextResponse } from "next/server";
import { evaluateTasks } from "@/lib/services/task-evaluation";

/**
 * POST /api/tasks/evaluate
 * Evaluates tasks for a given date and updates profile stats
 * 
 * Body (optional):
 * - date: ISO date string (defaults to today)
 * 
 * Returns:
 * - success: boolean
 * - results: Array of evaluation results
 * - evaluatedAt: ISO timestamp
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const evaluationDate = body.date ? new Date(body.date) : new Date();

    // Validate date
    if (isNaN(evaluationDate.getTime())) {
      return NextResponse.json(
        { success: false, error: "Invalid date format" },
        { status: 400 }
      );
    }

    const result = await evaluateTasks(evaluationDate);

    if (!result.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: result.error || "Task evaluation failed" 
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      results: result.results,
      evaluatedAt: new Date().toISOString(),
      evaluationDate: evaluationDate.toISOString().split("T")[0],
      tasksProcessed: result.results.length,
    });
  } catch (error) {
    console.error("Task evaluation API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/tasks/evaluate
 * Manual trigger for task evaluation (uses today's date)
 */
export async function GET() {
  const result = await evaluateTasks(new Date());

  if (!result.success) {
    return NextResponse.json(
      { 
        success: false, 
        error: result.error || "Task evaluation failed" 
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    results: result.results,
    evaluatedAt: new Date().toISOString(),
    tasksProcessed: result.results.length,
  });
}
