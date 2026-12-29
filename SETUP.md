# Operator setup

## 1. Install

Use Node 24, npm and a private PostgreSQL database. On Windows PowerShell use npm.cmd and npx.cmd if script execution is restricted.

```powershell
git clone -b develop https://github.com/vedarthjoshi15-stack/Semister-.git
Set-Location Semister-
npm.cmd ci
Copy-Item .env.example .env
npx.cmd prisma generate
```

Leave secret values empty for a browser-only demo. For authenticated use configure the ignored .env file. Never use a NEXT_PUBLIC_ prefix. Run the following separately for AUTH_SECRET, GOOGLE_TOKEN_ENCRYPTION_KEY and CRON_SECRET, saving each result in your secret manager.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

## 2. PostgreSQL

Create a Neon project, database and role. Use the Connect dialog to copy a TLS-enabled direct PostgreSQL URL into DATABASE_URL for migrations. Apply the checked-in schema to an empty database.

```sh
npx prisma migrate deploy
```

For serverless runtime use Neon's pooled connection URL for DATABASE_URL. Supply the direct URL in the migration job instead. Keep preview, production and local environments separate. See [Neon and Prisma](https://neon.com/docs/guides/prisma).

## 3. Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project for the deployment. Enable Google Classroom API in APIs & Services → Library.
2. In Google Auth Platform → Branding enter Semester, support and developer contacts, verified domains and your hosted privacy and terms URLs. The site serves /privacy and /terms. Review the policies and add your institution’s contact and retention details before public launch.
3. Choose Internal only for an eligible Workspace organisation. Otherwise select External and add authorised test accounts under Audience → Test users. In Data Access add openid, email, profile and the five read-only scopes below. Complete Google's required verification for the chosen audience and scopes before public release. An institution may require its administrator to allow the app.
4. Create a Web application client in Clients. Set the authorised origin to http://localhost:3000 for development. Register these two exact redirect URIs and their production equivalents on your HTTPS domain.

```text
http://localhost:3000/api/auth/callback/google
http://localhost:3000/api/classroom/callback
```

5. Set AUTH_URL to the origin, AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to the web client values and AUTH_SECRET to a separate random secret. Set GOOGLE_TOKEN_ENCRYPTION_KEY to 32 random bytes encoded as base64. Do not rotate it without re-encrypting existing tokens or requiring reconnection.
6. Sign in, save the profile, then select Google Classroom → Connect Google Classroom and use the same account. Consent is separate because scheduled read-only updates require offline access. Disconnect in the app and review [Google account permissions](https://myaccount.google.com/connections) to confirm revocation. External testing grants can expire.

The scope prefix is `https://www.googleapis.com/auth/`. Append each suffix below.

- [classroom.courses.readonly](https://developers.google.com/workspace/classroom/reference/rest/v1/courses/list)
- [classroom.coursework.me.readonly](https://developers.google.com/workspace/classroom/reference/rest/v1/courses.courseWork/list) covers the student's [own submissions](https://developers.google.com/workspace/classroom/reference/rest/v1/courses.courseWork.studentSubmissions/list).
- [classroom.courseworkmaterials.readonly](https://developers.google.com/workspace/classroom/reference/rest/v1/courses.courseWorkMaterials/list)
- [classroom.announcements.readonly](https://developers.google.com/workspace/classroom/reference/rest/v1/courses.announcements/list)
- [classroom.topics.readonly](https://developers.google.com/workspace/classroom/reference/rest/v1/courses.topics/list)

The app uses Classroom-provided Drive, Forms and video links, so no Drive API or broad Drive scope is required. See [Google setup](https://developers.google.com/workspace/classroom/quickstart/nodejs) and [OAuth web flow](https://developers.google.com/identity/protocols/oauth2/web-server).

## 4. Optional providers

Use a dedicated private, encrypted S3-compatible bucket with a regional setting compatible with auto, for example R2. Set STORAGE_ENDPOINT to the HTTPS service origin, STORAGE_BUCKET to the bucket name and STORAGE_ACCESS_KEY and STORAGE_SECRET_KEY to a restricted object read/write/delete credential. Block public access. Configure retention for old versions and orphan cleanup.

Set GEMINI_API_KEY from [Google AI Studio](https://aistudio.google.com/) and GEMINI_MODEL to a model available to your project with PDF and image support. Verify consent and provider data processing terms before enabling file analysis. Only the server calls the official SDK.

## 5. Verify locally

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

For development use `npm run dev` instead of starting a production build. Open http://localhost:3000. Automated tests need no cloud credentials. They use ephemeral PGlite on loopback port 55489 and mocked Google responses.

## 6. Deploy

Import the GitHub repository into Vercel as Next.js using Node 24, production branch main and the default build command. Add environment values in project settings with the canonical production AUTH_URL and matching redirect URIs. Run migrations separately with the direct URL before routing traffic. Register a random CRON_SECRET for scheduled reads. The checked-in schedule calls /api/cron daily at 03:00 UTC with a bearer token. On plans supporting frequent runs change the schedule to `*/15 * * * *` for 15-minute updates or remove the cron entry and use a trusted external scheduler. See [schedule limits](https://vercel.com/docs/cron-jobs/usage-and-pricing) and [job authentication](https://vercel.com/docs/cron-jobs/manage-cron-jobs).

After deployment use test accounts in different courses. Check consent, denial, initial and repeated sync, grade isolation, archive selection, revocation, reconnection and deletion. Verify one private file upload, preview, download and deletion. Confirm a second user receives 404. Test a selected Gemini document with and without consent, then check cron invocation history and successful timestamps. Do not use real student data for smoke tests.

## Vercel integrations

Connect a private Vercel Blob store to production for Academic Drive. The app uses BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID when the S3 settings are absent. Existing S3 settings take precedence. Switching stores does not migrate existing uploads.

For Gemini, a direct key and model take precedence. To use Gemini 3.1 Flash Lite through Vercel AI Gateway, verify account access and billing first, then set ENABLE_GEMINI_GATEWAY=true on Vercel with OIDC or provide AI_GATEWAY_API_KEY. Redeploy after changing production settings.
