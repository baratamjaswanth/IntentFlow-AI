# IntentFlow – Intent-Based Workflow SaaS (SNH-WD-05)
Say a goal in plain language → planner builds a workflow → backend checks permissions → executes registered actions on real data → verifies → logs → report/CSV.

## Run in VS Code
1. Install Node.js 18+ (https://nodejs.org). Check: `node -v`
2. Open this folder in VS Code → Terminal → New Terminal
3. Run `npm install` once, then `node server.js` (or `npm start`)
4. Open http://localhost:3000

Demo logins (password `demo1234`): admin@demo.com · employee@demo.com · viewer@demo.com
Data is stored in `data/db.json`. Delete that file to reset the demo data.

## Deploy to Render
1. Push this project, including `render.yaml`, to the default branch of a GitHub repository.
2. In Render, choose **New → Blueprint**, connect that repository, and apply the Blueprint.
3. Render creates one Node web service for both the frontend and API.

The Blueprint uses Render's free web-service plan in Singapore. Its filesystem is ephemeral, so the JSON database and user changes can be lost when the service restarts, sleeps, or redeploys; use this deployment for demos only. For persistent production data, switch to a paid service with a persistent disk or migrate storage to a database. To enable Gemini, add `GEMINI_API_KEY` in the Render service's environment settings; it is optional.

## Try these
- "Find all failed payments today" / "Generate last month sales report" / "Find customers who haven't purchased in 90 days"
- "Compare sales across three months" produces a month-by-month INR report.
- In Workspace, change the plan date range or add/remove its report step before executing.
- Admins can save, reorder, version, and schedule reusable workflows in Workflow Builder.
- Sensitive admin-only actions are queued for explicit review in Approvals.
- Reports can be exported as CSV or printed/saved to PDF; Settings supports profile, workspace name, and light/dark theme.
- Viewer tries to execute → blocked (403) and logged.
- "Sync failed payments with the gateway" → requires admin approval and records recovery advice; side-effecting syncs are not automatically retried.
- Free plan stops after 10 runs; admin can switch plans in Billing.

## Optional Gemini
Copy `.env.example` to `.env` and add `GEMINI_API_KEY`. The key stays on the server. Gemini selects a workflow through a constrained function call; the server validates it against the fixed action registry and permission rules. Network errors or invalid responses are logged and fall back to the built-in planner.

## Structure
server.js (API, permissions, executor, audit) · public/ (landing, app, css, js) · data/db.json (auto-created)

## API
POST /api/register · /api/login · /api/logout · GET /api/me · POST /api/intent · POST /api/modify-plan · POST /api/execute · GET/DELETE /api/ai/memory · GET/POST /api/workflows · GET/PUT/DELETE /api/workflows/:id · GET /api/workflows/:id/versions · POST /api/workflows/:id/execute · GET/POST /api/schedules · DELETE /api/schedules/:id · GET /api/approvals · POST /api/approvals/:id/{approve|reject} · GET/PUT /api/settings · GET /api/executions[/id|/id/csv] · GET /api/dashboard · GET/POST /api/team · PUT /api/team/:id · PUT /api/plan

## More
- Demo data: 60 customers, 12 products, 600 payments (24 today). Delete `data/` to regenerate.
- New workflows: "Compare my top products", "Show top customers by spend", "Find customer Priya".
- Pages: Dashboard (analytics) · Workspace · Workflow Builder (versioned templates + one-time schedules) · Approvals · Reports (search, CSV + print-to-PDF) · Data explorer · History · Team · Billing · Settings.
- Tests: `node --test tests/api.test.js`
- Docker: `docker build -t intentflow . && docker run -p 3000:3000 intentflow`
- Postgres reference schema: `database/schema.sql` · API list: `docs/API.md`
- New workspaces created at signup get a copy of the demo data so workflows have something to run on.

## Assistant and payments
- **Flow Assistant** (button at bottom right of the app): answers questions about your role, plan, usage, last failed workflow and today's numbers. Per-user context retains at most 20 short conversation messages and the latest plan; users can inspect or clear it in Settings. Uses Gemini if `GEMINI_API_KEY` is set, otherwise built-in answers from your own data.
- **Checkout** (Billing, admin only): pay by card or UPI in test mode. `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined, any future expiry (MM/YY) and 3-digit CVV. Only the card type and last 4 digits are stored. Invoices appear on the Billing page.
- Free-plan limit: 10 workflows a month. Upgrading to Pro raises it to 200.

## AI command center
- Type or speak supported workflow requests in English, Telugu, or Hindi. Speech input uses the browser Web Speech API; browsers without speech recognition can use typed commands.
- Upload PDF, XLSX, CSV, or TSV files (up to 4 MB) for local analysis and questions about rows, totals, and numeric fields. Files are parsed in memory and are not retained.
- The dashboard provides a 7-day linear revenue projection based on the previous 14 days, failure-spike and high-value transaction flags, recommended workflows, and a daily activity summary. These are heuristic insights, not guaranteed predictions.
- Async workflow runs expose per-step status in Agent Monitor. Recovery only replays verified retry-safe steps; side-effecting gateway syncs are not retried.
- Workflow optimization removes duplicate registered steps. Natural-language edits support a limited set of date-range, failed-payment filter, and report-output changes; they do not create arbitrary actions.
