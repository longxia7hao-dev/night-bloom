import { eventToStage } from "./scale.js";

export function createInput(stage, getLogical) {
  const pointers = new Map();
  const taps = [];

  function onDown(event) {
    if (event.button != null && event.button !== 0) return;
    const ui = event.target.closest("button, a, input, select, textarea, .chip, .btn");
    if (ui) return;
    const logical = getLogical();
    const pos = eventToStage(event, stage, logical);
    pointers.set(event.pointerId, pos);
    taps.push({ ...pos, id: event.pointerId, t: performance.now() });
    if (stage.setPointerCapture) {
      try {
        stage.setPointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    }
  }

  function onMove(event) {
    if (!pointers.has(event.pointerId)) return;
    const pos = eventToStage(event, stage, getLogical());
    pointers.set(event.pointerId, pos);
  }

  function onUp(event) {
    pointers.delete(event.pointerId);
  }

  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  stage.addEventListener("contextmenu", (e) => e.preventDefault());

  return {
    consumeTaps() {
      const out = taps.slice();
      taps.length = 0;
      return out;
    },
    destroy() {
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
    },
  };
}
