import { useSyncExternalStore } from "react";

/** The Android app, attached to the latest GitHub release (see README). */
export const ANDROID_APP_URL =
  "https://github.com/Jeremie-R/Grateful-Journal/releases/latest/download/grateful.apk";

/** How this device can keep Grateful on its home screen, or null if it can't or already does. */
export type InstallKind = "android" | "ios" | null;

function detect(): InstallKind {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return null;
  if (/android/i.test(navigator.userAgent)) return "android";
  // iPads say they're Macs, but no Mac has a touchscreen.
  const ios =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios ? "ios" : null;
}

export function useInstallKind(): InstallKind {
  return useSyncExternalStore(
    () => () => {},
    detect,
    () => null,
  );
}
