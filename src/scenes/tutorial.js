import { drawArt } from '../art.js';
import { t } from '../i18n.js';
import { tuning } from '../game/tuning.js';
import { createTutorial } from '../game/tutorial.js';
import { createPlant } from '../game/plant.js';
import { createDarkness } from '../game/darkness.js';
import { getLayout } from '../game/layout.js';
import { writeSave } from '../save.js';

export function createTutorialScene(app) {
  const demo = createTutorial(tuning), darkness = createDarkness();
  let plant = createPlant({ tuning, bounceScale: tuning.tutorial.bounceScale });
  let previousTime = 0, paused = document.hidden || !document.hasFocus();
  const stage = document.getElementById('stage');
  const hint = document.getElementById('steady-hint');
  let hintShown = false;
  function syncText() { document.getElementById('steady-hint-text').textContent = t('tutorialSteady'); document.getElementById('steady-hint-dismiss').textContent = t('steadyDismiss'); }
  function blockOutside(event) { if (!hint.hidden && !hint.contains(event.target)) { event.preventDefault(); event.stopImmediatePropagation(); } }
  function dismiss(event) { event.stopPropagation(); if (paused) return; hint.hidden = true; app.save = writeSave({ steadyHintSeen: true }); }
  function tap(event) {
    if (!hint.hidden) return;
    if (event.target.closest('button')) return;
    if (paused) return;
    if (demo.tap()) { app.save = writeSave({ tutorialSeen: true }); app.scenes.change(app.makePlay()); }
  }
  function pause() { paused = true; }
  function resume() { if (!document.hidden && document.hasFocus()) paused = false; }
  function visibility() { if (document.hidden) pause(); else resume(); }
  return {
    name: 'tutorial',
    syncText,
    enter() { syncText(); hint.addEventListener('pointerdown', dismiss); stage.addEventListener('pointerdown', blockOutside, true); stage.addEventListener('click', blockOutside, true); stage.addEventListener('pointerdown', tap); window.addEventListener('blur', pause); window.addEventListener('focus', resume); document.addEventListener('visibilitychange', visibility); },
    leave() { hint.hidden = true; hint.removeEventListener('pointerdown', dismiss); stage.removeEventListener('pointerdown', blockOutside, true); stage.removeEventListener('click', blockOutside, true); stage.removeEventListener('pointerdown', tap); window.removeEventListener('blur', pause); window.removeEventListener('focus', resume); document.removeEventListener('visibilitychange', visibility); },
    testState() { return { time: demo.time, waiting: demo.waiting, replays: demo.replays, caption: demo.caption, hint: demo.caption === 'tutorial2' ? t('tutorialSteady') : null }; },
    update(dt) {
      if (paused || !hint.hidden) return;
      demo.update(dt);
      if (!hintShown && demo.time >= tuning.tutorial.seg1End && !demo.waiting) { hintShown = true; hint.hidden = false; }
      if (demo.time < previousTime) plant = createPlant({ tuning, bounceScale: tuning.tutorial.bounceScale });
      previousTime = demo.time;
      plant.update(dt, demo.time >= tuning.tutorial.seg1End * 0.65 ? 20 : 0);
    },
    draw(ctx, size) {
      const { w, h, orientation } = size, layout = getLayout(orientation), a = layout.anchor;
      const time = demo.time, first = time < tuning.tutorial.seg1End;
      const progress = Math.max(0, Math.min(1, time / tuning.tutorial.seg1End));
      const bugX = w * 0.18 + Math.min(1, Math.max(0, (time - tuning.tutorial.seg1End) / (tuning.tutorial.seg2End - tuning.tutorial.seg1End))) * w * 0.2;
      const bugY = h * 0.45;
      const lightProgress = Math.max(0, Math.min(1, (time - tuning.tutorial.seg1End - 0.8) / 0.8));
      const lamp = first ? { x: a.x + (w * 0.15 - a.x) * progress, y: a.y + (h * 0.2 - a.y) * progress } : { x: w * 0.15 + (bugX - w * 0.15) * lightProgress, y: h * 0.2 + (bugY - h * 0.2) * lightProgress };
      drawArt(ctx, orientation === 'landscape' ? 'bg_landscape' : 'bg_portrait', 0, 0, w, h);
      plant.draw(ctx, layout);
      const swatted = time >= tuning.tutorial.seg2End - 0.4;
      const bugLit = Math.hypot(bugX - lamp.x, bugY - lamp.y) <= tuning.lamp.radius;
      if (!first && !swatted && bugLit) drawArt(ctx, 'pest_beetle', bugX - 40, bugY - 40, 80, 80);
      darkness.draw(ctx, size, lamp);
      if (first) {
        ctx.save();
        ctx.globalAlpha *= tuning.tutorial.unlitPlantAlpha;
        plant.draw(ctx, layout);
        ctx.restore();
      }
      if (!first && !swatted && !bugLit) { ctx.fillStyle = '#ef5b5b'; for (const x of [-5, 5]) { ctx.beginPath(); ctx.arc(bugX + x, bugY, 4, 0, Math.PI * 2); ctx.fill(); } }
      if (swatted) { ctx.fillStyle = '#efe6d6'; for (let i = 0; i < 6; i++) { const angle = i * Math.PI / 3; ctx.beginPath(); ctx.arc(bugX + Math.cos(angle) * 20, bugY + Math.sin(angle) * 20, 9, 0, Math.PI * 2); ctx.fill(); } }
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 30px system-ui, sans-serif';
      if (demo.caption) ctx.fillText(t(demo.caption), w / 2, h * 0.13, w - 40);
      ctx.font = '24px system-ui, sans-serif'; ctx.fillText(t(demo.waiting ? 'tutorialContinue' : 'tutorialSkip'), w / 2, h * 0.2, w - 40);
    },
  };
}
