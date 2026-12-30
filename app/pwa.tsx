"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Modal } from "./forms";
type Prompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
const Install = createContext<null | (() => void)>(null);
export function Pwa({ children }: { children: React.ReactNode }) {
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const capture = (e: Event) => {
      e.preventDefault();
      setPrompt(e as Prompt);
    };
    const done = () => {
      setInstalled(true);
      setHelp(false);
    };
    const standalone = matchMedia("(display-mode: standalone)");
    if (
      standalone.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone
    )
      done();
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", done);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .catch(() => console.warn("Offline access unavailable"));
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  async function install() {
    if (!prompt) {
      setHelp(true);
      return;
    }
    setPrompt(null);
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === "accepted") setInstalled(true);
    } catch {
      setHelp(true);
    }
  }
  return (
    <Install.Provider value={installed ? null : install}>
      {children}
      {help && (
        <Modal close={() => setHelp(false)}>
          <h2>Install Semester</h2>
          <p>
            <b>Android</b> · Open this site in Chrome. Tap ⋮, then Add to Home
            screen and Install.
          </p>
          <p>
            <b>iPhone or iPad</b> · In Safari, tap Share, then Add to Home
            Screen. Enable Open as Web App if shown and tap Add.
          </p>
          <p>
            <b>Desktop</b> · Use the install icon in the Chrome or Edge address
            bar when available.
          </p>
          <p>
            Your device planner stays in this browser. Sign in with Google for a
            separate cloud workspace. Classroom and PDF links need internet
            access.
          </p>
        </Modal>
      )}
    </Install.Provider>
  );
}
export function InstallButton() {
  const install = useContext(Install);
  return install ? (
    <button type="button" className="link install-semester" onClick={install}>
      <Download /> Install app
    </button>
  ) : null;
}
