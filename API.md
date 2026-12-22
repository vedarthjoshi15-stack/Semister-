# HTTP API

Use a same-origin browser session. Every workspace handler verifies the signed session and live session row. Send the deployment Origin on changes. Auth.js handles sign-in, sign-out and CSRF under /api/auth. The Classroom callback additionally checks one-time OAuth state. Cron uses a separate bearer secret.

| Method and route | Request and response |
| --- | --- |
| GET /api/workspace | Own rows, connection status, last sync and feature availability |
| PUT /api/workspace | JSON personal Item, validated by lib/model.ts. Provide UUID id, kind and title. Use id profile for academicProfile. Returns saved item |
| DELETE /api/workspace | JSON kind and id. Deletes own personal record. Use kind disconnect or account and empty id for destructive account actions |
| POST /api/classroom/connect | Returns the consent URL in url |
| GET /api/classroom/callback | Google code and state. Redirects to the application after exchange and sync |
| POST /api/classroom/sync?archived=true | Optional archive preference. Returns status. Inspect status even on HTTP 200 for partial failures |
| GET /api/cron | Authorization header with Bearer followed by CRON_SECRET. Returns attempted count |
| POST /api/files | Multipart file, optional subject, topic, category, faculty. Up to 4,000,000 bytes. Returns metadata |
| GET /api/files?id=… | Personal file preview. Add &download for download |
| POST /api/ai | JSON prompt, files array of zero to two personal file IDs, consent boolean. Returns answer |

Example PUT body

```json
{
  "kind": "assignment",
  "id": "2d8328c1-b8a1-4856-afba-36ba54eea44a",
  "title": "Review recursion",
  "subject": "Algorithms",
  "priority": "Medium",
  "checklist": [{"title": "Trace an example", "done": false}]
}
```

Errors generally include an error string. Expect 400 for bad input, 401 for expired or missing sessions, 403 for origin or permission errors, 404 for inaccessible private files, 409 for concurrent sync, 429 for local throttling and 503 for provider or database errors. Never log response bodies containing personal records.
