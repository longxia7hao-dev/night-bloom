import { tuning } from "./game/tuning.js";
import { loadArt, artLoadStatus } from "./art.js";
import { DEFAULT_ADS, GAME_ID, VERSION } from "./config.js";
import { applyLang, getLang, onLangChange, setLang, t, toggleLang } from "./i18n.js";
import { loadSave, writeSave } from "./save.js";
import { createScaler } from "./scale.js";
import { createInput } from "./input.js";
import { startLoop } from "./loop.js";
import { SceneManager } from "./scene.js";
import { createAudio } from "./audio.js";
import { createAdsAdapter, resolveAdsKind } from "./ads/adapter.js";
import { createTitleScene } from "./scenes/title.js";
import { createPlayScene } from "./scenes/play.js";
import { createTutorialScene } from "./scenes/tutorial.js";
import { createResultScene } from "./scenes/result.js";

const viewport = document.getElementById("viewport");
const stage = document.getElementById("stage");
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const testMode = new URLSearchParams(location.search).get("test") === "1";
if (testMode) {
  window.__canvasText = [];
  window.__canvasDraws = [];
  for (const method of ["fillText", "strokeText"]) {
    const original = CanvasRenderingContext2D.prototype[method];
    CanvasRenderingContext2D.prototype[method] = function (text, ...args) {
      window.__canvasText.push(String(text));
      if (method === "fillText") window.__canvasDraws.push({ text: String(text), font: this.font, maxWidth: args[2] ?? null });
      return original.call(this, text, ...args);
    };
  }
}

const hud = {
  lang: document.getElementById("btn-lang"),
  mute: document.getElementById("btn-mute"),
  pause: document.getElementById("btn-pause"),
  pauseOverlay: document.getElementById("pause-overlay"),
  resume: document.getElementById("btn-resume"),
  pauseLang: document.getElementById("pause-lang"),
  pauseMute: document.getElementById("pause-mute"),
  pauseTitle: document.getElementById("pause-title"),
  center: document.getElementById("hud-center"),
  bottom: document.getElementById("hud-bottom"),
};

const sfxEvents = [];
const audio = createAudio({ onPlay: testMode ? name => sfxEvents.push(name) : undefined });
let save = loadSave();
audio.setMuted(save.muted);
applyLang(save.lang);

const scenes = new SceneManager();
const adCalls = [];
const app = {
  audio,
  get save() {
    return save;
  },
  set save(value) {
    save = value;
  },
  hud,
  scenes,
  ads: null,
  recordAdCall: testMode ? (call) => adCalls.push(call) : undefined,
  input: null,
  size() {
    return scaler.getState();
  },
  makeTitle: () => createTitleScene(app),
  makeTutorial: () => createTutorialScene(app),
  makePlay: () => createPlayScene(app),
  makeResult: (result) => createResultScene(app, result),
};

const scaler = createScaler(viewport, stage, canvas, (size) => {
  scenes.onResize(size);
});
app.input = createInput(stage, () => scaler.getState());

const adsKind = resolveAdsKind(DEFAULT_ADS);
app.ads = await createAdsAdapter(adsKind, {
  overlay: document.getElementById("ad-overlay"),
  titleEl: document.getElementById("ad-title"),
  bodyEl: document.getElementById("ad-body"),
  barEl: document.querySelector("#ad-bar > span"),
  isMuted: () => audio.isMuted(),
  setMuted: (value) => {
    audio.setMuted(value);
    syncChrome();
  },
});
await app.ads.init();
await loadArt();

function syncChrome() {
  hud.lang.textContent = t("langChip");
  hud.lang.title = t("langName");
  hud.lang.setAttribute("aria-label", t("langName"));
  hud.pause.setAttribute("aria-label", t("pause"));
  hud.pause.title = t("pause");
  hud.pauseTitle.textContent = t("pause");
  hud.resume.textContent = t("resume");
  hud.pauseLang.textContent = t("langChip");
  hud.pauseLang.setAttribute("aria-label", t("langName"));
  canvas.setAttribute("aria-label", t("gameCanvas"));
  hud.mute.textContent = audio.isMuted() ? t("muteOn") : t("muteOff");
  hud.mute.setAttribute("aria-label", hud.mute.textContent);
  hud.pauseMute.textContent = hud.mute.textContent;
  hud.pauseMute.setAttribute("aria-label", hud.mute.textContent);
  app.ads?.syncText?.();
  const scene = scenes.current;
  if (scene && scene.syncText) scene.syncText();
}

hud.lang.addEventListener("click", () => {
  const lang = toggleLang();
  save = writeSave({ lang });
  syncChrome();
});

hud.mute.addEventListener("click", () => {
  audio.toggleMuted();
  audio.resume();
  save = writeSave({ muted: audio.isMuted() });
  syncChrome();
});

hud.pauseLang.addEventListener("click", () => hud.lang.click());
hud.pauseMute.addEventListener("click", () => hud.mute.click());
onLangChange(() => syncChrome());
syncChrome();

document.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  // During Play, language and sound shortcuts work only in the pause menu.
  if (scenes.current?.name === "play" && hud.pauseOverlay.hidden) return;
  if (event.key === "l" || event.key === "L") hud.lang.click();
  if (event.key === "m" || event.key === "M") hud.mute.click();
});

scenes.change(app.makeTitle());

let timeScale = 1;
startLoop((dt, now) => {
  let remaining = dt * timeScale;
  while (remaining > 0) {
    const step = Math.min(remaining, tuning.sim.maxDt);
    scenes.update(step, now);
    remaining -= step;
  }
  ctx.setTransform(scaler.getState().dpr, 0, 0, scaler.getState().dpr, 0, 0);
  ctx.clearRect(0, 0, scaler.getState().w, scaler.getState().h);
  if (testMode) { window.__canvasText = []; window.__canvasDraws = []; }
  scenes.draw(ctx, scaler.getState());
});

window.__AAF__ = {
  ready: true,
  id: GAME_ID,
  version: VERSION,
  ads: adsKind,
  getLang,
  setLang(lang) {
    const next = setLang(lang);
    save = writeSave({ lang: next });
    syncChrome();
    return next;
  },
};

if (testMode) {
  window.__oneLamp = {
    get art() { return artLoadStatus(); },
    get sfxEvents() { return [...sfxEvents]; },
    get adCalls() { return [...adCalls]; },
    get muted() { return audio.isMuted(); },
    get scene() { return scenes.current?.name; },
    get state() { return scenes.current?.testState?.() ?? null; },
    get steadyHint() { return { cardVisible: !document.getElementById('steady-hint').hidden, toastVisible: !document.getElementById('steady-toast').hidden, seen: save.steadyHintSeen }; },
    get plant() { return scenes.current?.testPlant?.(); },
    get lampSpeed() { return scenes.current?.testSpeed?.(); },
    get lastTapReason() { return scenes.current?.testLastTapReason?.(); },
    setLampSpeedOverride(value) { scenes.current?.testSetSpeedOverride?.(value); },
    get lamp() { return scenes.current?.testLamp?.(); },
    get pests() { return scenes.current?.testPests?.(); },
    tuningSnapshot() { return { spawn: { ...tuning.spawn }, moth: { ...tuning.moth } }; },
    setNight(n) { save = writeSave({ night: n }); },
    setTimeScale(n) { timeScale = Math.max(0, Math.min(100, n)); },
    forceOutcome(outcome) { scenes.current?.forceOutcome?.(outcome); },
    setGrowth(value) { scenes.current?.testSetGrowth?.(value); },
    addPest(where, type) { scenes.current?.testAddPest?.(where, type); },
    disablePests() { scenes.current?.testDisablePests?.(); },
    setGlowDisabled(value) { scenes.current?.testSetGlowDisabled?.(value); },
    injectPest(x, y, type) { scenes.current?.testInjectPest?.(x, y, type); },
    start() { scenes.current?.testStart?.(); },
    useTool(kind) { return scenes.current?.testUseTool?.(kind); },
  };
}

document.documentElement.dataset.aafReady = "1";
