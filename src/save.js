import { SAVE_KEY } from "./config.js";

const defaults = () => ({
  // First visit follows the device language; the language chip still overrides it.
  lang: typeof navigator !== "undefined" && /^zh/i.test(navigator.language || "") ? "zh-TW" : "en",
  muted: false,
  best: 0,
  tutorialSeen: false,
  steadyHintSeen: false,
  // Approved addition to the SPEC §8 save keys for night progression.
  night: 1,
});

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    const save = Object.fromEntries(Object.keys(defaults()).map(key => [key, parsed[key] ?? defaults()[key]]));
    save.steadyHintSeen = save.steadyHintSeen === true;
    save.night = typeof save.night === "number" && Number.isFinite(save.night)
      ? Math.max(1, Math.min(7, Math.trunc(save.night)))
      : 1;
    return save;
  } catch {
    // Incognito / blocked storage must stay playable (Poki requirement).
    return defaults();
  }
}

export function writeSave(partial) {
  const next = { ...loadSave(), ...Object.fromEntries(Object.entries(partial).filter(([key]) => key in defaults())) };
  next.steadyHintSeen = next.steadyHintSeen === true;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota / access errors; gameplay continues without persistence.
  }
  return next;
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}
