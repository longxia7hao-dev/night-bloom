// Simulation has no browser dependencies; rng and damage effects are injectable.
export function createPests({ tuning, state, getLayout, rng = Math.random, onArrival = () => {} }) {
  const pests = [];
  let spawnTimer = 0;
  const unit = (x, y) => { const length = Math.hypot(x, y); return length ? { x: x / length, y: y / length } : { x: 0, y: 0 }; };
  const inLight = (p, lamp, radius = tuning.lamp.radius) => Math.hypot(p.x - lamp.x, p.y - lamp.y) <= radius;
  function spawn() {
    const { width, height, anchor } = getLayout();
    const edge = Math.floor(rng() * 4);
    let x, y;
    if (edge === 0) {
      // The arrival radius defines the horizontal exclusion band above the plant.
      const left = Math.max(0, anchor.x - tuning.pest.arriveRadius);
      const right = Math.min(width, anchor.x + tuning.pest.arriveRadius);
      const position = rng() * (left + width - right);
      x = position < left ? position : right + position - left; y = 0;
    } else if (edge === 1) { x = width; y = rng() * height; }
    else if (edge === 2) { x = rng() * width; y = height; }
    else { x = 0; y = rng() * height; }
    const type = state.elapsed >= tuning.moth.unlockSec && rng() < tuning.moth.mixWeight ? 'moth' : 'beetle';
    pests.push({ x, y, type, telegraph: tuning.pest.telegraphSec, age: 0, dx: 0, dy: -1, leafSlot: rng() * 2 - 1, attached: 0 });
  }
  function update(dt, lamp) {
    if (state.paused || state.outcome) return;
    dt = Math.max(0, Math.min(dt, tuning.sim.maxDt));
    spawnTimer += dt;
    if (spawnTimer >= state.spawnInterval()) {
      if (pests.length < (state.maxAlive ? state.maxAlive() : tuning.spawn.maxAlive)) { spawn(); spawnTimer = 0; }
      else spawnTimer = state.spawnInterval();
    }
    const { leafTarget } = getLayout();
    for (let i = pests.length - 1; i >= 0; i--) {
      const p = pests[i];
      if (p.telegraph > 0) { p.telegraph = Math.max(0, p.telegraph - dt); continue; }
      p.age += dt;
      // Clinging to the leaves: the player still has attachSec to swat it before it bites.
      if (p.attached > 0) {
        p.attached = Math.max(0, p.attached - dt);
        if (p.attached === 0) {
          pests.splice(i, 1); state.damage(); onArrival(p);
          if (state.outcome) break;
        }
        continue;
      }
      // Pests head for the foliage, not the pot: crawling over the pot is harmless.
      const target = leafTarget(p.leafSlot ?? 0);
      const toward = unit(target.x - p.x, target.y - p.y);
      let dx = toward.x, dy = toward.y;
      let speed = tuning[p.type].speed;
      if (p.type === 'beetle' && inLight(p, lamp)) {
        speed *= tuning.beetle.litSpeedMul;
        const away = unit(p.x - lamp.x, p.y - lamp.y);
        dx += away.x * tuning.beetle.lightAversion; dy += away.y * tuning.beetle.lightAversion;
      } else if (p.type === 'moth') {
        const snake = Math.sin(p.age * Math.PI * 2 * tuning.moth.snakeFrequency) * tuning.moth.snakeStrength;
        dx -= toward.y * snake; dy += toward.x * snake;
        if (inLight(p, lamp, tuning.lamp.radius * tuning.moth.lightRangeMul)) {
          const light = unit(lamp.x - p.x, lamp.y - p.y);
          dx = dx * (1 - tuning.moth.lightBias) + light.x * tuning.moth.lightBias;
          dy = dy * (1 - tuning.moth.lightBias) + light.y * tuning.moth.lightBias;
        }
      }
      const direction = unit(dx, dy);
      p.dx = direction.x; p.dy = direction.y;
      p.x += direction.x * speed * dt; p.y += direction.y * speed * dt;
      if (Math.hypot(p.x - target.x, p.y - target.y) < tuning.pest.attachRadius) {
        p.x = target.x; p.y = target.y; p.attached = tuning.pest.attachSec; p.attachedFor = tuning.pest.attachSec;
      }
    }
  }
  return { pests, update, pestsInLight: lamp => pests.filter(p => p.telegraph <= 0 && inLight(p, lamp)), isInLight: inLight,
    eyesVisible: p => p.telegraph <= 0 || Math.floor((tuning.pest.telegraphSec - p.telegraph) * tuning.pest.flashHz * 2) % 2 === 0 };
}
