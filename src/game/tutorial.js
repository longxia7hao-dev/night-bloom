export function createTutorial(tuning) {
  let time = 0, waiting = false, wait = 0, replays = 0;
  return {
    get time() { return time; }, get waiting() { return waiting; }, get replays() { return replays; },
    get caption() { return waiting ? null : time < tuning.tutorial.seg1End ? 'tutorial1' : 'tutorial2'; },
    tap() {
      if (waiting) return true;
      time = tuning.tutorial.seg2End; waiting = true; wait = 0;
      replays = tuning.tutorial.maxReplays;
      return false;
    },
    update(dt) {
      dt = Math.max(0, Math.min(dt, tuning.sim.maxDt));
      if (waiting) {
        if (replays >= tuning.tutorial.maxReplays) return;
        wait += dt;
        if (wait >= tuning.tutorial.waitSec) { replays++; time = 0; waiting = false; wait = 0; }
      } else {
        time = Math.min(tuning.tutorial.seg2End, time + dt);
        if (time >= tuning.tutorial.seg2End) { waiting = true; wait = 0; }
      }
    },
  };
}
