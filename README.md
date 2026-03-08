This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Supabase Setup

1. Copy `.env.example` to `.env.local`.
2. Fill in:
	- `NEXT_PUBLIC_SUPABASE_URL`
	- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `CRON_SECRET` (generate a random secret for cron job security)
3. (Optional) Set `SUPABASE_TEST_TABLE` to a table your anon key can read.

After starting the app, test your DB connection at:

- `http://localhost:3000/api/supabase-test`

If the table does not exist or your key cannot read it, the API returns a clear error and hint.

## Task Evaluation System

This app includes an automated task evaluation system that runs daily at 1 PM UTC.

### How It Works

- **Completed tasks**: Adds `stat_points` to the user's corresponding stat (INT/VIT/STR)
- **Incomplete tasks**: Subtracts `punishment` points from the corresponding stat
- **Stats cannot go below 0**

### API Endpoints

#### Manual Evaluation

```bash
# Evaluate tasks for today
GET /api/tasks/evaluate

# Evaluate tasks for a specific date
POST /api/tasks/evaluate
Body: { "date": "2026-03-08" }
```

#### Automated Cron (1 PM Daily)

```bash
GET /api/cron/daily-evaluation
Header: Authorization: Bearer YOUR_CRON_SECRET
```

### Deployment

When deploying to **Vercel**:

1. Add `CRON_SECRET` to your Vercel environment variables
2. The cron job in `vercel.json` will automatically run at 1 PM UTC daily
3. View cron logs in your Vercel dashboard

For **other platforms** (Railway, Render, etc.):

1. Use an external cron service (e.g., cron-job.org, EasyCron)
2. Schedule a GET request to `https://your-domain.com/api/cron/daily-evaluation`
3. Add the Authorization header: `Bearer YOUR_CRON_SECRET`
4. Set schedule to run at 1 PM (13:00) daily

### Testing Locally

```bash
# Test the evaluation endpoint
curl http://localhost:3000/api/tasks/evaluate

# Test with authorization (simulating cron)
curl -H "Authorization: Bearer your_cron_secret_here" \
  http://localhost:3000/api/cron/daily-evaluation
```
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
