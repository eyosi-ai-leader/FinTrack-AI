import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const InstallContext = createContext({ canInstall: false, install: async () => {} });

export function InstallProvider({ children }) {
  const [promptEvent, setPromptEvent] = useState(null);

  useEffect(() => {
    function onBeforeInstall(e) {
      e.preventDefault(); // keep the event so our own button can use it
      setPromptEvent(e);
    }
    function onInstalled() {
      setPromptEvent(null);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    // The background worker is only used in the real (production) build
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!promptEvent) return;
    promptEvent.prompt();
    await promptEvent.userChoice;
    setPromptEvent(null);
  }, [promptEvent]);

  const value = useMemo(
    () => ({ canInstall: Boolean(promptEvent), install }),
    [promptEvent, install]
  );

  return <InstallContext.Provider value={value}>{children}</InstallContext.Provider>;
}

export function useInstall() {
  return useContext(InstallContext);
}

// Shows nothing unless the phone/browser can install the app right now
export function InstallButton({ className = "", onDone }) {
  const { canInstall, install } = useInstall();
  if (!canInstall) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        await install();
        onDone?.();
      }}
      className={`btn btn-success fw-semibold d-flex w-100 align-items-center justify-content-center gap-2 ${className}`}
    >
      <span aria-hidden="true">⬇</span> Install app
    </button>
  );
}