/** Shared factory defaults. Games should fork this file, not scatter constants. */
export const GAME_ID = "look-away";
export const VERSION = "0.1.0";
export const DEFAULT_LANG = "en";
export const SUPPORTED_LANGS = ["en", "zh-TW"];
export const SAVE_KEY = `aaf:${GAME_ID}`;
export const DEFAULT_ADS = "none"; // "none" | "fake"  (portal SDKs later)

export const LOGICAL = {
  portrait: { w: 720, h: 1280 },
  landscape: { w: 1280, h: 720 },
};

export const DEMO_SECONDS = 12;
