# Security policy

Project Change Desk handles confidential project briefs for several organisations on one deployment. Keeping each organisation's data separate, and making sure only a reviewer can approve a change, are the product's core promises.

## Supported versions

| Version | Supported |
|---|---|
| `main` branch and the live deployment | Yes |
| Older commits | No |

## Reporting a vulnerability

Please **do not open a public issue** for a security problem.

Report it privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Include:

- what is affected (endpoint, page or file),
- the steps to reproduce it,
- what an attacker could do with it.

You will get an acknowledgement within 3 working days. Please give a reasonable time for a fix before disclosing anything publicly.

Please test only against your own local copy or with the demo accounts you were given. Do not attempt denial of service, automated scanning at volume, or access to another organisation's data beyond what is needed to show the issue.

## Security model

| Area | How it is protected |
|---|---|
| Tenant isolation | The organisation comes from the authenticated user, never from the request. Every repository method requires `orgId`. Records from another organisation return 404, so IDs cannot be probed. Covered by automated tests. |
| Authorisation | Every route declares a permission, checked by `requirePermission` against a central role map. The interface hides actions only for convenience. |
| Approval integrity | Decisions use a conditional update inside a transaction, so a change cannot be decided twice. A version becomes current only inside the transaction that records its last decision. No endpoint sets the current version directly. |
| Authentication | bcrypt password hashes. Login is rate-limited and compares unknown emails against a dummy hash, so response time does not reveal which accounts exist. JWTs (HS256) expire after 8 hours, and the user is reloaded from the database on every request. |
| Input and uploads | zod validation on bodies, parameters and queries. Uploads are limited to 2 MB, checked by extension and content, have sanitised file names and a capped text length. |
| Secrets | Only in environment variables, validated at startup. The AI key and database credentials never reach the browser. `.env` files are git-ignored. |
| HTTP | `helmet` security headers (CSP, HSTS, `nosniff`, frame protection), CORS limited to the deployed frontend, no stack traces in responses. |
| AI | Documents are passed to the model as data. Its output is parsed against a schema, never executed, and every quote is checked against the stored files. A human approves every change. |

## Credentials

- No real password, API key, token or connection string is stored in this repository. `.env.example` files contain placeholders only. `seed.ts` has a fallback password for local development, which the seed refuses to use when `NODE_ENV=production`.
- Demo account passwords are set at seed time with `SEED_DEMO_PASSWORD`, stored only as bcrypt hashes, shared privately with reviewers and rotated afterwards.
- Production uses its own `JWT_SECRET`, separate from any development value.

## Known limitations

- JWTs cannot be revoked before they expire.
- There is no multi-factor authentication or SSO yet.
- Uploaded files are not virus-scanned. Only plain text and text-based PDFs are accepted, and they are never executed.
