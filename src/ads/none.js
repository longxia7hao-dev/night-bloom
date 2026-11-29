import { createBaseAdapter } from "./adapter.js";

/** Production default until a portal SDK is wired. All methods are no-ops. */
export function createNoneAdapter() {
  return createBaseAdapter("none", {
    async init() {},
    gameplayStart() {},
    gameplayStop() {},
    async commercialBreak() {},
    async rewardedBreak() {
      return { rewarded: false };
    },
  });
}
