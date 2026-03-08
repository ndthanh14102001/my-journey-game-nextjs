# Task Evaluation API - Quick Start Examples

## Setup

1. Ensure your `.env.local` has:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
CRON_SECRET=your_random_secret
```

2. Start the dev server:
```bash
npm run dev
```

## Example API Calls

### 1. Manual Evaluation (GET)

Evaluate all tasks for today:

```bash
curl http://localhost:3000/api/tasks/evaluate
```

**Expected Response:**
```json
{
  "success": true,
  "results": [
    {
      "taskId": "abc-123",
      "userId": "user-456",
      "title": "Morning Exercise",
      "wasCompleted": true,
      "statType": "STR",
      "pointsChanged": 5,
      "newStatValue": 15
    },
    {
      "taskId": "def-789",
      "userId": "user-456",
      "title": "Study Session",
      "wasCompleted": false,
      "statType": "INT",
      "pointsChanged": -3,
      "newStatValue": 7
    }
  ],
  "evaluatedAt": "2026-03-08T15:30:00.000Z",
  "tasksProcessed": 2
}
```

### 2. Manual Evaluation (POST) - Specific Date

Evaluate tasks for a specific date:

```bash
curl -X POST http://localhost:3000/api/tasks/evaluate \
  -H "Content-Type: application/json" \
  -d '{"date": "2026-03-07"}'
```

### 3. Cron Endpoint (Protected)

Test the cron endpoint (requires authorization):

```bash
curl -H "Authorization: Bearer your_cron_secret_here" \
  http://localhost:3000/api/cron/daily-evaluation
```

**Expected Response:**
```json
{
  "success": true,
  "results": [...],
  "evaluatedAt": "2026-03-08T13:00:00.000Z",
  "tasksProcessed": 10,
  "completedTasks": 7,
  "incompleteTasks": 3
}
```

## Testing with Sample Data

### Step 1: Insert Test Profile

```sql
-- In Supabase SQL Editor
INSERT INTO profiles (id, username, int_stat, vit_stat, str_stat)
VALUES (
  'test-user-uuid-12345',
  'testuser',
  10, -- starting INT
  10, -- starting VIT
  10  -- starting STR
);
```

### Step 2: Insert Test Tasks

```sql
-- Completed daily task (should add 5 points to STR)
INSERT INTO tasks (
  user_id, title, description, stat_type, difficulty,
  stat_points, schedule_type, completed, punishment
) VALUES (
  'test-user-uuid-12345',
  'Morning Exercise',
  'Do 30 pushups',
  'STR',
  'hard',
  5,
  'daily',
  true,  -- COMPLETED
  2
);

-- Incomplete daily task (should subtract 3 points from INT)
INSERT INTO tasks (
  user_id, title, description, stat_type, difficulty,
  stat_points, schedule_type, completed, punishment
) VALUES (
  'test-user-uuid-12345',
  'Study Session',
  'Study for 1 hour',
  'INT',
  'medium',
  3,
  'daily',
  false,  -- NOT COMPLETED
  3
);

-- Completed one-time task (should add 1 point to VIT)
INSERT INTO tasks (
  user_id, title, description, stat_type, difficulty,
  stat_points, schedule_type, end_date, completed, punishment
) VALUES (
  'test-user-uuid-12345',
  'Health Checkup',
  'Annual physical exam',
  'VIT',
  'easy',
  1,
  'one_time',
  CURRENT_DATE,  -- Due today
  true,  -- COMPLETED
  0
);
```

### Step 3: Run Evaluation

```bash
curl http://localhost:3000/api/tasks/evaluate
```

### Step 4: Verify Results

```sql
-- Check updated profile stats
SELECT 
  username,
  int_stat,  -- Should be 7 (10 - 3)
  vit_stat,  -- Should be 11 (10 + 1)
  str_stat,  -- Should be 15 (10 + 5)
  total_tasks_completed  -- Should be 2
FROM profiles
WHERE id = 'test-user-uuid-12345';
```

**Expected Values:**
- `int_stat`: 7 (10 - 3 punishment)
- `vit_stat`: 11 (10 + 1 reward)
- `str_stat`: 15 (10 + 5 reward)
- `total_tasks_completed`: 2

## Integration with Frontend

### React Hook Example

```typescript
// hooks/useTaskEvaluation.ts
import { useState } from 'react';

export function useTaskEvaluation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const evaluateTasks = async (date?: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/tasks/evaluate', {
        method: date ? 'POST' : 'GET',
        headers: date ? { 'Content-Type': 'application/json' } : undefined,
        body: date ? JSON.stringify({ date }) : undefined,
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Evaluation failed');
      }

      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { evaluateTasks, loading, error };
}
```

### Component Example

```typescript
// components/EvaluateButton.tsx
'use client';

import { useTaskEvaluation } from '@/hooks/useTaskEvaluation';

export function EvaluateButton() {
  const { evaluateTasks, loading } = useTaskEvaluation();

  const handleEvaluate = async () => {
    try {
      const result = await evaluateTasks();
      alert(`✅ Evaluated ${result.tasksProcessed} tasks!`);
    } catch (error) {
      alert('❌ Evaluation failed. Check console for details.');
    }
  };

  return (
    <button
      onClick={handleEvaluate}
      disabled={loading}
      className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50"
    >
      {loading ? 'Evaluating...' : 'Evaluate Tasks Now'}
    </button>
  );
}
```

## Troubleshooting

### Issue: "Unauthorized" Error

**Solution**: Check that `CRON_SECRET` matches in both `.env.local` and your curl request:
```bash
# Check your .env.local value
cat .env.local | grep CRON_SECRET

# Use the exact value in curl
curl -H "Authorization: Bearer YOUR_EXACT_SECRET" \
  http://localhost:3000/api/cron/daily-evaluation
```

### Issue: No Tasks Evaluated

**Possible Causes:**
1. No tasks match the evaluation criteria (check `schedule_type` and dates)
2. RLS policies blocking read access to `tasks` table
3. Tasks already evaluated today (if you've added duplicate prevention)

**Debug:**
```bash
# Check response details
curl -v http://localhost:3000/api/tasks/evaluate
```

### Issue: Stats Not Updating

**Possible Causes:**
1. RLS policies blocking write access to `profiles` table
2. Foreign key constraint violation (task `user_id` doesn't match profile `id`)

**Debug in Supabase:**
```sql
-- Check if profile exists for task users
SELECT t.user_id, p.id, p.username
FROM tasks t
LEFT JOIN profiles p ON t.user_id = p.id
WHERE p.id IS NULL;

-- Check RLS policies
SELECT tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename IN ('tasks', 'profiles');
```

## Next Steps

1. ✅ Test locally with sample data
2. ✅ Deploy to Vercel
3. ✅ Add `CRON_SECRET` to Vercel environment variables
4. ✅ Verify cron runs at 1 PM UTC daily (check Vercel logs)
5. 🎯 Build frontend UI for task management
6. 🎯 Add notification system for daily summaries

## Production Checklist

Before launching:

- [ ] Supabase RLS policies configured correctly
- [ ] `CRON_SECRET` set in production environment
- [ ] Vercel cron job tested (manual trigger from dashboard)
- [ ] Error monitoring configured (Sentry, LogRocket, etc.)
- [ ] Database backup strategy in place
- [ ] Add indexes on frequently queried columns
- [ ] Consider adding task evaluation history table
- [ ] Add idempotency to prevent double-evaluation
