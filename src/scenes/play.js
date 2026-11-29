import { drawArt, getArt, artInfo } from '../art.js';
import { eventToStage } from '../scale.js';
import { tuning } from '../game/tuning.js';
import { applyNight } from '../game/nights.js';
import { createGameState } from '../game/state.js';
import { createLamp } from '../game/lamp.js';
import { getLayout } from '../game/layout.js';
import { createDarkness } from '../game/darkness.js';
import { createPests } from '../game/pests.js';
import { createTools } from '../game/tools.js';
import { BUG_TYPES, TOOLS, COMBO_REWARD, nightPlan } from '../game/roster.js';
import { resolveTap, shouldSwatOnControl } from '../game/combat.js';
import { classifyPauseTap } from '../game/pause-tap.js';
import { t, formatNight } from '../i18n.js';
import { createPlant, glowTarget } from '../game/plant.js';
import { writeSave } from '../save.js';
import { createAdsHooks } from '../game/ads-hooks.js';

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

// Procedural micro-animation: returns { rot, sx, sy, lift } for a bug this frame.
// `t` is the bug's own clock so neighbours do not move in lockstep.
function motionPose(type, pest, t) {
  const pose = { rot: 0, sx: 1, sy: 1, lift: 0 };
  if (pest.attached > 0) {
    // Chewing on the leaf: quick head-bob and a little pulse.
    pose.rot = Math.sin(t * 18) * 0.14; pose.sx = pose.sy = 1 + Math.abs(Math.sin(t * 9)) * 0.06;
    return pose;
  }
  switch (type.motion) {
    case 'crawl': pose.rot = Math.sin(t * 14) * 0.12; pose.sx = 1 + Math.sin(t * 28) * 0.05; pose.sy = 1 - Math.sin(t * 28) * 0.05; break;
    case 'flutter': pose.sx = 0.72 + 0.28 * Math.abs(Math.sin(t * 20)); pose.lift = 6 + Math.sin(t * 6) * 5; break;
    case 'slither': pose.sy = 1 + Math.sin(t * 4.5) * 0.1; pose.sx = 1 - Math.sin(t * 4.5) * 0.05; break;
    case 'scurry': pose.rot = Math.sin(t * 42) * 0.22; pose.sy = 1 + Math.sin(t * 42) * 0.08; break;
    case 'inch': pose.sy = 1 + Math.sin(t * 7) * 0.16; pose.sx = 1 - Math.sin(t * 7) * 0.07; pose.rot = Math.sin(t * 3.5) * 0.06; break;
    case 'hop': {
      const hop = type.hop;
      if (pest.air > 0) {
        const k = 1 - pest.air / hop.time; // 0 → 1 across the leap
        pose.lift = Math.sin(Math.PI * k) * 48; pose.sy = 1.18; pose.sx = 0.86;
      } else if (pest.rest > hop.rest - 0.12) { pose.sy = 0.8; pose.sx = 1.18; } // landing squash
      else if (pest.rest < 0.18) { pose.sy = 0.85; pose.sx = 1.12; } // crouch before the jump
      else { pose.sy = 1 + Math.sin(t * 4) * 0.03; }
      break;
    }
    default: break;
  }
  return pose;
}

// Draw one bug. Real art (facing up) rotates with the heading and plays <art>_move/_jump/_chew strips if
// they exist; until then the fallback (another sprite, an emoji, or a built-in shape) is used. Either way
// the procedural pose above is applied, so everything crawls, flaps and hops.
export function drawBug(ctx, pest, clock = 0) {
  const type = BUG_TYPES[pest.type] ?? BUG_TYPES.beetle;
  const size = type.size;
  const t = clock + (pest.leafSlot ?? 0) * 7.3;
  const pose = motionPose(type, pest, t);
  const heading = Math.atan2(pest.dy, pest.dx) + Math.PI / 2;
  const anim = pest.attached > 0 ? 'chew' : pest.air > 0 ? 'jump' : 'move';
  const strip = `${type.art}_${anim}`;
  const sprite = getArt(strip) ? strip : getArt(type.art) ? type.art : type.fallback?.startsWith('art:') ? type.fallback.slice(4) : null;
  // Soft ground shadow (stays on the ground while a hopper is in the air).
  if (type.motion !== 'float') {
    ctx.save(); ctx.globalAlpha = 0.28 * (1 - Math.min(0.6, pose.lift / 80)); ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(pest.x, pest.y + size * 0.28, size * 0.32 * (1 - pose.lift / 160), size * 0.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.save();
  ctx.translate(pest.x, pest.y - pose.lift);
  if (sprite) {
    ctx.rotate(heading + pose.rot);
    ctx.scale(pose.sx, pose.sy);
    if (type.boss) { ctx.shadowColor = '#c58cff'; ctx.shadowBlur = 28; }
    const fps = artInfo(sprite)?.fps ?? 10;
    drawArt(ctx, sprite, -size / 2, -size / 2, size, size, { frame: t * fps });
  } else if (type.fallback === 'aphid') {
    ctx.rotate(heading + pose.rot); ctx.scale(pose.sx, pose.sy);
    ctx.fillStyle = '#9ed36a'; ctx.strokeStyle = '#3f6b2a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, size * 0.28, size * 0.36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#20301a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * size * 0.1, -size * 0.2, 2.2, 0, Math.PI * 2); ctx.fill(); }
  } else if (type.fallback === 'firefly') {
    const pulse = 0.7 + 0.3 * Math.sin(clock * 9 + pest.age * 3);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
    g.addColorStop(0, `rgba(255, 246, 150, ${pulse})`); g.addColorStop(0.35, `rgba(220, 255, 120, ${0.55 * pulse})`); g.addColorStop(1, 'rgba(200, 255, 120, 0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffbd0'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  } else {
    // Emoji placeholder: stays upright, mirrors to face its direction, still squashes and wobbles.
    ctx.rotate(pose.rot);
    ctx.scale((pest.dx > 0.1 ? -1 : 1) * pose.sx, pose.sy);
    ctx.font = `${size}px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(type.fallback ?? '🐞', 0, 0);
  }
  ctx.restore();
  if (type.boss && !getArt(type.art)) {
    ctx.save(); ctx.font = `44px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('👑', pest.x, pest.y - pose.lift - size * 0.55); ctx.restore();
  }
  if (pest.hurt > 0) {
    ctx.save(); ctx.strokeStyle = '#fff'; ctx.globalAlpha = pest.hurt / 0.35; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(pest.x, pest.y - pose.lift, size * 0.55, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  if (pest.maxHp > 1) {
    // Pips for bugs that take several swats.
    const gap = 16, w = (pest.maxHp - 1) * gap;
    for (let i = 0; i < pest.maxHp; i++) {
      ctx.beginPath(); ctx.arc(pest.x - w / 2 + i * gap, pest.y + size * 0.55 + 6, 6, 0, Math.PI * 2);
      ctx.fillStyle = i < pest.hp ? '#ff8f6b' : 'rgba(255,255,255,0.25)'; ctx.fill();
    }
  }
}

export function createPlayScene(app) {
  const night = applyNight(tuning, app.save.night);
  const plan = nightPlan(night);
  const stage = document.getElementById('stage');
  let size = app.size(), layout = getLayout(size.orientation);
  const lamp = createLamp({ tuning, x: layout.anchor.x, y: layout.anchor.y, width: size.w, height: size.h });
  const darkness = createDarkness();
  const plant = createPlant({ tuning });
  let previousHp = tuning.hpMax, endTime = 0, forcedOutcome = null, pestsDisabled = false, testGlowDisabled = false;
  const state = createGameState({ tuning, isLampOnPlant: () => lamp.isOnPlant(layout.anchor) });
  function leafTarget(slot) {
    const points = tuning.pest.leafTargets[plant.stage];
    const index = Math.min(points.length - 1, Math.floor((slot + 1) / 2 * points.length));
    const [x, y] = points[index];
    return { x: layout.anchor.x + (x - tuning.presentation.plantWidth / 2) * layout.plantScale,
      y: layout.potBottom - (tuning.presentation.plantHeight - y) * layout.plantScale };
  }
  const getStageLayout = () => ({ width: size.w, height: size.h, anchor: layout.anchor, leafTarget });
  const pests = createPests({ tuning, state, plan, getLayout: getStageLayout });
  const effects = [];
  const popups = [];
  function popup(text, x, y, color = '#fff7e8') { popups.push({ text, x, y, color, age: 0 }); }
  const tools = createTools({ plan, bugs: pests, tuning, getLayout: getStageLayout,
    onKill: (pest) => { state.registerKill(BUG_TYPES[pest.type].points); effects.push({ type: 'smoke', x: pest.x, y: pest.y, age: 0 }); },
    onEvent: (e) => {
      if (e.type === 'spray') { effects.push({ type: 'spray', x: e.x, y: e.y, radius: e.radius, age: 0 }); app.audio.play('swat'); }
      else if (e.type === 'boom') { effects.push({ type: 'boom', x: e.x, y: e.y, age: 0 }); app.audio.play('damage'); }
      else if (e.type === 'chomp') { popup(t('chomp'), e.x, e.y - 40, '#b8f08a'); app.audio.play('swat'); }
      else if (e.type === 'minePlaced') app.audio.play('miss');
      else if (e.type === 'gecko') { popup(t('geckoArrives'), size.w / 2, size.h * 0.62, '#b8f08a'); app.audio.play('stage'); }
      syncTools();
    } });
  let clock = 0, firstBloomSeen = false, intro = true;
  const banners = []; // { title, sub, time, total }
  function banner(title, sub, total = tuning.bloom.bannerSec) { banners.push({ title, sub, time: total, total }); }
  let paused = document.hidden || !document.hasFocus(), menuOpen = false, activePointer = null, ending = false;
  const ads = createAdsHooks(app.ads, app.recordAdCall);
  let nightLabel = null, toastTime = 0;
  const toast = document.getElementById('steady-toast');
  let speedOverride = null, lastTapReason = null, pausePress = null;
  const combatLamp = { get x() { return lamp.x; }, get y() { return lamp.y; }, get speed() { return speedOverride ?? lamp.speed; } };
  let fastFade = 0, trailClock = 0;
  const trail = [];
  const taps = [];

  // Tool buttons (right edge). Tapping one uses the tool at the lamp's current position.
  const toolbar = document.createElement('div');
  toolbar.id = 'toolbar';
  toolbar.hidden = true; // shown once tonight's card is dismissed
  const toolButtons = {};
  for (const kind of tools.unlocked) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'tool'; button.dataset.tool = kind;
    button.innerHTML = `<span class="tool-icon">${TOOLS[kind].icon}</span><span class="tool-count"></span>`;
    button.addEventListener('click', () => {
      if (paused || ending || intro || forcedOutcome || state.outcome) return;
      app.audio.resume();
      if (tools.use(kind, lamp)) ads.gameplayStart();
      syncTools();
    });
    toolButtons[kind] = button; toolbar.appendChild(button);
  }
  function syncTools() {
    for (const [kind, button] of Object.entries(toolButtons)) {
      const n = tools.charges[kind] ?? 0;
      button.querySelector('.tool-count').textContent = n;
      button.disabled = n <= 0;
      button.setAttribute('aria-label', `${t(`tool_${kind}`)} ${n}`);
    }
  }
  function syncText() { toast.textContent = t('steadyToast'); syncTools(); }

  function startInput() {
    if (paused || ending || forcedOutcome || state.outcome || intro) return false;
    ads.gameplayStart();
    return true;
  }
  function point(event) { return eventToStage(event, stage, app.size()); }
  function isControl(event) { return Boolean(event.target.closest('button, a, input, select, textarea, .chip, .btn, .tool')); }
  function swat(speed = combatLamp.speed) {
    const result = resolveTap({ lamp: { x: lamp.x, y: lamp.y, speed }, bugs: pests, tuning });
    lastTapReason = result.reason ?? null;
    if (result.reason === 'tooFast' && !app.save.steadyHintSeen) {
      toastTime = tuning.presentation.steadyToastSec; toast.hidden = false; toast.style.opacity = 1;
      app.save = writeSave({ steadyHintSeen: true });
    }
    if (result.reason === 'airborne') popup(t('airborne'), lamp.x, lamp.y - 60, '#f7d27a');
    if (result.firefly) {
      const kind = tools.grantRandom();
      popup(`${t('fireflyGift')} ${TOOLS[kind].icon} +1`, lamp.x, lamp.y - 60, '#fff59a');
      effects.push({ type: 'sparkle', x: result.firefly.x, y: result.firefly.y, age: 0 });
      app.audio.play('stage'); syncTools();
      return true;
    }
    for (const pest of result.kills) {
      state.registerKill(BUG_TYPES[pest.type].points);
      effects.push({ type: 'smoke', x: pest.x, y: pest.y, age: 0 });
      if (state.combo > 0 && state.combo % COMBO_REWARD === 0 && tools.grant('spray')) {
        popup(`${t('comboReward')} ${TOOLS.spray.icon} +1`, size.w / 2, 190, '#7ce0c3'); syncTools();
      }
    }
    for (const pest of result.hurt) effects.push({ type: 'clang', x: pest.x, y: pest.y, age: 0 });
    if (result.kills.length > 1) popup(`×${result.kills.length}`, lamp.x, lamp.y - 50, '#b8f08a');
    app.audio.play(result.hit ? 'swat' : 'miss', state.combo);
    if (!result.hit) effects.push({ type: result.reason === 'tooFast' ? 'fast' : 'ripple', x: lamp.x, y: lamp.y, age: 0 });
    return result.hit;
  }
  function summonBoss() {
    pests.spawnBoss();
    banner(t('bossTitle'), t('bossSub'), 3.2);
    app.audio.play('lose');
  }
  function startNight() {
    intro = false; toolbar.hidden = false; app.audio.resume(); ads.gameplayStart();
    if (plan.boss?.includes('start')) summonBoss();
  }
  function down(event) {
    if (intro && !isControl(event)) {
      // The first tap closes tonight's card and starts the night.
      if (!paused && !ending) startNight();
      return;
    }
    if (event.target === app.hud.pause && event.button === 0 && !paused && !ending && !state.outcome && !forcedOutcome) {
      event.preventDefault();
      pausePress = { id: event.pointerId, downPoint: { x: event.clientX, y: event.clientY },
        lampSpeedAtDown: combatLamp.speed,
        swatOnControl: shouldSwatOnControl({ lamp: combatLamp, pests: pests.pests, tapPoint: point(event), tuning }) };
      activePointer = event.pointerId;
      try { stage.setPointerCapture(event.pointerId); } catch { /* synthetic pointers */ }
      return;
    }
    if (isControl(event) || event.button !== 0 || state.outcome || !startInput()) return;
    app.audio.resume();
    const pos = point(event);
    activePointer = event.pointerId;
    lamp.setTarget(pos.x, pos.y, event.pointerType);
    swat();
    try { stage.setPointerCapture(event.pointerId); } catch { /* synthetic pointers */ }
  }
  function move(event) {
    if ((isControl(event) && event.target !== app.hud.pause) || (event.pointerType !== 'mouse' && event.pointerId !== activePointer)) return;
    if (paused || ending || forcedOutcome || state.outcome || intro) return;
    if (activePointer !== null && !startInput()) return;
    const pos = point(event);
    lamp.setTarget(pos.x, pos.y, event.pointerType);
  }
  function up(event) {
    if (pausePress && event.pointerId === pausePress.id) {
      const press = pausePress; pausePress = null;
      const rect = app.hud.pause.getBoundingClientRect();
      const over = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      const decision = classifyPauseTap({ ...press, upPoint: { x: event.clientX, y: event.clientY }, tuning, overControl: over });
      if (decision === 'pause') openMenu();
      else if (startInput()) { app.audio.resume(); swat(press.lampSpeedAtDown); }
    }
    if (event.pointerId === activePointer) { activePointer = null; lamp.release(); }
  }
  function cancelPointer(event) { if (pausePress?.id === event.pointerId) pausePress = null; if (event.pointerId === activePointer) { activePointer = null; lamp.release(); } }
  function leavePointer(event) { if (event.pointerType === 'mouse') lamp.release(); }
  function pause() {
    paused = true; state.pause(); lamp.release(); activePointer = null; pausePress = null;
    ads.gameplayStop();
  }
  function resume() { if (!menuOpen && !document.hidden && document.hasFocus()) { paused = false; state.resume(); } }
  function openMenu() { menuOpen = true; app.hud.pauseOverlay.hidden = false; pause(); }
  function closeMenu() { menuOpen = false; app.hud.pauseOverlay.hidden = true; resume(); }
  function pauseClick(event) { if (event.detail === 0 && !paused && !ending && !state.outcome && !forcedOutcome) openMenu(); }
  function visibility() { if (document.hidden) pause(); else resume(); }

  // Tonight's card: what is new (bug / tool / bonus / event), from roster.js NIGHT_PLAN.intro.
  const INTRO_ICONS = { snail: '🐌', aphid: '🟢', hopper: '🦗', caterpillar: '🐛', boss: '👑', firefly: '✨', finale: '🌕' };
  function introLines() {
    return (plan.intro ?? []).map(key => {
      const [kind, id] = key.split(':');
      const icon = kind === 'tool' ? TOOLS[id].icon : INTRO_ICONS[id] ?? '🐞';
      return { icon, label: t(`introKind_${kind}`), name: t(`${kind}_${id}`), desc: t(`${kind}_${id}_desc`) };
    });
  }
  function drawIntro(ctx, current) {
    const lines = introLines();
    const w = current.w, cardW = w - 80, x0 = 40;
    const cardH = 250 + lines.length * 150;
    const y0 = Math.max(150, current.h / 2 - cardH / 2);
    ctx.save();
    ctx.fillStyle = 'rgba(5, 7, 12, 0.72)'; ctx.fillRect(0, 0, w, current.h);
    ctx.fillStyle = '#1c2230'; ctx.strokeStyle = 'rgba(243,239,230,0.16)'; ctx.lineWidth = 2;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y0, cardW, cardH, 28); else ctx.rect(x0, y0, cardW, cardH); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f7d27a'; ctx.font = 'bold 52px system-ui, sans-serif'; ctx.fillText(formatNight(night), w / 2, y0 + 78);
    ctx.fillStyle = '#c9d0de'; ctx.font = '30px system-ui, sans-serif'; ctx.fillText(t('introGoal'), w / 2, y0 + 128, cardW - 40);
    lines.forEach((line, i) => {
      const y = y0 + 190 + i * 150;
      ctx.textAlign = 'left';
      ctx.font = `64px ${EMOJI_FONT}`; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(line.icon, x0 + 30, y + 40);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#7ce0c3'; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.fillText(line.label, x0 + 120, y + 18);
      ctx.fillStyle = '#fff7e8'; ctx.font = 'bold 36px system-ui, sans-serif'; ctx.fillText(line.name, x0 + 120, y + 58, cardW - 150);
      ctx.fillStyle = '#c9d0de'; ctx.font = '26px system-ui, sans-serif'; ctx.fillText(line.desc, x0 + 120, y + 96, cardW - 150);
    });
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(clock * 4);
    ctx.font = 'bold 32px system-ui, sans-serif'; ctx.fillText(t('tutorialContinue'), w / 2, y0 + cardH - 36);
    ctx.restore();
  }

  const scene = {
    name: 'play',
    syncText,
    enter() {
      syncText();
      app.input.consumeTaps();
      app.hud.lang.hidden = app.hud.mute.hidden = true;
      app.hud.pause.hidden = false;
      document.getElementById('hud').appendChild(toolbar);
      app.hud.pause.addEventListener('click', pauseClick);
      app.hud.resume.addEventListener('click', closeMenu);
      stage.addEventListener('pointerdown', down);
      stage.addEventListener('pointermove', move);
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', cancelPointer);
      stage.addEventListener('pointerleave', leavePointer);
      window.addEventListener('blur', pause);
      window.addEventListener('focus', resume);
      document.addEventListener('visibilitychange', visibility);
      if (paused) state.pause();
    },
    leave() {
      toast.hidden = true;
      toolbar.remove();
      app.hud.lang.hidden = app.hud.mute.hidden = false;
      app.hud.pause.hidden = true;
      app.hud.pauseOverlay.hidden = true;
      app.hud.pause.removeEventListener('click', pauseClick);
      app.hud.resume.removeEventListener('click', closeMenu);
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerup', up);
      stage.removeEventListener('pointercancel', cancelPointer);
      stage.removeEventListener('pointerleave', leavePointer);
      window.removeEventListener('blur', pause);
      window.removeEventListener('focus', resume);
      document.removeEventListener('visibilitychange', visibility);
      ads.gameplayStop();
    },
    testPlant() { return { anchor: { ...layout.anchor }, radius: tuning.lamp.plantRadius, potBottom: layout.potBottom, scale: layout.plantScale, top: layout.potBottom - tuning.presentation.plantHeight * layout.plantScale }; },
    testSpeed() { return combatLamp.speed; },
    testLastTapReason() { return lastTapReason; },
    testSetSpeedOverride(value) { speedOverride = value; },
    testLamp() { return { x: lamp.x, y: lamp.y, radius: tuning.lamp.radius }; },
    testPests() { return pests.pests.map(p => ({ ...p })); },
    testState() { return { night, nightLabel, intro, growth: state.growth, hp: state.hp, kills: state.kills, elapsed: state.elapsed, outcome: forcedOutcome || state.outcome, charges: { ...tools.charges }, mines: tools.mines.length, geckos: tools.geckos.length }; },
    testSetGrowth(value) { state.testSetGrowth(value); },
    testAddPest(where, type = 'beetle') { const pos = where === 'arrival' ? layout.anchor : lamp; pests.pests.push({ x: pos.x, y: pos.y, type, telegraph: 0, age: 0, dx: 0, dy: -1, hp: BUG_TYPES[type].hp, maxHp: BUG_TYPES[type].hp, attached: 0, hurt: 0, rest: 1, air: 0 }); },
    testSetGlowDisabled(value) { testGlowDisabled = value; },
    testInjectPest(x, y, type = 'beetle') { pests.pests.push({ x, y, type, telegraph: 0, age: 0, dx: 0, dy: -1, hp: BUG_TYPES[type].hp, maxHp: BUG_TYPES[type].hp, attached: 0, hurt: 0, rest: 1, air: 0 }); },
    testDisablePests() { pestsDisabled = true; pests.pests.length = 0; },
    testStart() { if (intro) startNight(); },
    testUseTool(kind) { const used = tools.use(kind, lamp); syncTools(); return used; },
    forceOutcome(outcome) { if (['win', 'lose', 'dawn'].includes(outcome)) forcedOutcome = outcome; },
    consumeTaps() { return taps.splice(0); },
    onResize(next) { size = next; layout = getLayout(size.orientation); lamp.setViewport(size.w, size.h); },
    update(dt) { if (!paused && !ending) {
      dt = Math.max(0, Math.min(dt, tuning.sim.maxDt));
      clock += dt;
      if (intro) return;
      if (toastTime > 0) {
        toastTime = Math.max(0, toastTime - dt);
        toast.hidden = toastTime === 0;
        toast.style.opacity = Math.min(1, toastTime / tuning.presentation.fastFadeSec);
      }
      const fast = combatLamp.speed > tuning.swat.maxLampSpeed;
      const fadeStep = dt / tuning.presentation.fastFadeSec;
      fastFade = Math.max(0, Math.min(1, fastFade + (fast ? fadeStep : -fadeStep)));
      for (const point of trail) point.age += dt;
      while (trail.length && trail[0].age >= tuning.presentation.trailDuration) trail.shift();
      trailClock += dt;
      if (trailClock >= tuning.presentation.trailSampleSec) {
        trailClock = 0;
        trail.push({ x: lamp.x, y: lamp.y, age: 0 });
      }
      const outcomeBefore = forcedOutcome || state.outcome;
      if (!outcomeBefore) { lamp.update(dt); state.update(dt); if (!pestsDisabled) { pests.update(dt, lamp); tools.update(dt); } }
      const outcome = forcedOutcome || state.outcome;
      if (outcome) {
        if (!endTime) { ads.gameplayStop(); app.audio.play(outcome); }
        endTime += dt;
        if (!ending && endTime >= tuning.tutorial.endAnimationSec) {
          ending = true;
          const result = { night, outcome, score: Math.round(state.score()) };
          ads.commercialBreak().then(() => {
            if (app.scenes.current === scene) app.scenes.change(app.makeResult(result));
          });
        }
      }
      if (state.hp < previousHp) { plant.damage(); app.audio.play('damage'); }
      previousHp = state.hp;
      const previousStage = plant.stage;
      plant.update(dt, state.growth, outcome, !forcedOutcome && glowTarget(state, tuning));
      if (plant.stage > previousStage) app.audio.play('stage');
      if (!firstBloomSeen && state.firstBloomed && !state.outcome) {
        firstBloomSeen = true; banner(t('firstBloom'), t('moreBugs')); app.audio.play('win');
        if (plan.boss?.includes('firstBloom') && !pestsDisabled) summonBoss();
      }
      if (banners.length) { banners[0].time -= dt; if (banners[0].time <= 0) banners.shift(); }
      for (let i = effects.length - 1; i >= 0; i--) {
        effects[i].age += dt;
        if (effects[i].age >= (effects[i].type === 'spray' || effects[i].type === 'boom' ? 0.7 : tuning.effects.duration)) effects.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) { popups[i].age += dt; if (popups[i].age > 1.4) popups.splice(i, 1); }
    } },
    draw(ctx, current) {
      drawArt(ctx, current.orientation === 'landscape' ? 'bg_landscape' : 'bg_portrait', 0, 0, current.w, current.h);
      plant.draw(ctx, layout);
      for (const pest of pests.pestsInLight(lamp)) {
        if (BUG_TYPES[pest.type]?.friendly) continue;
        drawBug(ctx, pest, clock);
      }
      darkness.draw(ctx, current, lamp, 1 - fastFade * (1 - tuning.presentation.fastLightFade));
      if (fastFade > 0) {
        ctx.save(); ctx.strokeStyle = '#f7d27a'; ctx.lineWidth = tuning.presentation.trailWidth;
        for (const point of trail) {
          ctx.globalAlpha = fastFade * tuning.presentation.trailAlpha * (1 - point.age / tuning.presentation.trailDuration);
          ctx.beginPath(); ctx.arc(point.x, point.y, tuning.lamp.radius, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }
      if (combatLamp.speed > tuning.swat.maxLampSpeed) {
        ctx.save(); ctx.strokeStyle = '#f18c70'; ctx.globalAlpha = tuning.presentation.fastEdgeAlpha;
        ctx.lineWidth = tuning.presentation.fastEdgeWidth; ctx.setLineDash([tuning.presentation.fastEdgeWidth * 2, tuning.presentation.fastEdgeWidth]);
        ctx.beginPath(); ctx.arc(lamp.x, lamp.y, tuning.lamp.radius, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      plant.drawSilhouette(ctx, layout, lamp, !testGlowDisabled && !forcedOutcome && glowTarget(state, tuning));
      // Show the "don't look" zone: faint while growing, warm with a label while the lamp is staring at it.
      if (!state.outcome && !forcedOutcome && !intro) {
        const staring = state.lampOnPlant;
        ctx.save(); ctx.setLineDash([14, 12]); ctx.lineWidth = 3;
        ctx.strokeStyle = staring ? '#f7a36b' : '#c9d6ff'; ctx.globalAlpha = staring ? 0.55 : 0.12;
        ctx.beginPath(); ctx.arc(layout.anchor.x, layout.anchor.y, tuning.lamp.plantRadius, 0, Math.PI * 2); ctx.stroke();
        if (staring) {
          ctx.setLineDash([]); ctx.globalAlpha = 0.85 + 0.15 * Math.sin(clock * 6);
          ctx.fillStyle = '#ffd9b8'; ctx.font = 'bold 36px system-ui, sans-serif'; ctx.textAlign = 'center';
          // Sit above the tallest (bloom) stage so the label never covers the flower.
          ctx.fillText(t('tooBright'), layout.anchor.x, Math.min(layout.anchor.y - tuning.lamp.plantRadius - 16, layout.potBottom - (tuning.presentation.plantHeight - 120) * layout.plantScale));
        }
        ctx.restore();
      }
      // Mines and geckos are the player's own: always visible.
      for (const m of tools.mines) {
        ctx.save(); ctx.font = `46px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.globalAlpha = m.arm > 0 ? 0.5 : 1; ctx.fillText(TOOLS.mine.icon, m.x, m.y);
        if (m.arm === 0 && Math.sin(clock * 8) > 0) { ctx.fillStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(m.x + 14, m.y - 20, 6, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }
      for (const g of tools.geckos) {
        ctx.save(); ctx.translate(g.x, g.y); if (g.dx > 0) ctx.scale(-1, 1);
        ctx.font = `76px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        // Scuttle: quick side-to-side body sway with a slight stretch on each step.
        ctx.rotate(Math.sin(clock * 16) * 0.14); ctx.scale(1 + Math.sin(clock * 32) * 0.05, 1 - Math.sin(clock * 32) * 0.05);
        ctx.fillText(TOOLS.gecko.icon, 0, 0); ctx.restore();
      }
      for (const pest of pests.pests) {
        if (BUG_TYPES[pest.type]?.friendly) drawBug(ctx, pest, clock); // fireflies glow in the dark
      }
      for (const pest of pests.pests) {
        if (!(pest.attached > 0) || pests.isInLight(pest, lamp)) continue;
        const wiggle = Math.sin(clock * 30) * 0.15;
        ctx.save(); ctx.globalAlpha = 0.85; ctx.translate(pest.x, pest.y); ctx.rotate(wiggle); ctx.translate(-pest.x, -pest.y);
        drawBug(ctx, pest, clock); ctx.restore();
      }
      for (const pest of pests.pests) {
        if (!(pest.attached > 0)) continue;
        const left = pest.attached / pest.attachedFor;
        ctx.save(); ctx.strokeStyle = '#ef5b5b'; ctx.lineWidth = 5; ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.arc(pest.x, pest.y, BUG_TYPES[pest.type].size * 0.62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke(); ctx.restore();
      }
      for (const pest of pests.pests) {
        if (BUG_TYPES[pest.type]?.friendly) continue;
        if (pest.attached > 0 || !pests.eyesVisible(pest) || (pest.telegraph <= 0 && pests.isInLight(pest, lamp))) continue;
        const big = BUG_TYPES[pest.type].boss, small = pest.type === 'aphid';
        ctx.fillStyle = big ? '#d58cff' : '#ef5b5b';
        const spacing = big ? 26 : small ? 6 : tuning.pest.eyeSpacing, radius = big ? 7 : small ? 2 : tuning.pest.eyeRadius;
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(pest.x + sign * spacing / 2, pest.y - (pest.air > 0 ? 18 : 0), radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const effect of effects) {
        const progress = Math.min(1, effect.age / (effect.type === 'spray' || effect.type === 'boom' ? 0.7 : tuning.effects.duration));
        ctx.save();
        ctx.globalAlpha = 1 - progress;
        if (effect.type === 'ripple') {
          ctx.strokeStyle = '#f7d27a'; ctx.lineWidth = tuning.effects.lineWidth;
          ctx.beginPath(); ctx.arc(effect.x, effect.y, tuning.effects.rippleRadius * progress, 0, Math.PI * 2); ctx.stroke();
        } else if (effect.type === 'fast') {
          ctx.strokeStyle = '#f18c70'; ctx.lineWidth = tuning.presentation.fastEdgeWidth;
          ctx.beginPath(); ctx.ellipse(effect.x, effect.y, tuning.lamp.radius * tuning.presentation.fastRingScale * progress, tuning.lamp.radius * progress, -Math.PI / 4, 0, Math.PI * 2); ctx.stroke();
        } else if (effect.type === 'spray') {
          const g = ctx.createRadialGradient(effect.x, effect.y, 0, effect.x, effect.y, effect.radius);
          g.addColorStop(0, 'rgba(210, 255, 230, 0.55)'); g.addColorStop(1, 'rgba(160, 230, 200, 0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(effect.x, effect.y, effect.radius * (0.4 + 0.6 * progress), 0, Math.PI * 2); ctx.fill();
        } else if (effect.type === 'boom') {
          ctx.fillStyle = '#ffb347';
          for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; ctx.beginPath(); ctx.arc(effect.x + Math.cos(a) * 70 * progress, effect.y + Math.sin(a) * 70 * progress, 12 * (1 - progress) + 2, 0, Math.PI * 2); ctx.fill(); }
        } else if (effect.type === 'clang') {
          ctx.strokeStyle = '#ffe1a8'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.arc(effect.x, effect.y, 30 + 30 * progress, 0, Math.PI * 2); ctx.stroke();
        } else if (effect.type === 'sparkle') {
          ctx.fillStyle = '#fff59a';
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.arc(effect.x + Math.cos(a) * 50 * progress, effect.y + Math.sin(a) * 50 * progress, 6, 0, Math.PI * 2); ctx.fill(); }
        } else {
          ctx.fillStyle = '#efe6d6';
          for (let i = 0; i < tuning.effects.smokeCount; i++) {
            const angle = i * Math.PI * 2 / tuning.effects.smokeCount;
            const distance = tuning.effects.smokeSpread * progress;
            ctx.beginPath(); ctx.arc(effect.x + Math.cos(angle) * distance, effect.y + Math.sin(angle) * distance, tuning.effects.smokeRadius * (1 - progress), 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }
      for (const p of popups) {
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p.age / 1.4); ctx.textAlign = 'center';
        ctx.font = 'bold 34px system-ui, sans-serif'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,12,20,0.8)';
        ctx.strokeText(p.text, p.x, p.y - p.age * 40); ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y - p.age * 40);
        ctx.restore();
      }
      // While a pest clings to the plant, the HP leaves blink (faster as the bite gets closer).
      const clinging = pests.pests.filter(p => p.attached > 0);
      const urgency = clinging.length ? 1 - Math.min(...clinging.map(p => p.attached / p.attachedFor)) : 0;
      const blinkOff = clinging.length > 0 && Math.sin(clock * Math.PI * 2 * (3 + 5 * urgency)) < 0;
      for (let i = 0; i < tuning.hpMax; i++) {
        ctx.save(); if (i >= state.hp) { ctx.filter = 'grayscale(1)'; ctx.globalAlpha = 0.45; }
        else if (blinkOff) { ctx.globalAlpha = 0.2; }
        drawArt(ctx, 'icon_leaf', 20 + i * 54, 18, 46, 46); ctx.restore();
      }
      drawArt(ctx, 'plant_0', current.w / 2 - 178, 10, 36, 54);
      ctx.fillStyle = '#252b35'; ctx.fillRect(current.w / 2 - 135, 22, 270, 28);
      ctx.fillStyle = '#70b85c'; ctx.fillRect(current.w / 2 - 129, 28, 258 * state.growth / tuning.bloom.goal, 16);
      // Two flower marks on the bar: halfway (first bloom) and the end (second bloom = win).
      for (const [mark, done] of [[tuning.bloom.first, state.growth >= tuning.bloom.first], [tuning.bloom.goal, state.growth >= tuning.bloom.goal]]) {
        const mx = current.w / 2 - 129 + 258 * mark / tuning.bloom.goal;
        ctx.save(); ctx.beginPath(); ctx.arc(mx, 36, 11, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#fff7e8' : '#252b35'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = done ? '#f2c6d4' : '#7d8597'; ctx.stroke(); ctx.restore();
      }
      if (banners.length) {
        const b = banners[0];
        const fade = Math.min(1, b.time / 0.4, (b.total - b.time) / 0.3);
        ctx.save(); ctx.globalAlpha = fade; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(12, 14, 22, 0.78)'; ctx.fillRect(40, 168, current.w - 80, 112);
        ctx.fillStyle = '#fff7e8'; ctx.font = 'bold 40px system-ui, sans-serif'; ctx.fillText(b.title, current.w / 2, 214, current.w - 100);
        ctx.fillStyle = '#f7a36b'; ctx.font = 'bold 30px system-ui, sans-serif'; ctx.fillText(b.sub, current.w / 2, 260, current.w - 100);
        ctx.restore();
      }
      ctx.save(); ctx.fillStyle = '#fff'; ctx.font = 'bold 30px system-ui, sans-serif'; ctx.textAlign = 'center';
      const text = formatNight(night), textWidth = ctx.measureText(text).width;
      nightLabel = { text, rect: { x: current.w / 2 - textWidth / 2, y: 64, width: textWidth, height: 34 } };
      ctx.fillText(text, current.w / 2, 92); ctx.restore();
      if (state.combo >= 2) {
        ctx.save(); ctx.fillStyle = '#fff'; ctx.font = 'bold 38px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${t('hudCombo')} ${state.combo}`, current.w / 2, 140); ctx.restore();
      }
      if (intro) drawIntro(ctx, current);
    },
  };
  return scene;
}
