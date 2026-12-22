# Architecture

Semester is a single Next.js application. Server handlers call Prisma on PostgreSQL. The client never gets database credentials, Google refresh tokens, provider API keys or object storage credentials.

## Identity and persistence

An Account links a verified Google subject to a User. Auth.js signs in with basic identity scopes. Server-side sessions expire after seven days. All academic tables reference User. The primary key combines owner and resource identifier. College, department and semester are owner-specific organisational metadata, with a single current academic profile. There is no access control based on matching labels.

The repository in lib/db.ts maps validated kinds to Prisma delegates. Resource-specific fields live in JSONB, with relational ownership, profile hierarchy, course membership, imported course links and submission-to-assignment keys. Some tables reserve room for future normalisation. Reminders, checklist entries and grades also appear in document fields, while notifications are computed on demand. Personal study progress overlays a Google assignment without touching its original status. The client loads a per-user snapshot after mutations. Large deployments should paginate the workspace and index high-volume search fields.

## Sync

1. A signed-in student initiates a separate OAuth code flow. Store the ten-minute state and PKCE verifier on the server. Consume the state once, verify scopes and match the Google subject to the signed-in account.
2. Encrypt the offline grant and acquire a per-user timed sync lease. Exchange the grant for a fresh access token on each run. Only request active student enrollments unless archive inclusion is enabled.
3. Read paginated topics, materials, assignments, announcements and own submissions. Retry transient reads with bounded exponential backoff. Use stable Google IDs with course and type prefixes. Preserve Google-hosted links.
4. Reconcile complete course snapshots inside a transaction. Skip unchanged JSON, update changed records, insert new ones and remove stale rows only after authoritative reads. Preserve failed courses and hide content on explicit permission denial. If the refresh grant is revoked, clear the token, hide imports and exclude the account from cron. Only full success advances the last successful timestamp.
5. Save a sanitised sync result. Cron attempts up to 20 least recently updated connected accounts per invocation. This is a bounded MVP worker, with no guaranteed refresh latency. Use a managed job queue and quota-aware batching at institutional scale.

## Local mode and integrations

The demo uses in-tab storage with generated identifiers and dates. Production data stays in the authenticated workspace. Private files stream through API routes with ownership checks. AI requests contain the instruction and only consented private uploads. There is no automatic file copying, background AI processing or Google submission endpoint.
