import { t, formatNight } from '../i18n.js';
import { writeSave } from '../save.js';
import { nextNight, NIGHT_COUNT } from '../game/nights.js';
import { drawArt } from '../art.js';

export function resultButton({ outcome, night }) {
  const target = nextNight(night, outcome);
  return outcome === 'win' && night < NIGHT_COUNT
    ? { key: 'nextNight', n: target, target }
    : { key: 'again', n: null, target };
}
export function endingActions() {
  return [{ key: 'restartFromNight1', night: 1 }, { key: 'replayNight7', night: NIGHT_COUNT }];
}
export function applyEndingAction(save, action) {
  return { ...save, night: action.night };
}
// Wrap a line to the given width (works for Chinese, which has no spaces, and English).
function wrapText(ctx, text, maxWidth) {
  const words = /\s/.test(text) ? text.split(/(\s+)/) : [...text];
  const lines = []; let line = '';
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line.trim()) { lines.push(line.trim()); line = word.trimStart(); }
    else line += word;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

export function createResultScene(app, result) {
  let button, secondary, isNew = false, nightLabel = null;
  const ending = result.outcome === 'win' && result.night === NIGHT_COUNT;
  const choice = resultButton(result);
  return {
    name: ending ? 'ending' : 'result',
    enter() {
      isNew = result.score > app.save.best;
      app.save = writeSave({ night: nextNight(result.night, result.outcome), ...(isNew ? { best: result.score } : {}) });
      app.hud.bottom.innerHTML = '';
      button = document.createElement('button'); button.className = 'btn';
      button.dataset.role = ending ? 'restart' : 'again';
      if (ending) {
        const actions = endingActions();
        const start = action => {
          app.save = writeSave(applyEndingAction(app.save, action));
          app.scenes.change(app.makePlay());
        };
        button.addEventListener('click', () => start(actions[0]));
        secondary = document.createElement('button'); secondary.className = 'btn secondary'; secondary.dataset.role = 'again';
        secondary.addEventListener('click', () => start(actions[1]));
      } else button.addEventListener('click', () => app.scenes.change(app.makePlay()));
      app.hud.bottom.appendChild(button);
      if (secondary) app.hud.bottom.appendChild(secondary);
      this.syncText();
    },
    syncText() {
      button.textContent = ending ? t(endingActions()[0].key) : choice.n === null ? t(choice.key) : formatNight(choice.n, choice.key);
      if (secondary) secondary.textContent = t(endingActions()[1].key);
    },
    leave() { app.hud.bottom.innerHTML = ''; },
    testState() { return { ...result, best: app.save.best, isNew, nightLabel, headline: t(ending ? 'endingHeadline' : result.outcome) }; },
    draw(ctx, { w, h }) {
      ctx.fillStyle = '#141821'; ctx.fillRect(0, 0, w, h); ctx.textAlign = 'center';
      if (ending) {
        ctx.fillStyle = '#f7d27a'; ctx.font = 'bold 38px system-ui, sans-serif';
        ctx.fillText(t('endingHeadline'), w / 2, h * 0.18, w - 50);
        ctx.fillStyle = '#fff'; ctx.font = '30px system-ui, sans-serif';
        ctx.fillText(t('endingLine'), w / 2, h * 0.24, w - 50);
        const plantHeight = h * 0.32, plantWidth = plantHeight * 2 / 3;
        drawArt(ctx, 'plant_6', w / 2 - plantWidth / 2, h * 0.27, plantWidth, plantHeight);
        ctx.font = '36px system-ui, sans-serif';
        ctx.fillText(`${t('score')}  ${result.score}`, w / 2, h * 0.65, w - 50);
        ctx.fillText(`${t('best')}  ${app.save.best}`, w / 2, h * 0.71, w - 50);
        if (isNew) { ctx.fillStyle = '#7ce0c3'; ctx.fillText(t('newBest'), w / 2, h * 0.77, w - 50); }
        return;
      }
      ctx.fillStyle = '#f7d27a'; ctx.font = `bold ${result.outcome === 'dawn' && w < h ? 48 : 58}px system-ui, sans-serif`; ctx.fillText(t(result.outcome), w / 2, h * 0.32, w - 50);
      ctx.fillStyle = '#fff'; ctx.font = '30px system-ui, sans-serif';
      const text = formatNight(result.night), textWidth = ctx.measureText(text).width;
      nightLabel = { text, rect: { x: w / 2 - textWidth / 2, y: h * 0.38 - 24, width: textWidth, height: 28 } };
      ctx.fillText(text, w / 2, h * 0.38);
      ctx.font = '36px system-ui, sans-serif'; ctx.fillText(`${t('score')}  ${result.score}`, w / 2, h * 0.44);
      ctx.fillText(`${t('best')}  ${app.save.best}`, w / 2, h * 0.51);
      if (isNew) { ctx.fillStyle = '#7ce0c3'; ctx.fillText(t('newBest'), w / 2, h * 0.58); }
      // Keep players curious: after a win, hint at what tomorrow night brings; after a loss, a tip.
      const teaser = result.outcome === 'win' && result.night < NIGHT_COUNT;
      const boxY = h * 0.63, boxH = h * 0.2;
      ctx.fillStyle = teaser ? 'rgba(124, 224, 195, 0.08)' : 'rgba(247, 210, 122, 0.08)';
      ctx.fillRect(40, boxY, w - 80, boxH);
      ctx.fillStyle = teaser ? '#7ce0c3' : '#f7d27a'; ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.fillText(teaser ? t('teaserTitle') : '💡', w / 2, boxY + 52);
      ctx.fillStyle = '#e6e9f0'; ctx.font = '30px system-ui, sans-serif';
      wrapText(ctx, t(teaser ? `teaser_${result.night + 1}` : 'tipLose'), w - 140).slice(0, 3)
        .forEach((line, i) => ctx.fillText(line, w / 2, boxY + 104 + i * 42));
    },
  };
}
