import { drawArt } from '../art.js';
import { eventToStage } from '../scale.js';
import { tuning } from '../game/tuning.js';
import { applyNight } from '../game/nights.js';
import { createGameState } from '../game/state.js';
import { createLamp } from '../game/lamp.js';
import { getLayout } from '../game/layout.js';
import { createDarkness } from '../game/darkness.js';
import { createPests } from '../game/pests.js';
import { resolveTap, shouldSwatOnControl } from '../game/combat.js';
import { classifyPauseTap } from '../game/pause-tap.js';
import { t, formatNight } from '../i18n.js';
import { createPlant, glowTarget } from '../game/plant.js';
import { writeSave } from '../save.js';
import { createAdsHooks } from '../game/ads-hooks.js';

export function createPlayScene(app) {
  const night = applyNight(tuning, app.save.night);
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
  const pests = createPests({ tuning, state, getLayout: () => ({ width: size.w, height: size.h, anchor: layout.anchor, leafTarget }) });
  let clock = 0, bloomBanner = 0, firstBloomSeen = false;
  let paused = document.hidden || !document.hasFocus(), menuOpen = false, activePointer = null, ending = false;
  const ads = createAdsHooks(app.ads, app.recordAdCall);
  let nightLabel = null, toastTime = 0;
  const toast = document.getElementById('steady-toast');
  function syncText() { toast.textContent = t('steadyToast'); }
  let speedOverride = null, lastTapReason = null, pausePress = null;
  const combatLamp = { get x() { return lamp.x; }, get y() { return lamp.y; }, get speed() { return speedOverride ?? lamp.speed; } };
  let fastFade = 0, trailClock = 0;
  const trail = [];
  const taps = [];
  const effects = [];
  function startInput() {
    if (paused || ending || forcedOutcome || state.outcome) return false;
    ads.gameplayStart();
    return true;
  }
  function point(event) { return eventToStage(event, stage, app.size()); }
  function isControl(event) { return Boolean(event.target.closest('button, a, input, select, textarea, .chip, .btn')); }
  function swat(speed = combatLamp.speed) {
    const result = resolveTap({ lamp: { x: lamp.x, y: lamp.y, speed }, pests: pests.pests, tuning });
    lastTapReason = result.reason ?? null;
    if (result.reason === 'tooFast' && !app.save.steadyHintSeen) {
      toastTime = tuning.presentation.steadyToastSec; toast.hidden = false; toast.style.opacity = 1;
      app.save = writeSave({ steadyHintSeen: true });
    }
    if (result.hit) state.registerKill();
    app.audio.play(result.hit ? 'swat' : 'miss', state.combo);
    effects.push({ type: result.hit ? 'smoke' : result.reason === 'tooFast' ? 'fast' : 'ripple', x: result.hit ? result.pest.x : lamp.x, y: result.hit ? result.pest.y : lamp.y, age: 0 });
    return result.hit;
  }
  function down(event) {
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
    if (paused || ending || forcedOutcome || state.outcome) return;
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
  const scene = {
    name: 'play',
    syncText,
    enter() {
      syncText();
      app.input.consumeTaps();
      app.hud.lang.hidden = app.hud.mute.hidden = true;
      app.hud.pause.hidden = false;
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
    testState() { return { night, nightLabel, growth: state.growth, hp: state.hp, kills: state.kills, elapsed: state.elapsed, outcome: forcedOutcome || state.outcome }; },
    testSetGrowth(value) { state.testSetGrowth(value); },
    testAddPest(where) { const pos = where === 'arrival' ? layout.anchor : lamp; pests.pests.push({ x: pos.x, y: pos.y, type: 'beetle', telegraph: 0, age: 0, dx: 0, dy: -1 }); },
    testSetGlowDisabled(value) { testGlowDisabled = value; },
    testInjectPest(x, y) { pests.pests.push({ x, y, type: 'beetle', telegraph: 0, age: 0, dx: 0, dy: -1 }); },
    testDisablePests() { pestsDisabled = true; pests.pests.length = 0; },
    forceOutcome(outcome) { if (['win', 'lose', 'dawn'].includes(outcome)) forcedOutcome = outcome; },
    consumeTaps() { return taps.splice(0); },
    onResize(next) { size = next; layout = getLayout(size.orientation); lamp.setViewport(size.w, size.h); },
    update(dt) { if (!paused && !ending) {
      dt = Math.max(0, Math.min(dt, tuning.sim.maxDt));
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
      clock += dt;
      const outcomeBefore = forcedOutcome || state.outcome;
      if (!outcomeBefore) { lamp.update(dt); state.update(dt); if (!pestsDisabled) pests.update(dt, lamp); }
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
      if (!firstBloomSeen && state.firstBloomed && !state.outcome) { firstBloomSeen = true; bloomBanner = tuning.bloom.bannerSec; app.audio.play('win'); }
      bloomBanner = Math.max(0, bloomBanner - dt);
      for (let i = effects.length - 1; i >= 0; i--) {
        effects[i].age += dt;
        if (effects[i].age >= tuning.effects.duration) effects.splice(i, 1);
      }
    } },
    draw(ctx, current) {
      drawArt(ctx, current.orientation === 'landscape' ? 'bg_landscape' : 'bg_portrait', 0, 0, current.w, current.h);
      plant.draw(ctx, layout);
      for (const pest of pests.pestsInLight(lamp)) {
        ctx.save();
        ctx.translate(pest.x, pest.y);
        ctx.rotate(Math.atan2(pest.dy, pest.dx) + Math.PI / 2);
        const side = tuning.pest.spriteSize;
        drawArt(ctx, `pest_${pest.type}`, -side / 2, -side / 2, side, side);
        ctx.restore();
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
      if (!state.outcome && !forcedOutcome) {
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
      for (const pest of pests.pests) {
        if (!(pest.attached > 0) || pests.isInLight(pest, lamp)) continue;
        const side = tuning.pest.spriteSize, wiggle = Math.sin(clock * 30) * 0.15;
        ctx.save(); ctx.translate(pest.x, pest.y); ctx.rotate(wiggle); ctx.globalAlpha = 0.85;
        drawArt(ctx, `pest_${pest.type}`, -side / 2, -side / 2, side, side); ctx.restore();
      }
      for (const pest of pests.pests) {
        if (!(pest.attached > 0)) continue;
        const left = pest.attached / pest.attachedFor;
        ctx.save(); ctx.strokeStyle = '#ef5b5b'; ctx.lineWidth = 5; ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.arc(pest.x, pest.y, tuning.pest.spriteSize * 0.62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke(); ctx.restore();
      }
      for (const pest of pests.pests) {
        if (pest.attached > 0 || !pests.eyesVisible(pest) || (pest.telegraph <= 0 && pests.isInLight(pest, lamp))) continue;
        ctx.fillStyle = '#ef5b5b';
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(pest.x + sign * tuning.pest.eyeSpacing / 2, pest.y, tuning.pest.eyeRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const effect of effects) {
        const progress = effect.age / tuning.effects.duration;
        ctx.save();
        ctx.globalAlpha = 1 - progress;
        if (effect.type === 'ripple') {
          ctx.strokeStyle = '#f7d27a'; ctx.lineWidth = tuning.effects.lineWidth;
          ctx.beginPath(); ctx.arc(effect.x, effect.y, tuning.effects.rippleRadius * progress, 0, Math.PI * 2); ctx.stroke();
        } else if (effect.type === 'fast') {
          ctx.strokeStyle = '#f18c70'; ctx.lineWidth = tuning.presentation.fastEdgeWidth;
          ctx.beginPath(); ctx.ellipse(effect.x, effect.y, tuning.lamp.radius * tuning.presentation.fastRingScale * progress, tuning.lamp.radius * progress, -Math.PI / 4, 0, Math.PI * 2); ctx.stroke();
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
      if (bloomBanner > 0) {
        const fade = Math.min(1, bloomBanner / 0.4, (tuning.bloom.bannerSec - bloomBanner) / 0.3);
        ctx.save(); ctx.globalAlpha = fade; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(12, 14, 22, 0.78)'; ctx.fillRect(40, 168, current.w - 80, 112);
        ctx.fillStyle = '#fff7e8'; ctx.font = 'bold 40px system-ui, sans-serif'; ctx.fillText(t('firstBloom'), current.w / 2, 214, current.w - 100);
        ctx.fillStyle = '#f7a36b'; ctx.font = 'bold 30px system-ui, sans-serif'; ctx.fillText(t('moreBugs'), current.w / 2, 260, current.w - 100);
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
    },
  };
  return scene;
}
