import Link from "next/link";
export const metadata = { title: "Terms of service · Semester" };
export default function Terms() {
  return (
    <main className="policies">
      <Link href="/">← Semester by Vyoma</Link>
      <h1>Terms of service</h1>
      <p>
        Use Semester for your own studies and only with accounts, materials and
        files you have permission to use. Follow your institution’s academic
        integrity rules.
      </p>
      <h2>Assignments and grades</h2>
      <p>
        Your planner is a study aid. Confirm deadlines, grades and submissions
        directly with your instructor or in Classroom. Local checkmarks do not
        submit assignments. Review AI responses for mistakes.
      </p>
      <h2>Keeping your work</h2>
      <p>
        Device records stay in this browser profile. Clearing the browser can
        erase them. Export important notes and keep copies of your documents.
        Connected features depend on provider availability and your
        institution’s permissions.
      </p>
      <Link href="/privacy">Privacy policy</Link>
    </main>
  );
}
