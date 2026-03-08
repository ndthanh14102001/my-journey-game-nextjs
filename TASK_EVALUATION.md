# Task Evaluation System

## Overview

This system automatically evaluates tasks daily at 1 PM UTC, applying rewards or punishments to user profile stats based on task completion.

## Evaluation Logic

### Task Selection Criteria

The system evaluates tasks based on `schedule_type`:

| Schedule Type | Evaluation Criteria |
|--------------|-------------------|
| `daily` | Every day until `end_date` (or indefinitely if no end date) |
| `one_time` | On or after the `end_date` |
| `date_range` | Every day within `start_date` and `end_date` |
| `repeating` | (Not yet implemented - extend logic as needed) |

### Stat Updates

For each evaluated task:

**✅ Completed (`completed = true`)**:
- **Reward**: `stat_points` added to the corresponding stat
- Example: Task with `stat_type=INT` and `stat_points=5` → `int_stat += 5`

**❌ Not Completed (`completed = false`)**:
- **Punishment**: `punishment` points subtracted from the corresponding stat
- Example: Task with `stat_type=STR` and `punishment=2` → `str_stat -= 2`

**Important Rules**:
- Stats never go below 0 (enforced with `Math.max(0, newValue)`)
- `total_tasks_completed` increments only for completed tasks
- All stat changes for a user are batched in a single database update

## API Endpoints

### 1. Manual Evaluation

**Endpoint**: `POST /api/tasks/evaluate`

**Request Body**:
```json
{
  "date": "2026-03-08"  // Optional, defaults to today
}
```

**Response**:
```json
{
  "success": true,
  "results": [
    {
      "taskId": "uuid",
      "userId": "uuid",
      "title": "Morning Exercise",
      "wasCompleted": true,
      "statType": "STR",
      "pointsChanged": 5,
      "newStatValue": 25
    }
  ],
  "evaluatedAt": "2026-03-08T13:00:00.000Z",
  "evaluationDate": "2026-03-08",
  "tasksProcessed": 1
}
```

**Use Cases**:
- Manual trigger for testing
- Retroactive evaluation for past dates
- User-initiated "calculate my stats" feature

### 2. Automated Cron Job

**Endpoint**: `GET /api/cron/daily-evaluation`

**Authentication**: 
```
Authorization: Bearer YOUR_CRON_SECRET
```

**Response**:
```json
{
  "success": true,
  "results": [...],
  "evaluatedAt": "2026-03-08T13:00:00.000Z",
  "tasksProcessed": 15,
  "completedTasks": 10,
  "incompleteTasks": 5
}
```

**Schedule**: Runs daily at 1 PM UTC (13:00)

**Configuration**: Defined in `vercel.json`
```json
{
  "crons": [
    {
      "path": "/api/cron/daily-evaluation",
      "schedule": "0 13 * * *"
    }
  ]
}
```

## Security

### Cron Secret

The cron endpoint is protected with a `CRON_SECRET` environment variable:

1. Generate a secure random string:
   ```bash
   openssl rand -base64 32
   ```

2. Add to `.env.local`:
   ```
   CRON_SECRET=your_generated_secret_here
   ```

3. Add to Vercel environment variables (Settings → Environment Variables)

### Why Use a Secret?

Without authentication, anyone could trigger the cron endpoint and manipulate user stats. The secret ensures only authorized requests (from Vercel Cron or your external cron service) can execute evaluations.

## Deployment

### Vercel (Recommended)

1. Deploy your Next.js app to Vercel
2. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `CRON_SECRET`
3. Cron job automatically configured via `vercel.json`
4. View logs: Vercel Dashboard → Your Project → Logs → Filter by `/api/cron/daily-evaluation`

### Other Platforms (Railway, Render, Fly.io)

Use an external cron service:

**Option 1: cron-job.org**
1. Sign up at https://cron-job.org
2. Create new cron job:
   - URL: `https://your-domain.com/api/cron/daily-evaluation`
   - Schedule: `0 13 * * *`
   - Request Method: GET
   - Request Header: `Authorization: Bearer YOUR_CRON_SECRET`

**Option 2: EasyCron**
1. Sign up at https://www.easycron.com
2. Create cron job with same settings as above

**Option 3: GitHub Actions**
```yaml
name: Daily Task Evaluation
on:
  schedule:
    - cron: '0 13 * * *'  # 1 PM UTC daily
jobs:
  evaluate:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Evaluation
        run: |
          curl -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" \
            https://your-domain.com/api/cron/daily-evaluation
```

## Testing

### Local Testing

```bash
# Start dev server
npm run dev

# Test evaluation (in another terminal)
curl http://localhost:3000/api/tasks/evaluate

# Test with specific date
curl -X POST http://localhost:3000/api/tasks/evaluate \
  -H "Content-Type: application/json" \
  -d '{"date": "2026-03-07"}'

# Test cron endpoint (with auth)
curl -H "Authorization: Bearer your_local_secret" \
  http://localhost:3000/api/cron/daily-evaluation
```

### Database Setup for Testing

```sql
-- Insert test profile
INSERT INTO profiles (id, username, int_stat, vit_stat, str_stat)
VALUES ('user-uuid', 'testuser', 10, 10, 10);

-- Insert test tasks
INSERT INTO tasks (user_id, title, stat_type, difficulty, stat_points, 
                   schedule_type, completed, punishment)
VALUES 
  ('user-uuid', 'Daily Exercise', 'STR', 'medium', 3, 'daily', true, 2),
  ('user-uuid', 'Study Time', 'INT', 'hard', 5, 'daily', false, 3);

-- Run evaluation
-- Then check updated profile stats
SELECT * FROM profiles WHERE id = 'user-uuid';
```

**Expected Result**:
- First task (completed): `str_stat = 10 + 3 = 13`
- Second task (not completed): `int_stat = 10 - 3 = 7`
- `total_tasks_completed = 1`

## Future Enhancements

### Prevent Double Evaluation

Currently, the system may re-evaluate the same task if run multiple times on the same day. Consider adding:

1. **Evaluation History Table**:
   ```sql
   CREATE TABLE task_evaluations (
     id UUID PRIMARY KEY,
     task_id UUID REFERENCES tasks(id),
     evaluation_date DATE,
     completed BOOLEAN,
     points_awarded INTEGER,
     created_at TIMESTAMPTZ DEFAULT NOW()
   );
   ```

2. **Update Logic**: Check if task was already evaluated for the date before processing

### Task Reset Logic

For daily tasks, add logic to reset `completed` status each day:

```typescript
// In daily-evaluation endpoint, before evaluation
await supabase
  .from('tasks')
  .update({ completed: false, completed_at: null })
  .eq('schedule_type', 'daily')
  .eq('completed', true);
```

### Notification System

Send users daily summaries:
- Stats gained/lost
- Tasks completed/missed
- Streak tracking

## Troubleshooting

### Cron Job Not Running

1. Check Vercel deployment logs for errors
2. Verify `vercel.json` is in project root
3. Confirm `CRON_SECRET` is set in Vercel environment variables
4. Check cron execution logs in Vercel Dashboard

### Tasks Not Being Evaluated

1. Verify tasks have correct `schedule_type` and dates
2. Check Supabase RLS policies (anon key must have read access to `tasks` and write access to `profiles`)
3. Test manually: `curl http://localhost:3000/api/tasks/evaluate`
4. Check server logs for error messages

### Stats Not Updating

1. Verify `profiles` table exists and has correct columns
2. Check user_id in tasks matches id in profiles
3. Ensure RLS policies allow updates to profiles table
4. Check for foreign key constraints

## Support

For issues or questions, check:
- Server logs in Vercel Dashboard
- Supabase Dashboard → Table Editor (verify data)
- Supabase Dashboard → Logs (check for RLS violations)
