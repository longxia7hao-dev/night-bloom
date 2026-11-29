// One instance belongs to one Play round.
export function createAdsHooks(adapter, record = () => {}) {
  let playing = false;
  let breakPromise = null;
  return {
    gameplayStart() {
      if (playing || breakPromise) return;
      playing = true;
      record('gameplayStart');
      adapter.gameplayStart();
    },
    gameplayStop() {
      if (!playing) return;
      playing = false;
      record('gameplayStop');
      adapter.gameplayStop();
    },
    commercialBreak() {
      if (!breakPromise) {
        this.gameplayStop();
        record('commercialBreak');
        breakPromise = Promise.resolve().then(() => adapter.commercialBreak());
      }
      return breakPromise;
    },
  };
}
