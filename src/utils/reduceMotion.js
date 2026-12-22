import { AccessibilityInfo } from "react-native";

// Cached app-wide reduce-motion flag so dense lists (19–24 RoleCards,
// multiple SealButtons) never flood the native AccessibilityInfo bridge.
let cachedReduceMotion = null;
let inflightPromise = null;

export function getCachedReduceMotion() {
  return Boolean(cachedReduceMotion);
}

export function isReduceMotionLoaded() {
  return cachedReduceMotion !== null;
}

export function loadReduceMotionPreference() {
  if (cachedReduceMotion !== null) {
    return Promise.resolve(cachedReduceMotion);
  }
  if (!inflightPromise) {
    if (
      AccessibilityInfo &&
      typeof AccessibilityInfo.isReduceMotionEnabled === "function"
    ) {
      inflightPromise = AccessibilityInfo.isReduceMotionEnabled()
        .then((enabled) => {
          cachedReduceMotion = Boolean(enabled);
          return cachedReduceMotion;
        })
        .catch(() => {
          cachedReduceMotion = false;
          return false;
        });
    } else {
      cachedReduceMotion = false;
      inflightPromise = Promise.resolve(false);
    }
  }
  return inflightPromise;
}
