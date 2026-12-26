// Installable web app (PWA): service worker + the browser's install prompt.
import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferred: InstallPromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export type Platform = "ios" | "android" | "desktop";

export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  const iPadOS = /Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1;
  if (/iPhone|iPad|iPod/i.test(ua) || iPadOS) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

export function isRunningAsApp(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: window-controls-overlay)").matches ||
    (navigator as any).standalone === true
  );
}

/** A phone whose browser is in "Desktop site" mode lays the page out ~980px wide and shrinks it,
 *  and an app installed from that browser inherits it. Try to force the phone width; if the browser
 *  still ignores it, show a one-line fix for that phone. */
function guardDesktopMode() {
  const isPhone = (navigator.maxTouchPoints || 0) > 0 && Math.min(screen.width, screen.height) < 600;
  const tooWide = () => window.innerWidth > Math.min(screen.width, screen.height) * 1.6 && window.innerWidth >= 900;
  if (!isPhone || !tooWide()) return;

  const meta = document.querySelector('meta[name="viewport"]');
  meta?.setAttribute("content", `width=${screen.width}, initial-scale=1, maximum-scale=1`);

  setTimeout(() => {
    if (!tooWide()) return;
    try {
      if (sessionStorage.getItem("mab_dm_hide")) return;
    } catch {}
    const ios = detectPlatform() === "ios";
    const fix = ios
      ? "In Safari, tap <b>aA</b> in the address bar, then <b>Request Mobile Website</b>. Then reopen the app."
      : "Open <b>Chrome</b>, tap <b>⋮</b> and untick <b>Desktop site</b> (or Settings → Site settings → Desktop site → off). Then reopen the app.";
    const bar = document.createElement("div");
    bar.setAttribute("role", "alert");
    bar.style.cssText =
      "position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#2C4A1E;color:#fff;font:600 34px/1.4 system-ui,sans-serif;padding:28px 36px;display:flex;gap:24px;align-items:center;box-shadow:0 -10px 30px rgba(0,0,0,.25)";
    bar.innerHTML = `<div style="flex:1">This screen is showing the desktop version, so everything looks tiny.<br><span style="font-weight:400">${fix}</span></div><button type="button" aria-label="Dismiss" style="flex:none;background:#fff;color:#2C4A1E;border:0;border-radius:999px;font:700 32px system-ui;padding:16px 30px">OK</button>`;
    bar.querySelector("button")!.addEventListener("click", () => {
      bar.remove();
      try {
        sessionStorage.setItem("mab_dm_hide", "1");
      } catch {}
    });
    document.body.appendChild(bar);
  }, 400);
}

/** Call once at startup. */
export function initPwa() {
  if (typeof window === "undefined") return;

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", guardDesktopMode, { once: true });
  else guardDesktopMode();

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own "Install the app" button
    deferred = e as InstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installedNow = true;
    emit();
  });

  const isWeb = location.protocol === "https:" || location.hostname === "localhost";
  if ("serviceWorker" in navigator && isWeb && import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => console.warn("Service worker not registered:", err));
    });
  }
}

export function usePwaInstall() {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);

  const install = async (): Promise<"accepted" | "dismissed" | "unavailable"> => {
    if (!deferred) return "unavailable";
    const ev = deferred;
    await ev.prompt();
    const { outcome } = await ev.userChoice;
    deferred = null;
    if (outcome === "accepted") installedNow = true;
    emit();
    return outcome;
  };

  return {
    platform: detectPlatform(),
    canPrompt: !!deferred,
    installed: installedNow || isRunningAsApp(),
    install,
  };
}
