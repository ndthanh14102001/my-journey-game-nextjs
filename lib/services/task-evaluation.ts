import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { Task, TaskEvaluationResult } from "@/lib/types/database";

/**
 * Evaluates tasks for a specific date and updates profile stats accordingly
 * - Completed tasks: add stat_points to corresponding stat
 * - Incomplete tasks: subtract punishment from corresponding stat
 */
export async function evaluateTasks(evaluationDate: Date): Promise<{
  success: boolean;
  results: TaskEvaluationResult[];
  error?: string;
}> {
  const supabase = getSupabaseServerClient();

  console.log(supabase);

  const dateStr = evaluationDate.toISOString().split("T")[0];

  try {
    // Fetch all tasks
    const { data: allTasks, error: fetchError } = await supabase
      .from("tasks")
      .select("*");

    if (fetchError) {
      console.error("❌ Error fetching tasks:", fetchError);
      return { success: false, results: [], error: fetchError.message };
    }

    if (!allTasks || allTasks.length === 0) {
      console.log(`⚠️  No tasks found in database`);
      return { success: true, results: [] };
    }

    console.log(`Found ${allTasks.length} total tasks in database`);

    // Filter to only incomplete daily tasks for evaluation
    const incompleteDailyTasks = allTasks.filter(
      (task: Task) => task.completed === false && task.schedule_type === "daily",
    );

    console.log(
      `📋 Found ${incompleteDailyTasks.length} incomplete daily tasks to process on ${dateStr}`,
    );

    if (incompleteDailyTasks.length === 0) {
      console.log(`✅ All daily tasks are already completed or no daily tasks found`);
      return { success: true, results: [] };
    }

    const results: TaskEvaluationResult[] = [];

    // Group incomplete daily tasks by user for batch processing
    const tasksByUser = incompleteDailyTasks.reduce<Record<string, Task[]>>(
      (acc, task) => {
        if (!acc[task.user_id]) {
          acc[task.user_id] = [];
        }
        acc[task.user_id].push(task as Task);
        return acc;
      },
      {},
    );

    // Process each user's incomplete tasks
    for (const userId in tasksByUser) {
      const userTasks = tasksByUser[userId];

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (profileError || !profile) {
        console.error(
          `Failed to fetch profile for user ${userId}:`,
          profileError,
        );
        continue;
      }

      let intStatDelta = 0;
      let vitStatDelta = 0;
      let strStatDelta = 0;

      // Calculate punishment for incomplete tasks
      for (const task of userTasks) {
        const pointsChange = -task.punishment;

        if (task.stat_type === "INT") {
          intStatDelta += pointsChange;
        } else if (task.stat_type === "VIT") {
          vitStatDelta += pointsChange;
        } else if (task.stat_type === "STR") {
          strStatDelta += pointsChange;
        }

        results.push({
          taskId: task.id,
          userId: task.user_id,
          title: task.title,
          wasCompleted: false,
          statType: task.stat_type,
          pointsChanged: pointsChange,
          newStatValue:
            (profile[`${task.stat_type.toLowerCase()}_stat`] as number) +
            pointsChange,
        });

        console.log(
          `  ❌ ${task.title}: ${task.stat_type} ${pointsChange} (punishment)`,
        );
      }

      // Update profile with new stat values (apply punishments, allow negative)
      const newIntStat = profile.int_stat + intStatDelta;
      const newVitStat = profile.vit_stat + vitStatDelta;
      const newStrStat = profile.str_stat + strStatDelta;

      console.log(`📝 Updating profile ${userId}:`, {
        before: { int: profile.int_stat, vit: profile.vit_stat, str: profile.str_stat },
        after: { int: newIntStat, vit: newVitStat, str: newStrStat },
      });

      const { data: updatedProfile, error: updateError } = await supabase
        .from("profiles")
        .update({
          int_stat: newIntStat,
          vit_stat: newVitStat,
          str_stat: newStrStat,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)
        .select();

      if (updateError) {
        console.error(
          `Failed to update profile for user ${userId}:`,
          updateError,
        );
        return { success: false, results: [], error: updateError.message };
      }

      console.log(`✅ Profile updated successfully:`, updatedProfile);
      console.log(
        `👤 Applied punishments to ${profile.username}: INT=${newIntStat} VIT=${newVitStat} STR=${newStrStat}`,
      );
    }

    // After processing, mark all tasks as not completed
    console.log(`🔄 Resetting all tasks to incomplete...`);
    const { data: resetData, error: resetError } = await supabase
      .from("tasks")
      .update({
        completed: false,
        completed_at: null,
      })
      .not("id", "is", null)
      .select(); // Match all records (id is never null)

    if (resetError) {
      console.error(`Failed to reset tasks:`, resetError);
      return { success: false, results: [], error: resetError.message };
    }

    console.log(`✅ All tasks reset to incomplete. Updated ${resetData?.length || 0} tasks`);

    return { success: true, results };
  } catch (error) {
    console.error("Task evaluation error:", error);
    return {
      success: false,
      results: [],
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
