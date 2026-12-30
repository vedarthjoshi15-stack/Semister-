import Link from "next/link";
export const metadata = { title: "Privacy policy · Semester" };
export default function Privacy() {
  return (
    <main className="policies">
      <Link href="/">← Semester by Vyoma</Link>
      <h1>Privacy policy</h1>
      <p>
        Semester helps students organise their academic work. The storage
        location depends on the workspace you choose.
      </p>
      <h2>On this device</h2>
      <p>
        The local planner saves information in this browser profile. Anyone with
        access to that profile can view it. Export your records from Settings
        before clearing your browser or using Clear device planner. Demo records
        are separate and last until you leave the demo or close the tab.
      </p>
      <h2>Google accounts and Classroom</h2>
      <p>
        When available, Google sign-in identifies your private workspace. You
        choose whether to connect Classroom separately. Semester requests
        read-only access to enrolled courses, announcements, topics, materials,
        assignments, and your own submissions and grades. It never submits your
        work. It uses an encrypted offline grant to refresh your account in the
        background.
      </p>
      <p>
        Hosting and database providers Vercel and Neon process account data to
        provide the service. We do not sell Google user data or use it to target
        advertising. Google links keep their original access controls.
      </p>
      <h2>Files and AI</h2>
      <p>
        Where enabled, uploads are stored privately. Study questions go to
        Google Gemini, directly or through Vercel AI Gateway, when you submit
        them. Documents are shared only when you select private uploads and
        explicitly agree to send them. Classroom resources are not automatically
        sent to Gemini.
      </p>
      <h2>Timetables and ChatGPT</h2>
      <p>
        The direct timetable importer reads a photo or PDF in your browser. When
        you confirm an import, classes are saved in your chosen workspace.
        Academic Drive uploads are stored separately.
      </p>
      <p>
        The optional ChatGPT connection provides public help and document links.
        If you ask ChatGPT to check a timetable, the server receives the text
        sent with that request. It does not save that text in your student
        workspace. Keep private account details and student records out of
        requests.
      </p>
      <h2>Your choices</h2>
      <p>
        Use Settings to export records or delete a connected account. Save any
        uploaded originals separately. Disconnect Classroom to remove imports
        and stop syncing. You can also{" "}
        <a href="https://myaccount.google.com/connections">
          revoke access with Google
        </a>
        . For account questions, use the support contact shown on the Google
        consent screen.
      </p>
    </main>
  );
}
