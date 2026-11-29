import { LOGICAL } from "./config.js";

/**
 * Letterbox the stage into the viewport. Switches 720x1280 / 1280x720
 * with orientation so the same game can be played portrait or landscape.
 */
export function createScaler(viewport, stage, canvas, onChange) {
  const state = {
    orientation: "portrait",
    w: LOGICAL.portrait.w,
    h: LOGICAL.portrait.h,
    scale: 1,
    dpr: 1,
  };

  function apply() {
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const orientation = vw >= vh ? "landscape" : "portrait";
    const { w, h } = LOGICAL[orientation];
    const scale = Math.min(vw / w, vh / h);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    stage.style.setProperty("--inverse-stage-scale", 1 / scale);
    stage.style.width = `${w}px`;
    stage.style.height = `${h}px`;
    stage.style.marginLeft = `${-w / 2}px`;
    stage.style.marginTop = `${-h / 2}px`;
    stage.style.transform = `scale(${scale})`;

    const pxW = Math.round(w * dpr);
    const pxH = Math.round(h * dpr);
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const changed =
      state.orientation !== orientation || state.w !== w || state.h !== h;
    Object.assign(state, { orientation, w, h, scale, dpr });
    if (changed && onChange) onChange({ ...state });
  }

  const ro = new ResizeObserver(() => apply());
  ro.observe(viewport);
  window.addEventListener("orientationchange", apply);
  apply();

  return {
    getState: () => ({ ...state }),
    apply,
    destroy() {
      ro.disconnect();
      window.removeEventListener("orientationchange", apply);
    },
  };
}

/** Convert a pointer event into stage/logical coordinates. */
export function eventToStage(event, stage, logical) {
  const rect = stage.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * logical.w;
  const y = ((event.clientY - rect.top) / rect.height) * logical.h;
  return { x, y };
}
