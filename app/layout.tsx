import "./globals.css";
export const metadata = {
  title: "Semester · By Vyoma",
  description:
    "Plan classes, track assignments and organise study notes in one student workspace.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
