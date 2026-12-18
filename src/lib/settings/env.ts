// Environment checks for the install hint.

export const APP_VERSION = "0.1.0";

export function isIOS(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function isStandalone(): boolean {
  return (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia("(display-mode: standalone)").matches;
}

/** True on iPhone or iPad when the app runs in a browser tab. */
export function needsHomeScreenHint(): boolean {
  return isIOS() && !isStandalone();
}

/** The github.io address is the test version. It shares its origin with other sites, so it holds test data only. */
export const TEST_HOST = location.hostname.endsWith(".github.io") || location.hostname === "localhost";
