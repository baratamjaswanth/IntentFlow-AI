# API (JSON, send `Authorization: Bearer <token>` after login)
| Method | Path | Purpose |
|---|---|---|
| POST | /api/register | name, email, password, org → new workspace (admin) with copy of demo data |
| POST | /api/login | email, password → token |
| POST | /api/logout | end session |
| GET | /api/me | user, org, plan usage, permissions |
| POST | /api/intent | `{text}` → validated intent, extracted parameters, explained workflow steps, blocked steps, and planner source (or a clarification) |
| POST | /api/modify-plan | `{planId, instruction}` → safely adjusts supported ranges or report step |
| POST | /api/optimize-plan | `{planId}` → removes duplicate registered steps from a generated plan |
| POST | /api/optimize-workflow | `{steps}` → removes duplicate registered steps from a workflow draft |
| POST | /api/execute | `{planId}` → runs the plan; 403 viewer, 402 limit reached, 409 duplicate |
| POST | /api/ai/run | `{planId}` → starts an asynchronous workflow (202); sensitive actions are queued for approval |
| GET | /api/ai/monitor | recent visible executions, including agent progress |
| GET | /api/ai/monitor/:id | status, step logs, verification, duration, and recovery advice for a visible execution |
| POST | /api/ai/recover/:id | safely resumes a failed execution only when prior steps are verified and all replayed actions are retry-safe |
| GET | /api/ai/memory | current user's recent AI messages and latest plan summary |
| DELETE | /api/ai/memory | clear current user's saved AI context |
| GET | /api/ai/insights | organization-scoped 14-day revenue series, 7-day linear forecast, anomalies, unusual transactions, and recommendations |
| GET | /api/ai/summary | today's organization activity summary (admins) or the user's own activity |
| POST | /api/documents/analyze | `{fileName, data, question?}` with base64 file data; locally analyzes PDF, XLSX, CSV, or TSV up to 4 MB |
| GET | /api/workflow-actions | approved action registry for the visual builder |
| GET/POST | /api/workflows | list organization templates / create a validated template (admin) |
| GET/PUT/DELETE | /api/workflows/:id | get, versioned update, or delete an organization template |
| GET | /api/workflows/:id/versions | prior workflow versions |
| POST | /api/workflows/:id/execute | execute a saved workflow template |
| GET/POST | /api/schedules | list schedules / schedule a saved workflow once in the future |
| DELETE | /api/schedules/:id | cancel a pending schedule |
| GET | /api/approvals | admin review queue |
| POST | /api/approvals/:id/approve | approve and execute a sensitive workflow |
| POST | /api/approvals/:id/reject | reject a sensitive workflow |
| GET/PUT | /api/settings | get or update profile, organization name, and theme preferences |
| GET | /api/executions | audit trail (admin sees all, others see their own) |
| GET | /api/executions/:id | full action log + report |
| GET | /api/executions/:id/csv | CSV download (needs export permission) |
| GET | /api/dashboard | counts, time saved, recent activity |
| GET/POST | /api/team | list / add members (admin) |
| PUT | /api/team/:id | `{role}` change role (admin) |
| PUT | /api/plan | `{plan}` free/pro/team (admin) |
| GET | /api/payments?status=FAILED, /api/customers, /api/products | raw data |
| POST | /api/assist | `{q}` → in-app helper answer + suggestions (uses your role, plan, usage, last workflow, today's data, and latest plan context) |
| GET | /api/billing | saved payment method (type + last4) and invoices |
| POST | /api/billing/pay | admin only. `{plan:'pro'|'team', type:'card', number, expiry:'MM/YY', cvv}` or `{type:'upi', upi}`. 400 invalid, 402 declined |
| DELETE | /api/billing/method | admin only, remove saved method |

All monetary amounts are in Indian rupees (INR). Pro is ₹2,499/month and Team is ₹8,499/month.
Authentication, intent planning, execution, and payment routes have per-IP rate limits and return HTTP 429 with a `Retry-After` header when exceeded.
AI context is scoped to the authenticated user and retains up to 20 messages, each truncated to 300 characters. Gemini function calls are restricted to built-in workflows and validated server-side; when Gemini is unavailable, the rule-based planner remains active.

Voice input is provided by the browser Web Speech API and depends on browser support. The language selector supports English, Telugu, and Hindi commands. Document uploads are parsed in memory on the server and are not persisted; the request body limit is 6 MB and the individual file limit is 4 MB. Spreadsheet analysis reads up to 5,000 data rows and 80 columns. Revenue forecasts and recommendations are heuristic, not model guarantees.
