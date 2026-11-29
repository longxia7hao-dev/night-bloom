import { BUG_TYPES, FIREFLY_EVERY } from './roster.js';

// Simulation has no browser dependencies; rng and damage effects are injectable.
// `plan` is the night's entry from roster.js NIGHT_PLAN (which bug types spawn, fireflies).
export function createPests({ tuning, state, getLayout, plan = { bugs: { beetle: 1, moth: 1 } }, rng = Math.random, onArrival = () => {}, onEscape = () => {} }) {
  const pests = [];
  let spawnTimer = 0, fireflyTimer = FIREFLY_EVERY * 0.6;
  const unit = (x, y) => { const length = Math.hypot(x, y); return length ? { x: x / length, y: y / length } : { x: 0, y: 0 }; };
  const inLight = (p, lamp, radius = tuning.lamp.radius) => Math.hypot(p.x - lamp.x, p.y - lamp.y) <= radius;
  const info = p => BUG_TYPES[p.type] ?? BUG_TYPES.beetle;

  function pickType() {
    let entries = Object.entries(plan.bugs);
    // Moths keep their original late arrival on every night.
    if (state.elapsed < tuning.moth.unlockSec) entries = entries.filter(([type]) => type !== 'moth');
    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    let roll = rng() * total;
    for (const [type, weight] of entries) { if ((roll -= weight) < 0) return type; }
    return entries[0]?.[0] ?? 'beetle';
  }
  function edgePoint() {
    const { width, height, anchor } = getLayout();
    const edge = Math.floor(rng() * 4);
    if (edge === 0) {
      // The arrival radius defines the horizontal exclusion band above the plant.
      const left = Math.max(0, anchor.x - tuning.pest.arriveRadius);
      const right = Math.min(width, anchor.x + tuning.pest.arriveRadius);
      const position = rng() * (left + width - right);
      return { x: position < left ? position : right + position - left, y: 0 };
    }
    if (edge === 1) return { x: width, y: rng() * height };
    if (edge === 2) return { x: rng() * width, y: height };
    return { x: 0, y: rng() * height };
  }
  function make(type, x, y, extra = {}) {
    const t = BUG_TYPES[type];
    const p = { x, y, type, telegraph: tuning.pest.telegraphSec, age: 0, dx: 0, dy: -1, leafSlot: rng() * 2 - 1,
      attached: 0, hp: t.hp, maxHp: t.hp, hurt: 0, ...extra };
    if (t.hop) { p.rest = t.hop.rest * (0.5 + rng() * 0.5); p.air = 0; }
    pests.push(p);
    return p;
  }
  function spawn() {
    const type = pickType();
    const { x, y } = edgePoint();
    if (type === 'aphid') {
      // A swarm arrives together; one well-placed swat can clear it.
      for (let i = 0; i < BUG_TYPES.aphid.swarm; i++) make('aphid', x + (rng() - 0.5) * 70, y + (rng() - 0.5) * 70, { leafSlot: rng() * 2 - 1 });
    } else make(type, x, y);
  }
  function spawnBoss() {
    const { width } = getLayout();
    return make('boss', width * (0.2 + rng() * 0.6), 0, { telegraph: tuning.pest.telegraphSec * 1.5 });
  }
  function spawnFirefly() {
    const { width, height } = getLayout();
    const fromLeft = rng() < 0.5;
    return make('firefly', fromLeft ? -20 : width + 20, height * (0.15 + rng() * 0.35), { telegraph: 0, dir: fromLeft ? 1 : -1, baseY: 0 });
  }
  function remove(p) { const i = pests.indexOf(p); if (i >= 0) pests.splice(i, 1); }
  // Damage a bug. Returns 'killed', 'hurt' (survived, knocked back off the leaves) or null.
  function hit(p, damage = 1) {
    if (!pests.includes(p)) return null;
    p.hp -= damage;
    if (p.hp <= 0) { remove(p); return 'killed'; }
    p.hurt = 0.35;
    const kb = info(p).knockback ?? 80;
    const { anchor } = getLayout();
    const away = unit(p.x - anchor.x, p.y - anchor.y);
    p.attached = 0; p.x += away.x * kb; p.y += away.y * kb;
    return 'hurt';
  }

  function update(dt, lamp) {
    if (state.paused || state.outcome) return;
    dt = Math.max(0, Math.min(dt, tuning.sim.maxDt));
    spawnTimer += dt;
    const hostile = pests.filter(p => !info(p).friendly).length;
    if (spawnTimer >= state.spawnInterval()) {
      if (hostile < (state.maxAlive ? state.maxAlive() : tuning.spawn.maxAlive)) { spawn(); spawnTimer = 0; }
      else spawnTimer = state.spawnInterval();
    }
    if (plan.firefly) {
      fireflyTimer -= dt;
      if (fireflyTimer <= 0) { fireflyTimer = FIREFLY_EVERY * (0.8 + rng() * 0.4); spawnFirefly(); }
    }
    const { leafTarget, width } = getLayout();
    for (let i = pests.length - 1; i >= 0; i--) {
      const p = pests[i];
      const t = info(p);
      p.hurt = Math.max(0, (p.hurt ?? 0) - dt);
      if (p.telegraph > 0) { p.telegraph = Math.max(0, p.telegraph - dt); continue; }
      p.age += dt;
      if (t.friendly) {
        // Fireflies drift across and leave; they never go for the plant.
        p.dir = p.dir ?? 1;
        p.x += p.dir * t.speed * dt;
        p.y += Math.sin(p.age * 3) * 40 * dt;
        p.dx = p.dir; p.dy = 0;
        if (p.x < -40 || p.x > width + 40) { pests.splice(i, 1); onEscape(p); }
        continue;
      }
      // Clinging to the leaves: the player still has attachSec to swat it before it bites.
      if (p.attached > 0) {
        p.attached = Math.max(0, p.attached - dt);
        if (p.attached === 0) {
          pests.splice(i, 1); state.damage(t.bite); onArrival(p);
          if (state.outcome) break;
        }
        continue;
      }
      // Pests head for the foliage, not the pot: crawling over the pot is harmless.
      const target = leafTarget(p.leafSlot ?? 0);
      const toward = unit(target.x - p.x, target.y - p.y);
      let dx = toward.x, dy = toward.y;
      let speed = t.speed;
      if (t.hop) {
        // Hoppers sit still, then leap. They can only be swatted while sitting.
        if (p.air > 0) { p.air = Math.max(0, p.air - dt); speed = t.hop.distance / t.hop.time; if (p.air === 0) p.rest = t.hop.rest; }
        else { p.rest -= dt; speed = 0; if (p.rest <= 0) p.air = t.hop.time; }
      }
      if (t.avoidLight && inLight(p, lamp)) {
        speed *= tuning.beetle.litSpeedMul;
        const away = unit(p.x - lamp.x, p.y - lamp.y);
        dx += away.x * tuning.beetle.lightAversion; dy += away.y * tuning.beetle.lightAversion;
      } else if (t.snake) {
        const snake = Math.sin(p.age * Math.PI * 2 * tuning.moth.snakeFrequency) * tuning.moth.snakeStrength;
        dx -= toward.y * snake; dy += toward.x * snake;
        if (t.likesLight && inLight(p, lamp, tuning.lamp.radius * tuning.moth.lightRangeMul)) {
          const light = unit(lamp.x - p.x, lamp.y - p.y);
          dx = dx * (1 - tuning.moth.lightBias) + light.x * tuning.moth.lightBias;
          dy = dy * (1 - tuning.moth.lightBias) + light.y * tuning.moth.lightBias;
        }
      }
      const direction = unit(dx, dy);
      if (speed > 0) { p.dx = direction.x; p.dy = direction.y; }
      const step = Math.min(speed * dt, Math.hypot(target.x - p.x, target.y - p.y));
      p.x += direction.x * step; p.y += direction.y * step;
      if (Math.hypot(p.x - target.x, p.y - target.y) < tuning.pest.attachRadius) {
        p.x = target.x; p.y = target.y; p.air = 0;
        p.attached = t.attachSec; p.attachedFor = t.attachSec;
      }
    }
  }
  const swattable = p => p.telegraph <= 0 && !(p.air > 0);
  return { pests, update, hit, remove, spawnBoss, spawnFirefly, info, swattable,
    pestsInLight: lamp => pests.filter(p => p.telegraph <= 0 && inLight(p, lamp)), isInLight: inLight,
    eyesVisible: p => p.telegraph <= 0 || Math.floor((tuning.pest.telegraphSec - p.telegraph) * tuning.pest.flashHz * 2) % 2 === 0 };
}
