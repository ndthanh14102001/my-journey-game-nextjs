export type StatType = "INT" | "VIT" | "STR";
export type Difficulty = "easy" | "medium" | "hard";
export type ScheduleType = "daily" | "date_range" | "one_time" | "repeating";

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string;
  stat_type: StatType;
  difficulty: Difficulty;
  stat_points: 1 | 3 | 5;
  schedule_type: ScheduleType;
  start_date: string | null;
  end_date: string | null;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
  punishment: number;
}

export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  int_stat: number;
  vit_stat: number;
  str_stat: number;
  total_tasks_completed: number;
  created_at: string;
  updated_at: string;
}

export interface TaskEvaluationResult {
  taskId: string;
  userId: string;
  title: string;
  wasCompleted: boolean;
  statType: StatType;
  pointsChanged: number;
  newStatValue: number;
}
