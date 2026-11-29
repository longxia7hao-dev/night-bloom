/**
 * Portal-agnostic ads adapter.
 *
 * Games must only call this interface. Poki / CrazyGames / GameDistribution
 * SDKs get their own file later and are selected in createAdsAdapter().
 *
 * Contract (aligned with typical portal SDKs):
 *   init()              — once at boot
 *   gameplayStart()     — on the player's first input into gameplay
 *   gameplayStop()      — pause, menu, level end, or any interruption
 *   commercialBreak()   — mid-roll, awaited; game audio should already be stopped
 *   rewardedBreak()     — optional reward; resolves { rewarded: boolean }
 *
 * Do not start/stop gameplay twice in a row. Do not fire SDK events during a break.
 */

export const AdsEvents = {
  INIT: "init",
  GAMEPLAY_START: "gameplayStart",
  GAMEPLAY_STOP: "gameplayStop",
  COMMERCIAL: "commercialBreak",
  REWARDED: "rewardedBreak",
};

/**
 * @typedef {object} AdsAdapter
 * @property {string} name
 * @property {() => Promise<void>} init
 * @property {() => void} gameplayStart
 * @property {() => void} gameplayStop
 * @property {() => Promise<void>} commercialBreak
 * @property {() => Promise<{ rewarded: boolean }>} rewardedBreak
 */

export function createBaseAdapter(name, impl) {
  let inGameplay = false;
  let inBreak = false;

  function guardCall(method) {
    if (inBreak) {
      console.warn(`[ads:${name}] ignored ${method} during a break`);
      return false;
    }
    return true;
  }

  return {
    name,
    syncText() { impl.syncText?.(); },
    get inGameplay() {
      return inGameplay;
    },
    async init() {
      if (impl.init) await impl.init();
    },
    gameplayStart() {
      if (!guardCall("gameplayStart")) return;
      if (inGameplay) {
        console.warn(`[ads:${name}] gameplayStart called twice`);
        return;
      }
      inGameplay = true;
      impl.gameplayStart?.();
    },
    gameplayStop() {
      if (!guardCall("gameplayStop")) return;
      if (!inGameplay) return;
      inGameplay = false;
      impl.gameplayStop?.();
    },
    async commercialBreak() {
      if (inBreak) return;
      if (inGameplay) {
        console.warn(`[ads:${name}] commercialBreak during gameplay; call gameplayStop first`);
      }
      inBreak = true;
      try {
        if (impl.commercialBreak) await impl.commercialBreak();
      } finally {
        inBreak = false;
      }
    },
    async rewardedBreak() {
      if (inBreak) return { rewarded: false };
      inBreak = true;
      try {
        if (!impl.rewardedBreak) return { rewarded: false };
        const result = await impl.rewardedBreak();
        return { rewarded: Boolean(result && result.rewarded) };
      } finally {
        inBreak = false;
      }
    },
  };
}

export async function createAdsAdapter(kind, hooks) {
  if (kind === "fake") {
    const { createFakeAdapter } = await import("./fake.js");
    return createFakeAdapter(hooks);
  }
  const { createNoneAdapter } = await import("./none.js");
  return createNoneAdapter();
}

export function resolveAdsKind(fallback) {
  const params = new URLSearchParams(location.search);
  const q = params.get("ads");
  if (q === "fake" || q === "none") return q;
  return fallback || "none";
}
