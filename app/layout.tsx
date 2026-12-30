import { Pwa } from "./pwa";
export const viewport = {
  themeColor: "#4333b7",
  width: "device-width",
  initialScale: 1,
};
import "./globals.css";
import "./motion.css";
export const metadata = {
  manifest: "/manifest.webmanifest",
  icons: { apple: "/semester-180.png" },
  appleWebApp: { capable: true, title: "Semester" },
  title: "Semester · By Vyoma",
  description:
    "Plan classes, track assignments and organise study notes in one student workspace.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Pwa>{children}</Pwa>
      </body>
    </html>
  );
}
