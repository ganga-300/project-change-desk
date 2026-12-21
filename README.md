# Project Change Desk

A multi-tenant web application for a fictional real-estate developer. Design uploads a revised project brief, AI identifies what changed (with evidence from both versions), a reviewer approves or rejects each change, and Marketing and Sales see the approved impact as a feed and in-app alerts.

Two independent organisations, **Alpha** and **Beta**, run on one codebase. Organisation branding and approval policy are data, not code.

| | |
|---|---|
| Live app | https://web-green-alpha.vercel.app |
| API | https://project-change-desk-84uy.onrender.com (health: `/api/health`) |
| Repository | https://github.com/ganga-300/project-change-desk |

---

## Contents

1. [Requirements coverage](#1-requirements-coverage)
2. [Demo accounts](#2-demo-accounts)
3. [Architecture](#3-architecture)
4. [Database schema](#4-database-schema)
5. [Design patterns](#5-design-patterns)
6. [Security and tenant isolation](#6-security-and-tenant-isolation)
7. [AI integration](#7-ai-integration)
8. [Local setup](#8-local-setup)
9. [Environment variables](#9-environment-variables)
10. [Tests](#10-tests)
11. [Deployment](#11-deployment)
12. [Onboarding another organisation](#12-onboarding-another-organisation)
13. [Demo walkthrough](#13-demo-walkthrough)
14. [Assumptions, limitations and incomplete features](#14-assumptions-limitations-and-incomplete-features)
15. [AI usage disclosure](#15-ai-usage-disclosure)
16. [Third-party dependencies](#16-third-party-dependencies)

---

## 1. Requirements coverage

| Brief requirement | Where it is implemented |
|---|---|
| Two organisations, separate projects, seeded accounts | `server/prisma/seed.ts` |
| Login; users access only their own organisation | `middleware/authenticate.ts`, every repository method takes `orgId` |
| Designers upload, reviewers approve/reject, Marketing views approved changes and alerts; enforced on the server | `lib/permissions.ts`, `middleware/authorize.ts` |
| Upload TXT or text-based PDF; store original content, version number, uploader, timestamp; never overwrite | `modules/documents/*` (`DocumentVersion.originalFile` + `content`) |
| OpenAI structured change summary: old value, new value, evidence from both versions, department, suggested action; uncertain impacts labelled | `modules/ai/*`, `ChangeItem.certainty` + `evidenceVerified` |
| Pending-review screen; approve/reject with comment; decision history | `modules/reviews/*`, `web/src/pages/ComparisonPage.tsx`, `ReviewQueuePage.tsx` |
| Only approved changes become current and visible in the feed | `ReviewRepository.decide` (finalises version), `modules/feed/*` |
| In-app alerts for affected departments after approval | `lib/eventBus.ts` + `modules/notifications/*` |
| Invalid files, missing data, AI timeouts handled; pending state preserved; retry | `documentParser.ts`, `ComparisonService.run`, `POST /api/comparisons/:id/retry` |
| Credentials in environment variables | `server/src/config/env.ts`, `.env.example` files |
| Org name/branding/approval configuration; onboard Beta without copying code | `Organization.config`, `OrgConfigFactory`, `npm run org:onboard` |
| One access-control test and one workflow/AI-parsing test | 32 tests, see [Tests](#10-tests) |

---

## 2. Demo accounts

All data is synthetic. Passwords are not stored in this repository's documentation; the demo password is set with `SEED_DEMO_PASSWORD` when seeding and is shared separately.

| Organisation | Name | Email | Role |
|---|---|---|---|
| Alpha | Alpha Designer | `designer@alpha.example` | Designer: uploads revisions |
| Alpha | Alpha Reviewer | `reviewer@alpha.example` | Reviewer: approves or rejects changes |
| Alpha | Alpha Marketing | `marketing@alpha.example` | Marketing: approved changes and alerts |
| Beta | Beta Reviewer | `reviewer@beta.example` | Reviewer |

Seeded projects: Alpha / **Project A, Cedar Heights** (starts empty, so the demo uploads Version 1 and Version 2 live) and Beta / **Project B, Maple Court** (Version 1 seeded). The exact sample documents from the brief are in [`sample-data/`](sample-data).

---

## 3. Architecture

```
 Browser (React, Vercel)
   │  HTTPS, JSON, Authorization: Bearer <JWT>
   ▼
 Express API (Node.js, Render)
   ├─ Middleware   helmet → cors → json → authenticate → requirePermission → validate (zod)
   ├─ Controllers  thin: read the request, call a service, send the response
   ├─ Services     business rules (versioning, review workflow, approval policy, AI run/retry)
   ├─ Repositories all Prisma queries; every method is scoped by orgId
   ├─ AI adapter   ChangeDetectionProvider ← OpenAiChangeDetectionAdapter (OpenAI SDK)
   └─ Event bus    "change.approved" → notification subscriber
   │
   ▼
 PostgreSQL (Neon)            OpenAI-compatible API (Groq free tier in this build)
```

**Request flow example, approving a change:** `POST /api/changes/:id/decision` → `authenticate` (verifies JWT, reloads user, sets `req.auth.orgId`) → `requirePermission('change:review')` → `validateBody` → `ReviewController.decide` → `ReviewService.decide` (loads the change *within the caller's org*, applies the org's approval strategy) → `ReviewRepository.decide` (one transaction: conditional status update, decision row, version finalisation) → `EventBus.emit('change.approved')` → notifications per department.

**Language:** the whole codebase is TypeScript (server and web). The original plan considered a mixed JS/TS split; we chose all-TypeScript to keep one toolchain and simpler explanations.

```
project-change-desk/
├─ sample-data/                 exact sample briefs from the assignment
├─ server/
│  ├─ prisma/                   schema.prisma, migrations/, seed.ts, onboard-org.ts
│  └─ src/
│     ├─ app.ts, server.ts      Express app factory and entry point
│     ├─ container.ts           composition root (dependency injection)
│     ├─ config/env.ts          validated environment variables
│     ├─ lib/                   prisma singleton, errors, jwt, permissions, eventBus
│     ├─ middleware/            authenticate, authorize, validate, errorHandler
│     ├─ modules/
│     │  ├─ auth/  projects/  documents/  comparisons/  reviews/  feed/  notifications/
│     │  ├─ ai/                 provider interface, OpenAI adapter, prompt, response schema
│     │  └─ organizations/      OrgConfigFactory, approval strategies
│     └─ __tests__/             integration tests and helpers
└─ web/
   └─ src/
      ├─ auth/                  session context, route guard
      ├─ layout/                app shell (branding, navigation, counts)
      ├─ components/            design-system components, change and evidence views
      ├─ pages/                 landing (public), login, dashboard, projects, project, comparison, review queue, feed, alerts
      └─ lib/                   API client, types, formatting
```

### API

| Method | Path | Permission |
|---|---|---|
| POST | `/api/auth/login` | public (rate-limited) |
| GET | `/api/auth/me` | signed in |
| GET | `/api/projects`, `/api/projects/:projectId` | `project:read` |
| POST | `/api/projects/:projectId/versions` (multipart `file`) | `document:upload` |
| GET | `/api/projects/:projectId/versions/:versionId` (text), `/file` (original) | `project:read` |
| GET | `/api/comparisons/:comparisonId` | `review:read` |
| POST | `/api/comparisons/:comparisonId/retry` | `comparison:run` (rate-limited) |
| POST | `/api/comparisons/:comparisonId/close` (revision with no changes) | `change:review` |
| POST | `/api/changes/:changeId/decision` `{decision, comment}` | `change:review` |
| GET | `/api/reviews/queue`, `/api/reviews/history` | `review:read` |
| GET | `/api/feed?projectId=&department=` | `feed:read` |
| GET / POST | `/api/notifications`, `/:id/read`, `/read-all` | `notification:read` |

Role mapping (`server/src/lib/permissions.ts`): Designer = upload, run comparison, read reviews; Reviewer = decide, run comparison, read reviews; Marketing = feed and alerts. All roles can read their organisation's projects.

---

## 4. Database schema

PostgreSQL via Prisma. Full schema: [`server/prisma/schema.prisma`](server/prisma/schema.prisma); SQL migrations: [`server/prisma/migrations/`](server/prisma/migrations).

```
Organization 1─* User
Organization 1─* Project 1─* DocumentVersion
                 Project ─── currentVersion → DocumentVersion (only BASELINE or APPROVED versions)
Project 1─* Comparison (baseVersion → DocumentVersion, targetVersion → DocumentVersion, unique)
Comparison 1─* ChangeItem 1─* ReviewDecision (append-only history) *─1 User (reviewer)
ChangeItem 1─* Notification (one per affected department) 1─* NotificationRead *─1 User
```

| Table | Key columns |
|---|---|
| `Organization` | `slug` (unique), `name`, `config` JSON (branding, approval strategy) |
| `User` | `orgId`, `email` (unique), `passwordHash` (bcrypt), `role` (DESIGNER / REVIEWER / MARKETING), `department` |
| `Project` | `orgId`, `code`, `name`, `currentVersionId` |
| `DocumentVersion` | `orgId`, `projectId`, `versionNumber` (unique per project), `fileName`, `mimeType`, `sizeBytes`, `originalFile` (bytes), `content` (extracted text), `status` (BASELINE / PENDING_REVIEW / APPROVED / REJECTED), `uploadedById`, `uploadedAt` |
| `Comparison` | `orgId`, `baseVersionId`, `targetVersionId`, `status` (PENDING / PROCESSING / COMPLETED / FAILED), `attempts`, `lastError`, `model`, `promptTokens`, `completionTokens`, `startedAt`, `completedAt` |
| `ChangeItem` | `orgId`, `comparisonId`, `field`, `oldValue`, `newValue`, `oldEvidence`, `newEvidence`, `evidenceVerified`, `departments[]`, `suggestedAction`, `certainty` (EXPLICIT / INFERRED), `rationale`, `status` |
| `ReviewDecision` | `orgId`, `changeItemId`, `reviewerId`, `decision`, `comment`, `createdAt` |
| `Notification` | `orgId`, `department`, `changeItemId`, `title`, `body` |
| `NotificationRead` | `notificationId` + `userId` (composite key), `readAt` |

`orgId` is denormalised onto every tenant-owned table so that every query can filter by tenant directly, without joins, and is indexed.

**Version lifecycle:** first upload → `BASELINE` (becomes current). Later uploads → `PENDING_REVIEW` with a `Comparison` against the current version. When the last change of that revision is decided: any approved → `APPROVED` and the project's current version moves to it; all rejected → `REJECTED` and the previous version stays current. Only one revision per project can be in review at a time.

---

## 5. Design patterns

Patterns are used only where they remove a real coupling.

| Pattern | Where | Why it is used here |
|---|---|---|
| **Repository** | `modules/*/*.repository.ts` | All Prisma access in one layer. Every method requires `orgId`; there is no un-scoped "find by id", so tenant isolation is enforced where data is read, not only in controllers. |
| **Singleton** | `lib/prisma.ts` | One `PrismaClient` and one connection pool per process; cached on `globalThis` in development so hot reloads do not exhaust Neon connections. |
| **Adapter** | `modules/ai/openAiAdapter.ts` implements `ChangeDetectionProvider` | Services depend on a provider-neutral interface. The OpenAI SDK, its error types and response shape stay inside the adapter. Switching OpenAI ↔ Groq ↔ Gemini is configuration; tests inject a fake provider. |
| **Factory** | `modules/organizations/orgConfig.ts` (`OrgConfigFactory.create`) | Turns an organisation row into validated branding and a ready approval-strategy object, with safe defaults if config is invalid. Callers never parse config, which is what makes onboarding a data change. |
| **Strategy** | `modules/organizations/approvalStrategies.ts` | Approval policy varies per organisation (`standard`: comment required to reject; `strict`: comment required for every decision). `ReviewService` calls `strategy.validate()` and never branches on organisation. |
| **Observer** | `lib/eventBus.ts` + `modules/notifications/notification.subscriber.ts` | The review workflow publishes `change.approved`; the notification subscriber creates department alerts. New channels (email, Slack, webhooks) can subscribe without changing the workflow. |
| **Middleware** | `middleware/*` | Authentication, permission checks, input validation and error formatting are composed per route, keeping controllers thin and checks consistent. |
| **Dependency injection** | `container.ts` (composition root) | Services receive repositories and providers through constructors. `createApp({ aiProvider })` lets tests swap the AI without mocking modules. |
| **MVC-style layering** | Controller → Service → Repository | Controllers handle HTTP only, services hold rules, repositories hold queries. The React app is the view. |

---

## 6. Security and tenant isolation

- **Tenant isolation.** The organisation is never taken from the request. `authenticate` verifies the JWT, reloads the user from the database and sets `req.auth.orgId`. Every repository query includes `orgId`. Records from another organisation return **404**, not 403, so IDs cannot be probed. Covered by automated tests (Beta reviewer reading an Alpha project, deciding an Alpha change, uploading into an Alpha project, reading feed and alerts).
- **Role permissions on the server.** Each route declares a permission; `requirePermission` checks it against the role map. The UI hides actions for convenience only. The upload route checks the role **before** reading the file.
- **Approval cannot be bypassed.** Decisions require the `change:review` permission and the organisation's approval strategy. The change's status is updated with a conditional `UPDATE … WHERE status = 'PENDING'` inside a transaction, so a change cannot be decided twice, even concurrently. A version becomes current only inside the same transaction that records the final decision. There is no endpoint that sets the current version directly.
- **Authentication.** Passwords hashed with bcrypt. Login is rate-limited (20 per 15 minutes per IP) and compares against a dummy hash for unknown emails to avoid user enumeration by timing. JWT (HS256, 8 h expiry) sent as a Bearer header; the browser keeps it in `sessionStorage` (cleared when the tab closes).
- **Input validation.** zod schemas on bodies, params and query strings; malformed IDs are rejected before database access. Uploads: max 2 MB, one file, type decided by extension **and** content (PDF magic bytes, UTF-8 decoding, binary detection), path components stripped from file names, extracted text limited to 50,000 characters.
- **Secrets.** All secrets are environment variables validated at startup (`config/env.ts`); the AI key never reaches the browser. `.env` files are git-ignored; only `.env.example` placeholders are committed.
- **HTTP hardening.** `helmet` headers, CORS restricted to configured origins, JSON body limit, generic 500 responses (no stack traces).
- **Prompt injection.** Document text is sent as data in a delimited user message; the model's output is never executed, only parsed against a schema, and evidence is checked against the stored text.

---

## 7. AI integration

**Provider.** The integration uses the official `openai` Node SDK. No OpenAI API key was available for this build, so it runs against **Groq's free tier** through Groq's OpenAI-compatible endpoint, with model `openai/gpt-oss-120b` (an open-weight OpenAI model). Switching to OpenAI is configuration only:

```
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=<restricted key>
AI_MODEL=gpt-4o-mini
# remove AI_REASONING_EFFORT for non-reasoning models
```

**Structured, validated output.** The prompt (`modules/ai/prompt.ts`) asks for a JSON object with `field`, `oldValue`, `newValue`, `oldEvidence`, `newEvidence`, `departments`, `suggestedAction`, `certainty`, `rationale`. The request uses JSON mode and `temperature: 0`. The response is then parsed and validated with zod (`aiResponseSchema`). Malformed JSON or schema violations mark the comparison as failed; nothing is partially saved.

**What if the AI invents a change?**
1. Each change must quote verbatim evidence. The server checks that `oldEvidence` occurs in the previous version and `newEvidence` in the new version (`verifyEvidence`). Failures are stored as `evidenceVerified = false` and shown as *Evidence not found, check manually*.
2. Items whose old and new values are identical are dropped.
3. Impacts the model infers are labelled *Inferred impact* with its rationale.
4. Nothing reaches the feed or alerts without a human reviewer's approval.

**Failure handling.** Timeouts (`AI_TIMEOUT_MS`, default 30 s), rate limits, provider errors, a missing key and invalid responses all mark the comparison `FAILED` with a readable reason. The new version is saved and stays `PENDING_REVIEW`. Users can retry (`POST /api/comparisons/:id/retry`). A conditional "claim" update prevents two retries running at once, and a run stuck in `PROCESSING` (for example after a restart) can be retried once it is older than three times the timeout. The SDK also retries transient network/5xx errors once.

**Cost.** Token usage is stored on every comparison. Measured on the assignment's Cedar Heights V1 → V2 documents: **498 prompt + 414 completion tokens** (912 total) with `gpt-oss-120b`. On Groq's free tier the cost is $0. On OpenAI `gpt-4o-mini`, at list prices of about $0.15 per 1M input and $0.60 per 1M output tokens at the time of writing (check current pricing), that is roughly $0.0003 per comparison. Spend is bounded by: a 50,000-character document limit, `max_tokens: 4000`, one comparison per upload, one revision in review per project, and a retry rate limit of 5 per minute.

**Diagnosing an AI timeout.** The failure reason is stored on the comparison and shown in the UI; the API logs `[comparison <id>] attempt failed: <reason>`. Check provider status and rate limits, then retry.

---

## 8. Local setup

Prerequisites: Node.js 20+ and a PostgreSQL database (a free Neon project works).

```bash
git clone https://github.com/ganga-300/project-change-desk.git
cd project-change-desk
npm install                       # installs both workspaces and generates the Prisma client
cp server/.env.example server/.env
cp web/.env.example web/.env      # can stay empty locally
```

Fill in `server/.env` (see [Environment variables](#9-environment-variables)), then:

```bash
npm run db:deploy -w server       # apply migrations (uses DIRECT_URL)
npm run db:seed -w server         # load the synthetic data from the brief
npm run dev:server                # API on http://localhost:4000
npm run dev:web                   # web on http://localhost:5173 (proxies /api to :4000)
```

Useful commands:

| Command | What it does |
|---|---|
| `npm test` | Runs all server tests |
| `npm run build` | Builds server (tsc) and web (Vite) |
| `npm run typecheck` | Type-checks both workspaces |
| `npm run db:reset -w server` | Drops all data, re-applies migrations, re-seeds |
| `npm run org:onboard -w server -- …` | Onboards a new organisation (see section 12) |

---

## 9. Environment variables

**Server (`server/.env`)**

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | Neon **pooled** connection string (host contains `-pooler`), used by the app |
| `DIRECT_URL` | yes | Neon **direct** connection string (same host without `-pooler`), used by `prisma migrate`. PgBouncer cannot hold Prisma's migration lock reliably |
| `JWT_SECRET` | yes | At least 32 random characters, e.g. `openssl rand -hex 32` |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `8h` |
| `CORS_ORIGIN` | yes in production | Comma-separated allowed browser origins, e.g. the Vercel URL |
| `AI_BASE_URL` | no | OpenAI-compatible endpoint. Groq: `https://api.groq.com/openai/v1`; OpenAI: `https://api.openai.com/v1` |
| `AI_API_KEY` | for AI | Provider key. Without it, comparisons fail with a clear, retryable error |
| `AI_MODEL` | no | Default `openai/gpt-oss-120b` |
| `AI_REASONING_EFFORT` | no | `low` / `medium` / `high`, only for reasoning models such as gpt-oss |
| `AI_TIMEOUT_MS` | no | Default `30000` |
| `MAX_UPLOAD_BYTES` | no | Default `2097152` (2 MB) |
| `SEED_DEMO_PASSWORD` | yes when seeding production | Password for the seeded demo accounts (min 10 characters). In development a local fallback is used if unset |
| `ONBOARD_USER_PASSWORD` | for `org:onboard` | Initial password of the onboarded organisation's reviewer |
| `PORT`, `NODE_ENV` | no | Set by the host in production |

**Web (`web/.env`)**

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the API, e.g. `https://<service>.onrender.com`. Leave empty locally; Vite proxies `/api` |

---

## 10. Tests

```bash
npm test
```

- **Unit tests** (no database or network): AI response parsing and validation, evidence verification (invented and swapped evidence are flagged), org config factory and both approval strategies, the role-permission matrix.
- **Integration tests** (`server/src/__tests__/api.integration.test.ts`): run the real Express app and Prisma against the database in `DATABASE_URL`, with a fake AI provider (no key, no cost). Each run creates two throwaway organisations (one `standard`, one `strict`) and deletes them afterwards, so seeded demo data is not touched. For a fully isolated run, point `DATABASE_URL` at a separate Neon branch.

**Result of the last run (executed 21 Dec 2026 against Neon):** `Test Files 4 passed (4), Tests 32 passed (32)`.

| Area | Tests |
|---|---|
| Authentication | valid login; wrong password 401; missing or forged token 401 |
| Access control and tenant isolation | only own projects listed; other org's project by direct URL → 404; Marketing/Reviewer upload → 403; other org's designer upload → 404; Designer/Marketing approve → 403; other org's reviewer approve → 404; feed and alerts empty for the other org |
| Upload and versions | `.docx`, empty file and fake PDF → 400; V1 becomes baseline without AI; second upload blocked while one is in review (409) |
| AI failure and retry | AI timeout → comparison `FAILED`, version stays in review; Marketing retry → 403; retry → `COMPLETED` with verified evidence |
| Workflow | standard policy rejects a rejection without comment; strict policy rejects an approval without comment; version current only after the last decision; re-deciding → 409; only approved changes in the feed; department alerts created; decision history recorded |
| AI parsing (unit) | valid response normalised; fenced JSON accepted; malformed JSON, missing fields and unknown departments rejected; non-changes dropped; empty change list accepted |

Manual browser verification (local): full flow as Designer → Reviewer → Marketing, Beta Reviewer opening an Alpha comparison URL (shown as "not found"), Marketing opening a comparison (refused by the API), mobile layout.

---

## 11. Deployment

Target: **Neon** (PostgreSQL), **Render** (API, free web service), **Vercel** (web, Hobby plan). No paid features are required.

### 11.1 Neon
1. Create a project (free plan). In **Connect**, copy the **pooled** string → `DATABASE_URL`, and the **direct** (unpooled) string → `DIRECT_URL`.

### 11.2 Render (API)
1. New → **Web Service** → connect the GitHub repository.
2. Root directory: `server`. Runtime: Node. Instance type: **Free**.
3. Build command: `npm install --include=dev && npm run build`
4. Start command: `npx prisma migrate deploy && node dist/server.js`
5. Environment variables: `NODE_ENV=production`, `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` (new random value), `CORS_ORIGIN` (the Vercel URL, set after 11.3), `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_REASONING_EFFORT`, `SEED_DEMO_PASSWORD`.
6. After the first deploy, seed once from the Render **Shell** (or locally against the production database): `npm run db:seed`.
7. Check `https://<service>.onrender.com/api/health` returns `{"status":"ok"}`.

Free Render services sleep after inactivity; the first request after a pause can take up to about a minute.

### 11.3 Vercel (web)
1. New Project → import the repository. Root directory: `web`. Framework preset: Vite.
2. Environment variable: `VITE_API_URL=https://<service>.onrender.com`.
3. Deploy. `web/vercel.json` rewrites all routes to `index.html` so deep links work.
4. Copy the Vercel URL into Render's `CORS_ORIGIN` and redeploy the API.

### 11.4 Verify
Sign in as each demo account, upload the two Cedar Heights files, approve a change, check Marketing alerts, and confirm the Beta reviewer gets "not found" on an Alpha URL.

---

## 12. Onboarding another organisation

No code is copied or changed. Branding and approval policy are stored in `Organization.config` and validated by the same factory the API uses.

```bash
cd server
ONBOARD_USER_PASSWORD='<initial password>' npm run org:onboard -- \
  --slug gamma --name "Gamma" --color "#7a4b1f" --strategy strict \
  --reviewer reviewer@gamma.example --project "Project C" --project-name "Birch Park"
```

Beta itself is onboarded this way in the seed: same code, different `config` (green branding, `strict` approval policy). **Scaling to 100 organisations** works the same way: organisations are rows, all queries are indexed by `orgId`, and a new approval policy is one new strategy class registered by name. For larger scale: an admin UI or API for onboarding instead of the CLI, PostgreSQL row-level security as a second isolation layer, and a job queue for AI comparisons.

---

## 13. Demo walkthrough

Follows the brief's 30-minute live sequence. Before the demo: `npm run db:reset -w server` (or reseed production), and wake the Render service by opening `/api/health`.

1. **Architecture (5 min).** Section 3 diagram; Controller → Service → Repository; `orgId` on every table and in every repository method; patterns in section 5.
2. **Main workflow (10 min).**
   - Sign in as **Alpha Designer** → Projects → Cedar Heights → upload `sample-data/alpha-project-a-v1.txt` (baseline, no AI call).
   - Upload `sample-data/alpha-project-a-v2.txt` → the AI comparison opens: facade limestone → terracotta, clubhouse 1,200 → 1,350 sqm, gallery opening 15 → 22 March 2027, each with evidence highlighted in both documents.
   - Show Version history (V2 *In review*, V1 still current).
   - Sign out, sign in as **Alpha Reviewer** → Review queue → Review → try *Reject* without a comment (blocked by Alpha's policy) → approve facade and gallery, reject clubhouse with a comment → V2 becomes *Approved* and current.
   - Sign in as **Alpha Marketing** → Alerts (department alerts) → Approved changes (rejected change absent; filter by department).
3. **Security (5 min).**
   - Copy an Alpha comparison or project URL, sign in as **Beta Reviewer**, open it → *not found*. API equivalent: `curl -H "Authorization: Bearer <beta token>" <api>/api/projects/<alpha project id>` → 404.
   - Non-reviewer approval: as Alpha Marketing, `POST /api/changes/<id>/decision` → 403 *Your role (marketing) cannot perform this action*. The automated tests cover the same cases (`npm test`).
4. **Live change (5 min).** Typical candidates: a status filter on the review queue (add a query parameter in `ReviewRepository.queue`, a `<select>` in `ReviewQueuePage`), or a validation rule (for example a minimum comment length in `approvalStrategies.ts`, with a unit test next to the existing ones).
5. **Deployment, failure handling, scale (5 min).** Section 11; AI failure → `FAILED` + retry (demonstrable by setting `AI_TIMEOUT_MS=1` locally); onboarding (section 12).

---

## 14. Assumptions, limitations and incomplete features

**Assumptions**
- Review is per change item. A revision becomes current once all its changes are decided and at least one is approved; if all are rejected, the revision is rejected and the previous version stays current. A revision where the AI finds no changes can be accepted or rejected as a whole.
- The first upload of a project is its baseline and becomes current without review (there is nothing to compare it with).
- One revision per project can be in review at a time, so the comparison base is unambiguous.
- Users with a department (Designer → Design, Marketing → Marketing) see their department's alerts; reviewers see all alerts in their organisation. Sales alerts are created and stored, but there is no Sales user in the seed data.
- Beta Version 1 is a seed import (no uploader), because the brief defines no Beta designer account.

**Limitations**
- AI runs inside the upload request (typically 5–20 s). A job queue with polling or webhooks would be better at scale.
- Alerts are created after the approval commits; if alert creation fails it is logged but not retried (a transactional outbox would guarantee delivery).
- Uploaded files are stored in PostgreSQL (fine for small briefs); object storage would be used for large files.
- Scanned/image-only PDFs are rejected (no OCR).
- JWTs cannot be revoked before expiry (a deleted user is rejected, because each request reloads the user).
- Integration tests use the configured database (they create and delete their own organisations).
- Free Render instances sleep when idle (cold start up to about a minute).
- No end-to-end browser test suite; the browser flow was verified manually.

**Not implemented**
- External email/WhatsApp notifications (not required by the brief).
- Admin UI for onboarding organisations (CLI script instead).
- Password reset and user management.
- Self sign-up, by design: accounts are provisioned per organisation (seed or `org:onboard`), so users cannot choose their own tenant or role.

**Before an enterprise release:** SSO, refresh tokens with revocation, audit log export, PostgreSQL row-level security, background job queue for AI with per-organisation quotas, monitoring and alerting (structured logs, error tracking), object storage with virus scanning, automated E2E tests in CI.

**Time spent:** _to be filled in by the candidate._

---

## 15. AI usage disclosure

- **Development:** this project was built with the help of an AI coding assistant (Claude Code, Anthropic) for scaffolding, implementation, tests and documentation, under my direction and review. I can explain and modify every part of it.
- **Runtime:** document comparison uses an LLM through the OpenAI SDK. This build uses Groq's free tier (`openai/gpt-oss-120b`) because no OpenAI key was available; see section 7.
- No real client data was used; all documents and accounts are synthetic, from the brief.

---

## 16. Third-party dependencies

**Server:** `express` 5, `cors`, `helmet`, `express-rate-limit`, `dotenv`, `zod` 4, `@prisma/client` / `prisma` 6, `bcryptjs`, `jsonwebtoken`, `multer` 2 (memory storage), `openai` (official SDK), `pdf-parse` 2. Dev: `typescript`, `tsx`, `vitest`, `supertest`, `@types/*`.

**Web:** `react` 19, `react-dom`, `react-router` 7, `@fontsource/ibm-plex-sans` (self-hosted font), `tailwindcss` 4 with `@tailwindcss/vite`, `vite`, `@vitejs/plugin-react`, `typescript`.

**Services:** Neon (PostgreSQL), Render (API hosting), Vercel (web hosting), Groq (LLM API).

All dependencies are open source and used through their public APIs; no third-party code was copied into the repository.
