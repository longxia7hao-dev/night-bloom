// Bug types, tools and the seven-night plan (2026-11-29, 睿哥: more bug types, skills, challenge, anticipation).
// Everything here is data; pests.js / tools.js / play.js read it.

// hp: swats needed. attachSec: time on the leaves before the bite. bite: HP lost per bite.
// art: sprite name (assets/web/<art>.webp, drawn facing up, rotated to the heading). Optional animated strips
//      <art>_move / <art>_jump / <art>_chew are played automatically when they exist in art-manifest.js.
// fallback: what to draw until the art exists ('art:<name>' another sprite, an emoji, or a built-in shape).
// motion: procedural micro-animation used on top (crawl, flutter, slither, scurry, hop, inch, float).
export const BUG_TYPES = {
  beetle: { speed: 48, hp: 1, attachSec: 2.2, bite: 1, size: 80, points: 10, art: 'pest_beetle', motion: 'crawl', avoidLight: true },
  moth: { speed: 78, hp: 1, attachSec: 2.2, bite: 1, size: 80, points: 10, art: 'pest_moth', motion: 'flutter', snake: true, likesLight: true },
  snail: { speed: 24, hp: 2, attachSec: 3.2, bite: 1, size: 74, points: 25, art: 'pest_snail', fallback: '🐌', motion: 'slither', knockback: 90 },
  aphid: { speed: 92, hp: 1, attachSec: 1.6, bite: 1, size: 34, points: 4, art: 'pest_aphid', fallback: 'aphid', motion: 'scurry', swarm: 4 },
  hopper: { speed: 0, hp: 1, attachSec: 2.0, bite: 1, size: 70, points: 15, art: 'pest_hopper', fallback: '🦗', motion: 'hop', hop: { rest: 1.3, time: 0.28, distance: 170 } },
  caterpillar: { speed: 32, hp: 1, attachSec: 1.1, bite: 1, size: 72, points: 20, art: 'pest_caterpillar', fallback: '🐛', motion: 'inch' },
  boss: { speed: 58, hp: 4, attachSec: 3.5, bite: 2, size: 150, points: 120, art: 'pest_boss', fallback: 'art:pest_moth', motion: 'flutter', snake: true, knockback: 140, boss: true },
  firefly: { speed: 120, hp: 1, size: 40, points: 0, art: 'pest_firefly', fallback: 'firefly', motion: 'float', friendly: true },
};

export const TOOLS = {
  spray: { icon: '🧴', radiusMul: 1.6, bossDamage: 2 },
  mine: { icon: '💣', radius: 48, armSec: 0.5, bossDamage: 2 },
  gecko: { icon: '🦎', speed: 300, meals: 4, lifeSec: 12, bossDamage: 2 },
};

// Per night: which bugs spawn (weights), which tools you get (charges), extra events.
// `intro` keys name what is new tonight (shown on the night card); `teaser` is the hint shown after the previous night.
export const NIGHT_PLAN = [
  { bugs: { beetle: 3, moth: 2 }, tools: { spray: 1 }, intro: ['tool:spray'] },
  { bugs: { beetle: 3, moth: 2, snail: 2 }, tools: { spray: 2 }, intro: ['bug:snail'] },
  { bugs: { beetle: 3, moth: 2, snail: 1, aphid: 2 }, tools: { spray: 2, mine: 2 }, intro: ['bug:aphid', 'tool:mine'] },
  { bugs: { beetle: 2, moth: 2, snail: 1, aphid: 2, hopper: 2 }, tools: { spray: 2, mine: 3 }, firefly: true, intro: ['bug:hopper', 'bonus:firefly'] },
  { bugs: { beetle: 2, moth: 2, snail: 1, aphid: 2, hopper: 2, caterpillar: 2 }, tools: { spray: 2, mine: 3, gecko: 1 }, firefly: true, intro: ['bug:caterpillar', 'tool:gecko'] },
  { bugs: { beetle: 2, moth: 2, snail: 2, aphid: 2, hopper: 2, caterpillar: 2 }, tools: { spray: 3, mine: 3, gecko: 1 }, firefly: true, boss: ['firstBloom'], intro: ['bug:boss'] },
  { bugs: { beetle: 2, moth: 2, snail: 2, aphid: 3, hopper: 2, caterpillar: 3 }, tools: { spray: 3, mine: 3, gecko: 2 }, firefly: true, boss: ['start', 'firstBloom'], intro: ['event:finale'] },
];

export function nightPlan(night) {
  return NIGHT_PLAN[Math.max(1, Math.min(NIGHT_PLAN.length, night)) - 1];
}

export const COMBO_REWARD = 6; // every N-hit combo grants one spray
export const FIREFLY_EVERY = 22; // seconds between firefly visits (nights with firefly: true)
