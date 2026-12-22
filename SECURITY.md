# Security and privacy

Report issues privately through GitHub private vulnerability reporting when enabled or directly to the maintainer. Never include grades, tokens, personal files, session cookies or database URLs in public issues or diagnostics.

- Google subject identifies the owner. The encrypted Auth.js HTTP-only cookie carries a session reference checked against PostgreSQL on each protected request. HTTPS is mandatory in production. Sign-out removes the session. Google sign-in uses state and PKCE. Classroom checks state, PKCE, expiry, single use, scopes and matching Google subject.
- Workspace changes require a matching Origin. Cron uses a separate bearer secret. Per-user limits are process-local. Set gateway-level rate and body limits for multi-instance deployments.
- Imported grades and submissions are owner-scoped. Disconnect attempts Google revocation and removes local credentials and imports. If Google is unreachable, revoke the grant in Google Account settings. Failed sync retains the last snapshot. Access changes can lag until a successful refresh. Keep backups, logs and storage private.
- Refresh credentials are encrypted with AES-256-GCM using a per-record nonce and user ID as associated data. Keep the encryption key separate from the database. Disable URL query logging for OAuth callbacks and redact provider errors.
- File keys are owner-prefixed content digests. Only JPEG, PNG and PDF signatures up to 4 MB are accepted. Signature validation does not detect malware. Add scanning, network limits and an isolated preview origin before opening uploads to untrusted populations.
- AI accepts up to two explicitly selected personal files. The model has no tools and receives an instruction to ignore embedded commands. Model output is plain text. Treat answers and citations as unverified. Prompt injection remains possible.
- Export includes records and file metadata. Download originals before deleting an account. Account deletion removes current private objects then cascades database records. Configure separate retention for provider logs, object versions and backups. Revoke exposed secrets immediately and investigate access.
