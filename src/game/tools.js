import { BUG_TYPES, TOOLS } from './roster.js';

// Player tools for one night: spray (instant area kill at the lamp), mines (placed at the lamp, kill the
// first bug that steps on them) and geckos (walk in, hunt bugs on their own, then leave).
// Pure logic; play.js draws them. `onKill(pest, by)` is called for every bug a tool kills.
export function createTools({ plan, bugs, tuning, getLayout, rng = Math.random, onKill = () => {}, onEvent = () => {} }) {
  const charges = { ...plan.tools };
  const unlocked = Object.keys(plan.tools);
  const mines = [], geckos = [];
  const hostile = p => !BUG_TYPES[p.type]?.friendly && p.telegraph <= 0;
  const isBoss = p => Boolean(BUG_TYPES[p.type]?.boss);

  // Tools deal heavy damage to the boss instead of one-shotting it.
  function strike(p, kind) {
    const damage = isBoss(p) ? TOOLS[kind].bossDamage : p.hp;
    const outcome = bugs.hit(p, damage);
    if (outcome === 'killed') onKill(p, kind);
    return outcome;
  }

  function use(kind, lamp) {
    if (!(charges[kind] > 0)) return null;
    charges[kind] -= 1;
    if (kind === 'spray') {
      const radius = tuning.lamp.radius * TOOLS.spray.radiusMul;
      const caught = bugs.pests.filter(p => hostile(p) && Math.hypot(p.x - lamp.x, p.y - lamp.y) <= radius);
      for (const p of caught) strike(p, 'spray');
      onEvent({ type: 'spray', x: lamp.x, y: lamp.y, radius, count: caught.length });
    } else if (kind === 'mine') {
      mines.push({ x: lamp.x, y: lamp.y, arm: TOOLS.mine.armSec, age: 0 });
      onEvent({ type: 'minePlaced', x: lamp.x, y: lamp.y });
    } else if (kind === 'gecko') {
      const { width, height } = getLayout();
      const fromLeft = lamp.x > width / 2;
      geckos.push({ x: fromLeft ? -30 : width + 30, y: height * 0.78, meals: TOOLS.gecko.meals, life: TOOLS.gecko.lifeSec, leaving: false, dx: fromLeft ? 1 : -1, dy: 0, chew: 0 });
      onEvent({ type: 'gecko' });
    }
    return kind;
  }

  function update(dt) {
    for (let i = mines.length - 1; i >= 0; i--) {
      const m = mines[i];
      m.age += dt; m.arm = Math.max(0, m.arm - dt);
      if (m.arm > 0) continue;
      const victim = bugs.pests.find(p => hostile(p) && !(p.air > 0) && Math.hypot(p.x - m.x, p.y - m.y) <= TOOLS.mine.radius + (BUG_TYPES[p.type].size ?? 60) * 0.3);
      if (victim) { strike(victim, 'mine'); mines.splice(i, 1); onEvent({ type: 'boom', x: m.x, y: m.y }); }
    }
    const { width, height } = getLayout();
    for (let i = geckos.length - 1; i >= 0; i--) {
      const g = geckos[i];
      g.life -= dt; g.chew = Math.max(0, g.chew - dt);
      if (g.life <= 0 || g.meals <= 0) g.leaving = true;
      let tx, ty;
      if (g.leaving) {
        tx = g.x < width / 2 ? -80 : width + 80; ty = g.y;
        if (g.x < -60 || g.x > width + 60) { geckos.splice(i, 1); continue; }
      } else {
        let best = null, bestD = Infinity;
        for (const p of bugs.pests) {
          if (!hostile(p)) continue;
          const d = Math.hypot(p.x - g.x, p.y - g.y);
          if (d < bestD) { best = p; bestD = d; }
        }
        if (!best) { tx = width / 2 + Math.sin(g.life) * width * 0.3; ty = height * 0.7; }
        else {
          tx = best.x; ty = best.y;
          if (bestD < 34 && g.chew === 0) {
            strike(best, 'gecko'); g.meals -= isBoss(best) ? g.meals : 1; g.chew = 0.35;
            onEvent({ type: 'chomp', x: best.x, y: best.y });
            continue;
          }
        }
      }
      const d = Math.hypot(tx - g.x, ty - g.y) || 1;
      const step = Math.min(d, TOOLS.gecko.speed * dt * (g.chew > 0 ? 0.2 : 1));
      g.dx = (tx - g.x) / d; g.dy = (ty - g.y) / d;
      g.x += g.dx * step; g.y += g.dy * step;
    }
  }

  function grant(kind, n = 1) { if (unlocked.includes(kind)) charges[kind] = (charges[kind] ?? 0) + n; return unlocked.includes(kind); }
  function grantRandom() { const kind = unlocked[Math.floor(rng() * unlocked.length)]; grant(kind); return kind; }

  return { charges, unlocked, mines, geckos, use, update, grant, grantRandom };
}
