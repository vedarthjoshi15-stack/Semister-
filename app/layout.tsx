import "./globals.css";
export const metadata = {
  title: "Semester · By Vyoma",
  description: "Your academic workspace",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
