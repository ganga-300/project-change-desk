<p align="center">
  <img src="docs/logo.svg" width="56" height="56" alt="Project Change Desk logo">
</p>

<h1 align="center">Project Change Desk</h1>

<p align="center">
  <strong>Brief revisions, reviewed before they reach sales.</strong><br>
  AI-assisted change review for real-estate project briefs, with evidence, approvals and tenant isolation built in.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache%202.0-0f2c47"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-1f4e79">
  <img alt="Node.js 22" src="https://img.shields.io/badge/node-22-2b6a3e">
  <img alt="Tests: 53 passing" src="https://img.shields.io/badge/tests-53%20passing-2b6a3e">
  <a href="SECURITY.md"><img alt="Security policy" src="https://img.shields.io/badge/security-policy-f2b33d"></a>
</p>

<p align="center">
  <a href="https://web-green-alpha.vercel.app"><strong>Open the live app</strong></a> |
  <a href="#technical-documentation">Technical documentation</a> |
  <a href="SECURITY.md">Security policy</a> |
  <a href="#license">License</a>
</p>

<p align="center">
  <img src="docs/screenshots/landing-hero.jpg" alt="Project Change Desk landing page: the headline Catch the change before it goes to print, beside a line drawing of the Cedar Heights tower" width="100%">
</p>

---

## Deliverables

| Deliverable | Where | Notes |
|---|---|---|
| **Working application** | https://web-green-alpha.vercel.app | Frontend on Vercel. API at https://project-change-desk-84uy.onrender.com ([health check](https://project-change-desk-84uy.onrender.com/api/health)). The API runs on a free instance: the first request after it has been idle can take up to a minute. |
| **Source code** | https://github.com/ganga-300/project-change-desk | npm workspaces monorepo: `server/` (API) and `web/` (React app). |
| **Login details** | Sent privately with the submission | The four demo accounts are listed [below](#demo-access). Their password is **never stored in this repository**; it is shared through the private submission channel only. |
| **Technical documentation** | [This README](#technical-documentation), [SECURITY.md](SECURITY.md) | Architecture, schema, design patterns, security model, AI usage and cost, setup, tests, deployment and limitations. |

---

## What it does

A real-estate developer runs several companies (organisations). Their design teams keep revising project briefs, and marketing and sales keep working from outdated versions. Project Change Desk closes that gap:

1. **A designer uploads** a revised brief (TXT or text-based PDF). Every version is stored, nothing is overwritten.
2. **The AI compares** it with the last approved version and returns each change with its old value, new value, a verbatim quote from both versions, the departments affected and a suggested action. The server verifies every quote against the stored documents.
3. **A reviewer decides** each change, with a comment for the record. The revision becomes current only when every change is decided.
4. **Marketing and Sales are told**: approved changes appear in the change feed and each affected department gets an in-app alert. Rejected changes never reach them.

<table>
  <tr>
    <td colspan="2"><img src="docs/screenshots/dashboard.jpg" alt="Overview page: next step, key figures, recently approved changes, projects and alerts"><br><sub><b>Overview.</b> Starts with the next thing to do for the signed-in role. The sidebar takes the organisation's colour.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/review-screen.jpg" alt="Review screen in the app, with changes and quotes from both versions"><br><sub><b>Review screen.</b> Every change with its quotes from both versions.</sub></td>
    <td width="50%"><img src="docs/screenshots/evidence.jpg" alt="Landing page: the Cedar Heights brief with three old values struck out and the new values beside them"><br><sub><b>The brief.</b> The landing page shows three small edits that are easy to miss.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/workflow.jpg" alt="Landing page: three changes circled on the building drawing and listed with old and new values"><br><sub><b>How it works.</b> The landing page follows one revision from upload to alert, with each change marked on the drawing.</sub></td>
  </tr>
</table>

### Key capabilities

| | |
|---|---|
| **Multi-tenant** | Alpha and Beta run on one codebase with separate data, branding and approval policy. A record from another organisation is answered with "not found". |
| **Role-based access** | Designer, Reviewer and Marketing permissions are enforced by the API on every request, not by the UI. |
| **Evidence-checked AI** | Structured, schema-validated output. Invented quotes are flagged; inferred impacts are labelled. |
| **Human approval** | Nothing becomes current or reaches the feed without a reviewer's decision. Full decision history. |
| **Resilient** | Invalid files, missing data and AI timeouts are handled; the upload is kept and the analysis can be retried. |
| **Outdated-materials tracker** | Marketing lists its brochures, sales decks and web pages with the facts they state. An approved change flags the ones it makes outdated, with a due date. |
| **Configurable** | New organisations are onboarded with one command; branding and approval policy are data. |

---

## Demo access

All companies, projects, documents and people are fictional and come from the assignment brief.

| Organisation | Account | Email | Can |
|---|---|---|---|
| Alpha | Alpha Designer | `designer@alpha.example` | Upload revised briefs, follow their review |
| Alpha | Alpha Reviewer | `reviewer@alpha.example` | Approve or reject each change |
| Alpha | Alpha Marketing | `marketing@alpha.example` | See approved changes and Marketing alerts |
| Beta | Beta Reviewer | `reviewer@beta.example` | Review Beta's project only |

> **Password:** shared privately with the submission. All four accounts use the same demo password, set at seed time through the `SEED_DEMO_PASSWORD` environment variable. It is stored only as a bcrypt hash and is rotated after the review period.

**Suggested tour (5 minutes):** sign in as **Alpha Designer**, open *Cedar Heights* and upload [`sample-data/alpha-project-a-v1.txt`](sample-data/alpha-project-a-v1.txt), then [`alpha-project-a-v2.txt`](sample-data/alpha-project-a-v2.txt). Sign in as **Alpha Reviewer** to decide the three changes, then as **Alpha Marketing** to see the alerts. Finally sign in as **Beta Reviewer** and paste an Alpha URL: it is reported as not found.

---

## Security

Security is part of the design, not a layer on top. The full policy and how to report a vulnerability are in **[SECURITY.md](SECURITY.md)**.

| Control | Implementation |
|---|---|
| Tenant isolation | Organisation taken from the authenticated user, never from the request. Every repository method requires `orgId`. Cross-tenant access returns 404. Covered by automated tests. |
| Authorisation | Central permission map and `requirePermission` middleware on every route. The upload route checks the role before reading the file. |
| Approval integrity | Conditional `UPDATE … WHERE status = 'PENDING'` in a transaction: a change cannot be decided twice, even concurrently. The current version moves only inside that transaction. |
| Authentication | bcrypt password hashes, rate-limited login (20 per 15 min per IP), timing-safe handling of unknown emails, HS256 JWT with 8-hour expiry, user reloaded on every request. |
| Input validation | zod on every body, parameter and query. Uploads: 2 MB limit, type checked by extension and content, file names sanitised, text length capped. |
| Secrets | Environment variables only, validated at startup. AI key and database credentials stay on the server. `.env` files are git-ignored; only placeholders are committed. |
| HTTP hardening | `helmet` (CSP, HSTS, `nosniff`, frame protection), CORS restricted to the deployed frontend, JSON body limit, no stack traces in responses. |
| AI safety | Document text is passed as data; model output is never executed, only parsed against a schema; quotes are verified; a human approves every change. |
| No self sign-up | Accounts are provisioned per organisation, so a user can never choose their own tenant or role. |

---

## Technical documentation

1. [Requirements coverage](#1-requirements-coverage)
2. [Architecture](#2-architecture)
3. [Database schema](#3-database-schema)
4. [Design patterns](#4-design-patterns)
5. [AI integration](#5-ai-integration)
6. [Local setup](#6-local-setup)
7. [Environment variables](#7-environment-variables)
8. [Tests](#8-tests)
9. [Deployment](#9-deployment)
10. [Onboarding another organisation](#10-onboarding-another-organisation)
11. [Assumptions and limitations](#11-assumptions-and-limitations)
12. [AI usage disclosure](#12-ai-usage-disclosure)
13. [Third-party dependencies](#13-third-party-dependencies)

### 1. Requirements coverage

| Brief requirement | Where it is implemented |
|---|---|
| Two organisations, separate projects, seeded accounts | `server/prisma/seed.ts` |
| Login; users access only their own organisation | `middleware/authenticate.ts`; every repository method takes `orgId` |
| Designers upload, reviewers approve/reject, Marketing views approved changes and alerts, enforced on the server | `lib/permissions.ts`, `middleware/authorize.ts` |
| Upload TXT or text-based PDF; store original content, version number, uploader, timestamp; never overwrite | `modules/documents/*` (`DocumentVersion.originalFile` and `content`) |
| Structured AI change summary: old value, new value, evidence from both versions, department, suggested action; uncertain impacts labelled | `modules/ai/*`, `ChangeItem.certainty`, `ChangeItem.evidenceVerified` |
| Pending-review screen; approve/reject with comment; decision history | `modules/reviews/*`, `web/src/pages/ComparisonPage.tsx`, `ReviewQueuePage.tsx` |
| Only approved changes become current and visible in the feed | `ReviewRepository.decide` (finalises the version), `approvedText.ts` (keeps rejected changes out), `modules/feed/*` |
| In-app alerts for affected departments after approval | `lib/eventBus.ts`, `modules/notifications/*` |
| Invalid files, missing data, AI timeouts handled; pending state preserved; retry | `documentParser.ts`, `ComparisonService.run`, `POST /api/comparisons/:id/retry` |
| Credentials in environment variables | `server/src/config/env.ts`, `.env.example` files |
| Organisation name, branding and approval configuration; onboard Beta without copying code | `Organization.config`, `OrgConfigFactory`, `npm run org:onboard` |
| At least one access-control test and one workflow or AI-parsing test | 53 tests, see [Tests](#8-tests) |

### 2. Architecture

```
 Browser (React 19, Vercel)
   │  HTTPS, JSON, Authorization: Bearer <JWT>
   ▼
 Express 5 API (Node.js 22, Render)
   ├─ Middleware   helmet → cors → json → authenticate → requirePermission → validate (zod)
   ├─ Controllers  thin: read the request, call a service, send the response
   ├─ Services     business rules (versioning, review workflow, approval policy, AI run and retry)
   ├─ Repositories all Prisma queries; every method is scoped by orgId
   ├─ AI adapter   ChangeDetectionProvider ← OpenAiChangeDetectionAdapter (official OpenAI SDK)
   └─ Event bus    "change.approved" → notification subscriber
   │
   ▼
 PostgreSQL (Neon)            OpenAI-compatible LLM API (Groq free tier in this build)
```

**Request flow, approving a change:** `POST /api/changes/:id/decision` → `authenticate` (verifies the JWT, reloads the user, sets `req.auth.orgId`) → `requirePermission('change:review')` → `validateBody` → `ReviewController.decide` → `ReviewService.decide` (loads the change within the caller's organisation, applies the organisation's approval strategy) → `ReviewRepository.decide` (one transaction: conditional status update, decision row, version finalisation) → `EventBus.emit('change.approved')` → one alert per affected department.

The whole codebase is TypeScript (strict), server and web.

```
project-change-desk/
├─ docs/                        logo and screenshots used in this README
├─ sample-data/                 exact sample briefs from the assignment
├─ server/
│  ├─ prisma/                   schema.prisma, migrations/, seed.ts, onboard-org.ts
│  └─ src/
│     ├─ app.ts, server.ts      Express app factory and entry point
│     ├─ container.ts           composition root (dependency injection)
│     ├─ config/env.ts          validated environment variables
│     ├─ lib/                   prisma singleton, errors, jwt, permissions, event bus
│     ├─ middleware/            authenticate, authorize, validate, errorHandler
│     ├─ modules/
│     │  ├─ auth/  projects/  documents/  comparisons/  reviews/  feed/  notifications/  materials/
│     │  ├─ ai/                 provider interface, OpenAI adapter, prompt, response schema
│     │  └─ organizations/      OrgConfigFactory, approval strategies
│     └─ __tests__/             integration tests and helpers
├─ web/
│  └─ src/
│     ├─ auth/                  session context, route guard
│     ├─ layout/                app shell (branding, navigation, counts)
│     ├─ components/            design-system components, change and evidence views
│     ├─ pages/                 landing (public), login, dashboard, projects, project, comparison, review queue, feed, materials, alerts
│     └─ lib/                   API client, types, formatting
└─ render.yaml                  Render blueprint for the API
```

#### API

| Method | Path | Permission |
|---|---|---|
| POST | `/api/auth/login` | public (rate-limited) |
| GET | `/api/auth/me` | signed in |
| GET | `/api/projects`, `/api/projects/:projectId` | `project:read` |
| POST | `/api/projects/:projectId/versions` (multipart `file`) | `document:upload` |
| GET | `/api/projects/:projectId/versions/:versionId` (text), `/file` (original) | `project:read`; a version in review or rejected also needs `review:read` |
| GET | `/api/comparisons/:comparisonId` | `review:read` |
| POST | `/api/comparisons/:comparisonId/retry` | `comparison:run` (rate-limited) |
| POST | `/api/comparisons/:comparisonId/close` (revision with no changes) | `change:review` |
| POST | `/api/changes/:changeId/decision` `{decision, comment}` | `change:review` |
| GET | `/api/reviews/queue`, `/api/reviews/history` | `review:read` |
| GET | `/api/feed?projectId=&department=` | `feed:read` |
| GET, POST | `/api/notifications`, `/:id/read`, `/read-all` | `notification:read` |
| GET | `/api/materials?projectId=`, `/api/materials/facts?projectId=` | `material:read` |
| POST, DELETE | `/api/materials`, `/:id/updated` `{flagIds}`, `/:id` | `material:manage` |
| GET | `/api/health` | public |

Roles (`server/src/lib/permissions.ts`): Designer can upload, run comparisons and read reviews. Reviewer can decide, run comparisons and read reviews. Marketing can read the feed and alerts, and manages the materials list. All roles can read their own organisation's projects and materials.

### 3. Database schema

PostgreSQL through Prisma. Full schema: [`server/prisma/schema.prisma`](server/prisma/schema.prisma). SQL migrations: [`server/prisma/migrations/`](server/prisma/migrations).

```
Organization 1─* User
Organization 1─* Project 1─* DocumentVersion
                 Project ─── currentVersion → DocumentVersion (only BASELINE or APPROVED versions)
Project 1─* Comparison (baseVersion → DocumentVersion, targetVersion → DocumentVersion, unique)
Comparison 1─* ChangeItem 1─* ReviewDecision (append-only history) *─1 User (reviewer)
Project 1─* Material 1─* MaterialFlag *─1 ChangeItem
ChangeItem 1─* Notification (one per affected department) 1─* NotificationRead *─1 User
```

| Table | Key columns |
|---|---|
| `Organization` | `slug` (unique), `name`, `config` JSON (branding, approval strategy) |
| `User` | `orgId`, `email` (unique), `passwordHash` (bcrypt), `role`, `department` |
| `Project` | `orgId`, `code`, `name`, `currentVersionId` |
| `DocumentVersion` | `orgId`, `projectId`, `versionNumber` (unique per project), `fileName`, `mimeType`, `sizeBytes`, `originalFile` (bytes), `content` (extracted text), `approvedContent` (text in force after a mixed review), `status`, `uploadedById`, `uploadedAt` |
| `Comparison` | `orgId`, `baseVersionId`, `targetVersionId`, `status`, `attempts`, `lastError`, `model`, `promptTokens`, `completionTokens`, `startedAt`, `completedAt` |
| `ChangeItem` | `orgId`, `comparisonId`, `field`, `oldValue`, `newValue`, `oldEvidence`, `newEvidence`, `evidenceVerified`, `departments[]`, `suggestedAction`, `certainty`, `rationale`, `status` |
| `ReviewDecision` | `orgId`, `changeItemId` or `comparisonId` (a revision without changes), `reviewerId`, `decision`, `comment`, `createdAt` |
| `Notification` | `orgId`, `department`, `changeItemId`, `title`, `body` |
| `Material` | `orgId`, `projectId`, `name`, `type`, `department`, `url`, `facts[]`, `archivedAt` |
| `MaterialFlag` | `materialId` and `changeItemId` (unique), `dueAt`, `resolvedAt`, `resolvedById` |
| `NotificationRead` | `notificationId` and `userId` (composite key), `readAt` |

`orgId` is stored on every tenant-owned table and indexed, so every query filters by tenant directly.

**Version lifecycle:** the first upload is the `BASELINE` and becomes current. Later uploads are `PENDING_REVIEW`, with a `Comparison` against the current version. When the last change of a revision is decided: if any change was approved, the revision becomes `APPROVED` and current, and any rejected change is put back to its previous wording in `approvedContent`, which Marketing reads and the next version is compared with; if all were rejected, it becomes `REJECTED` and the previous version stays current. Only one revision per project can be in review at a time.

### 4. Design patterns

Patterns are used only where they remove a real coupling.

| Pattern | Where | Why |
|---|---|---|
| **Repository** | `modules/*/*.repository.ts` | All Prisma access in one layer. Every method requires `orgId`; there is no unscoped "find by id", so isolation is enforced where data is read. |
| **Singleton** | `lib/prisma.ts` | One `PrismaClient` and connection pool per process; cached in development so hot reloads do not exhaust Neon connections. |
| **Adapter** | `modules/ai/openAiAdapter.ts` implements `ChangeDetectionProvider` | Services depend on a provider-neutral interface. Switching OpenAI, Groq or another compatible provider is configuration; tests inject a fake provider. |
| **Factory** | `OrgConfigFactory.create` in `modules/organizations/orgConfig.ts` | Turns an organisation row into validated branding and an approval strategy, with safe defaults. This is what makes onboarding a data change. |
| **Strategy** | `modules/organizations/approvalStrategies.ts` | `standard` (comment required to reject) and `strict` (comment required for every decision). `ReviewService` never branches on organisation. |
| **Observer** | `lib/eventBus.ts`, `modules/notifications/notification.subscriber.ts` | The workflow publishes `change.approved`; alerts and the materials tracker subscribe independently. Email or Slack could subscribe without changing the workflow. |
| **Middleware** | `middleware/*` | Authentication, permissions, validation and error formatting composed per route. |
| **Dependency injection** | `container.ts` | Services receive repositories and providers through constructors; `createApp({ aiProvider })` lets tests swap the AI. |
| **Layering (MVC-style)** | Controller → Service → Repository | Controllers handle HTTP, services hold rules, repositories hold queries. The React app is the view. |

### 5. AI integration

**Provider.** The official `openai` Node SDK. No OpenAI key was available for this build, so it runs on **Groq's free tier** through its OpenAI-compatible endpoint, with model `openai/gpt-oss-120b` (an open-weight OpenAI model). Switching to OpenAI is configuration only:

```
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=<restricted key>
AI_MODEL=gpt-4o-mini
# remove AI_REASONING_EFFORT for non-reasoning models
```

**Structured, validated output.** JSON mode, `temperature: 0`, and a zod schema (`aiResponseSchema`) for `field`, `oldValue`, `newValue`, `oldEvidence`, `newEvidence`, `departments`, `suggestedAction`, `certainty` and `rationale`. Malformed output marks the comparison as failed; nothing is partially saved.

**If the AI invents a change:** each change must quote verbatim evidence and the server checks the quotes against both stored documents (`verifyEvidence`); failures are shown as *Evidence not found, check manually*. Items with identical old and new values are dropped. Inferred impacts are labelled with their rationale. Nothing reaches the feed or alerts without a reviewer's approval.

**Failures.** Timeouts (`AI_TIMEOUT_MS`, default 30 s), rate limits, provider errors, a missing key and invalid responses mark the comparison `FAILED` with a readable reason. The version is saved and stays in review, and it can be retried. A conditional "claim" update prevents two retries running at once.

**Cost.** Token usage is stored on every comparison. Measured on the Cedar Heights V1 to V2 documents: **498 prompt and 414 completion tokens** (912 in total). On Groq's free tier this costs nothing. On OpenAI `gpt-4o-mini`, at list prices of about $0.15 per million input and $0.60 per million output tokens at the time of writing (check current pricing), it is roughly $0.0003 per comparison. Spend is bounded by a 50,000-character document limit, `max_tokens: 4000`, one comparison per upload, one revision in review per project, and a retry limit of 5 per minute.

### 6. Local setup

Prerequisites: Node.js 20 or later (22 recommended) and a PostgreSQL database (a free Neon project works).

```bash
git clone https://github.com/ganga-300/project-change-desk.git
cd project-change-desk
npm install                       # installs both workspaces and generates the Prisma client
cp server/.env.example server/.env
cp web/.env.example web/.env      # can stay empty locally
```

Fill in `server/.env` (see [Environment variables](#7-environment-variables)), then:

```bash
npm run db:deploy -w server       # apply migrations (uses DIRECT_URL)
npm run db:seed -w server         # load the synthetic data from the brief
npm run dev:server                # API on http://localhost:4000
npm run dev:web                   # web on http://localhost:5173 (proxies /api to :4000)
```

| Command | What it does |
|---|---|
| `npm test` | Runs all server tests |
| `npm run build` | Builds the server (tsc) and the web app (Vite) |
| `npm run typecheck` | Type-checks both workspaces |
| `npm run db:reset -w server` | Drops all data, re-applies migrations and re-seeds |
| `npm run org:onboard -w server -- …` | Onboards a new organisation |

### 7. Environment variables

**Server (`server/.env`)**

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | Neon **pooled** connection string (host contains `-pooler`), used by the app |
| `DIRECT_URL` | yes | Neon **direct** connection string, used only by `prisma migrate` |
| `JWT_SECRET` | yes | At least 32 random characters, e.g. `openssl rand -hex 32` |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `8h` |
| `CORS_ORIGIN` | yes in production | Comma-separated allowed browser origins |
| `AI_BASE_URL` | no | OpenAI-compatible endpoint |
| `AI_API_KEY` | for AI | Provider key; without it, comparisons fail with a clear, retryable error |
| `AI_MODEL` | no | Default `openai/gpt-oss-120b` |
| `AI_REASONING_EFFORT` | no | `low`, `medium` or `high`, for reasoning models only |
| `AI_TIMEOUT_MS` | no | Default `30000` |
| `MAX_UPLOAD_BYTES` | no | Default `2097152` (2 MB) |
| `SEED_DEMO_PASSWORD` | when seeding production | Demo account password (at least 10 characters). Never commit it |
| `ONBOARD_USER_PASSWORD` | for `org:onboard` | Initial password of an onboarded organisation's reviewer |

**Web (`web/.env`)**

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the API. Leave empty locally; Vite proxies `/api` |

### 8. Tests

```bash
npm test
```

- **Unit tests** (no database or network): AI response parsing and validation, evidence verification, the approved text after a mixed review, organisation config and both approval strategies, the role permission matrix.
- **Integration tests** (`server/src/__tests__/api.integration.test.ts`): the real Express app and Prisma against the database in `DATABASE_URL`, with a fake AI provider (no key, no cost). Each run creates two throwaway organisations and deletes them afterwards.

**Last run:** `Test Files 7 passed (7), Tests 53 passed (53)`.

| Area | Covered |
|---|---|
| Authentication | valid login; wrong password 401; missing or forged token 401 |
| Access control and tenant isolation | only own projects listed; another organisation's project by URL is 404; Marketing or Reviewer upload is 403; Designer or Marketing approval is 403; another organisation's reviewer approval is 404; feed and alerts empty for the other organisation |
| Upload and versions | `.docx`, empty file and fake PDF rejected; V1 becomes the baseline; second upload blocked while one is in review |
| AI failure and retry | timeout marks the comparison failed and keeps the version in review; Marketing retry 403; retry completes with verified evidence |
| Workflow | standard and strict approval policies; version current only after the last decision; re-deciding is 409; only approved changes in the feed; rejected changes kept out of the brief in force; Marketing cannot open a version in review; two simultaneous last decisions; department alerts; decision history, including revisions without changes |
| Outdated materials | only Marketing manages; other organisations get 404; unsafe links rejected; only materials stating the approved fact are flagged; rejected changes flag nothing; a change approved meanwhile stays open |
| AI parsing | valid and fenced JSON accepted; malformed JSON, missing fields and unknown departments rejected; non-changes dropped |

### 9. Deployment

**Neon** (PostgreSQL), **Render** (API, free web service) and **Vercel** (web, Hobby plan). No paid features are required.

1. **Neon:** create a project and copy the pooled string to `DATABASE_URL` and the direct string to `DIRECT_URL`.
2. **Render:** create a Web Service from the repository (or a Blueprint from [`render.yaml`](render.yaml)). Root directory empty. Build `npm ci --include=dev && npm run build -w server`. Start `npm run start:prod -w server` (applies pending migrations, then starts the API). Health check `/api/health`. Set the server variables above, with a new `JWT_SECRET`.
3. **Seed once** against the production database: `npm run db:seed -w server` with `SEED_DEMO_PASSWORD` set.
4. **Vercel:** import the repository with root directory `web` (Vite). Set `VITE_API_URL` to the Render URL. [`web/vercel.json`](web/vercel.json) sends every route to the app so deep links work.
5. Set Render's `CORS_ORIGIN` to the Vercel URL and redeploy.

### 10. Onboarding another organisation

No code is copied or changed. Branding and approval policy are stored in `Organization.config` and validated by the same factory the API uses.

```bash
cd server
ONBOARD_USER_PASSWORD='<initial password>' npm run org:onboard -- \
  --slug gamma --name "Gamma" --color "#7a4b1f" --strategy strict \
  --reviewer reviewer@gamma.example --project "Project C" --project-name "Birch Park"
```

**Scaling to 100 organisations** works the same way: organisations are rows, all queries are indexed by `orgId`, and a new approval policy is one strategy class. At larger scale: an admin UI for onboarding, PostgreSQL row-level security as a second isolation layer, and a job queue for AI comparisons.

### 11. Assumptions and limitations

**Assumptions**
- Review is per change. A revision becomes current once all its changes are decided and at least one is approved.
- The first upload of a project is its baseline and needs no review.
- One revision per project is in review at a time.
- Designers and Marketing see their own department's alerts; reviewers see all alerts in their organisation. There is no Sales user in the seed data.
- Beta's version 1 is a seed import, because the brief defines no Beta designer.

**Limitations**
- The approved text is built by putting each rejected value back where the AI quoted it. If that place is not certain, the text keeps the new wording and ends with a "Not approved" line naming the value that still applies.
- The AI runs inside the upload request (typically 5 to 20 seconds); a job queue would be better at scale.
- Materials are matched to changes by fact name, ignoring case and small wording differences. A fact renamed completely in the brief is not matched. A material added after a change was approved is assumed to be up to date.
- Alerts and material flags are created after the approval commits; a transactional outbox would guarantee delivery.
- Files are stored in PostgreSQL; object storage would be used for large files. Scanned PDFs are rejected (no OCR).
- JWTs cannot be revoked before expiry (a deleted user is still rejected, because each request reloads the user).
- No end-to-end browser test suite; the browser flow was verified manually.
- Free Render instances sleep when idle.

**Not implemented:** external email or WhatsApp notifications, an admin UI for onboarding, password reset and user management. **Self sign-up is left out by design:** accounts are provisioned per organisation (seed or `org:onboard`), so users cannot choose their own tenant or role.

**Before an enterprise release:** SSO, refresh tokens with revocation, audit log export, row-level security, a background job queue with per-organisation quotas, monitoring and error tracking, object storage with virus scanning, and end-to-end tests in CI.

### 12. AI usage disclosure

- **Development:** built with the help of an AI coding assistant (Claude Code, Anthropic) for scaffolding, implementation, tests and documentation, under my direction and review. I can explain and modify every part of it.
- **Runtime:** document comparison uses an LLM through the OpenAI SDK, on Groq's free tier (`openai/gpt-oss-120b`), because no OpenAI key was available.

### 13. Third-party dependencies

**Server:** `express` 5, `cors`, `helmet`, `express-rate-limit`, `dotenv`, `zod` 4, `@prisma/client` and `prisma` 6, `bcryptjs`, `jsonwebtoken`, `multer` 2, `openai`, `pdf-parse` 2. Development: `typescript`, `tsx`, `vitest`, `supertest`, `@types/*`.

**Web:** `react` 19, `react-dom`, `react-router` 7, `@fontsource-variable/hanken-grotesk` (self-hosted font), `lucide-react` (icons), `tailwindcss` 4 with `@tailwindcss/vite`, `vite`, `@vitejs/plugin-react`, `typescript`.

**Services:** Neon, Render, Vercel, Groq.

All dependencies are open source and used through their public APIs; no third-party code is copied into this repository. Their own licences apply.

---

## License

Copyright 2026 ganga-300.

Licensed under the **Apache License, Version 2.0**. You may not use this project except in compliance with the License. A copy is in [`LICENSE`](LICENSE) and at https://www.apache.org/licenses/LICENSE-2.0.

Distributed on an "AS IS" basis, without warranties or conditions of any kind. Product names, organisations, projects and people in the sample data are fictional.
