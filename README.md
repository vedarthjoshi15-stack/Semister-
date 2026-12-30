# Semester · By Vyoma

A private academic workspace for students. Sign in with Google, set up your college, semester, division and practical batch, then add subjects and deadlines. Connecting Classroom is optional.

## Run the demo

Use Node 24 and npm. From a fresh checkout run

```sh
npm ci
npx prisma generate
npm run dev
```

Visit [localhost:3000](http://localhost:3000) and select **Explore demo**. This loads fictional example records for the requested NMIET profile in tab storage. Leaving the demo clears them. Never enter real student data in the demo.

Try adding an assignment with a checklist, marking it complete, adding a note in Academic Drive, finding it with Ctrl/Cmd + K and starring it. Try switching between dark and light mode and checking the calendar.

## Device planner

On [Semester](https://semester-vyoma.vercel.app), **Start planning** opens a blank planner. Records persist in the current browser profile. Anyone using that profile can access them. Choose **Back to home** to leave the planner and **Open my planner** to return. In Settings, export your records before clearing your planner. Signing in with Google opens a separate cloud workspace and does not transfer device records.

## Connected workspaces

Follow [Setup](SETUP.md) to configure PostgreSQL, Google OAuth, Classroom and optional integrations. Credentials belong to the operator. Students never supply developer keys. Connected mode uses real Google APIs. The fixture workspace never starts a sync.

The dashboard uses the selected time zone, timetable, deadlines, syllabus progress, Classroom announcements and imported resources. Enter personal deadlines in the device time zone. Weekly sessions use profile wall time. Notifications are in-app only. Local completion does not submit coursework.

## Repository

- `app/` contains the Next.js App Router UI, forms, illustration and route handlers.
- `components/ui/` contains the local shadcn-style Radix button.
- `lib/` contains validation, authentication, Prisma access, sync, Google, storage and demo data.
- `prisma/` contains the schema and initial PostgreSQL migration.
- `tests/` runs unit tests and an isolated PostgreSQL integration suite.
- `.github/workflows/ci.yml` and `vercel.json` configure checks and scheduling.

See [Architecture](ARCHITECTURE.md), [API](API.md), [Security](SECURITY.md) and [Contributing](CONTRIBUTING.md).

## MVP boundaries

One active academic profile per account. Subjects and unit labels group personal content. Renaming a label does not move existing files. Folder categories are virtual. Recent items last for the current page. Search runs over the current user's loaded snapshot. File preview and download cover private PDF, PNG and JPEG uploads. Drive links open with Google's own permissions. Faculty search uses entered metadata. There is no roster lookup.

No external calendar write-back, push notifications, offline replication, Redis, analytics suite, vector index or persistent AI history. Gemini can use selected personal uploads. It cannot read a protected Google link. Before an institutional rollout, validate live services and policies, harden file processing and rate limiting, and load-test sync against expected enrollment.

## Install Semester

Open https://semester-vyoma.vercel.app in a regular browser and select Install app on the homepage or in Settings. For iOS, use Safari’s Share menu and Add to Home Screen. After the first successful online visit, the public app shell, document index and device planner can open offline. Google sign-in, Classroom, cloud files and external PDFs require a connection. The service worker excludes API routes. Bump the cache version in public/sw.js when releasing new shell assets.

## NMIET library

Visit https://semester-vyoma.vercel.app/nmiet or open NMIET documents in Academic Drive. The department selector changes the shareable URL fragment. Export links saves a text file of matching official PDF addresses. Use the PDF viewer to save the actual files. This is a curated index of public documents at https://www.nmiet.edu.in/academics/download/ and has no access to internal institute systems. Review lib/nmiet.json against that page when syllabi change and update tests/nmiet.test.ts when adding documents.

## Timetable imports

Open Timetable or Calendar and choose Upload timetable. Review the extracted sessions and remove other divisions before saving. Weekly sessions repeat in the Semester calendar until edited or removed. No Google Calendar write permission is requested. The direct importer reads text, CSV, TSV, PDF and common photos locally. The separate Academic Drive upload stores a private copy before analysis when its category is Timetable. The first scan needs internet for the local English reader. Complex merged tables, low resolution photos and handwritten notes can need corrections.

Use 24-hour time and these columns for reliable imports.

```csv
Day,Start,End,Subject,Room
Monday,09:00,10:00,Networks,301
Tuesday,14:00,16:00,Networks Lab,L2
```

## Semester student help for ChatGPT

Connect https://semester-vyoma.vercel.app/mcp as a public Streamable HTTP MCP server with no authentication in a ChatGPT workspace that supports custom MCP servers. The AI Assistant section has setup steps and local help. The three read-only tools are semester_help, find_nmiet_documents and check_timetable. They use public information and the text you explicitly supply. Never submit credentials, private records or grades. There is no access to the student database or Google session through these tools.

Run `node scripts/check-mcp.mjs https://semester-vyoma.vercel.app/mcp` to exercise the tools. The build scripts generate the local PDF and OCR worker assets from the locked npm dependencies.