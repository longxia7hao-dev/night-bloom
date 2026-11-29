import { createBaseAdapter } from "./adapter.js";
import { t } from "../i18n.js";

const FAKE_MS = 1600;

/**
 * Local-only mid-roll stand-in. Enable with ?ads=fake
 * so we can test mute / pause / resume without a portal account.
 */
export function createFakeAdapter(hooks) {
  const overlay = hooks.overlay;
  const titleEl = hooks.titleEl;
  const bodyEl = hooks.bodyEl;
  const barEl = hooks.barEl;
  const setMuted = hooks.setMuted;

  let activeLabel = null;
  function syncText() {
    if (!activeLabel) return;
    titleEl.textContent = t("adKicker");
    bodyEl.textContent = t(activeLabel);
  }

  function playBreak(labelKey) {
    return new Promise((resolve) => {
      if (!overlay) {
        resolve();
        return;
      }
      const previousMute = hooks.isMuted();
      setMuted(true);
      activeLabel = labelKey;
      syncText();
      overlay.hidden = false;
      barEl.style.width = "0%";
      const started = performance.now();

      function tick(now) {
        const p = Math.min(1, (now - started) / FAKE_MS);
        barEl.style.width = `${p * 100}%`;
        if (p < 1) {
          requestAnimationFrame(tick);
        } else {
          overlay.hidden = true;
          activeLabel = null;
          setMuted(previousMute);
          resolve();
        }
      }
      requestAnimationFrame(tick);
    });
  }

  return createBaseAdapter("fake", {
    syncText,
    async init() {},
    gameplayStart() {},
    gameplayStop() {},
    async commercialBreak() {
      await playBreak("adBody");
    },
    async rewardedBreak() {
      await playBreak("adBody");
      return { rewarded: true };
    },
  });
}
