import { LOGICAL } from '../config.js';

export function createLamp({ tuning, x, y, width = LOGICAL.landscape.w, height = LOGICAL.landscape.h }) {
  let targetX = x, targetY = y, speed = 0;
  const clamp = (value, max) => Math.max(0, Math.min(max, value));
  const lamp = {
    get speed() { return speed; },
    isSteady() { return speed <= tuning.swat.maxLampSpeed; },
    get x() { return x; },
    get y() { return y; },
    setViewport(w, h) {
      width = w; height = h;
      x = clamp(x, width); y = clamp(y, height);
      targetX = clamp(targetX, width); targetY = clamp(targetY, height);
    },
    setTarget(nextX, nextY, pointerType) {
      targetX = clamp(nextX, width);
      targetY = clamp(nextY - (pointerType === 'touch' ? tuning.lamp.touchOffsetY : 0), height);
    },
    release() { targetX = x; targetY = y; },
    update(dt) {
      dt = Math.max(0, Math.min(dt, tuning.sim.maxDt));
      const dx = targetX - x, dy = targetY - y;
      const distance = Math.hypot(dx, dy);
      if (!dt) return;
      const fraction = distance ? Math.min(1, tuning.lamp.maxSpeed * dt / distance) : 0;
      const actualSpeed = distance * fraction / dt;
      speed += (actualSpeed - speed) * (1 - Math.exp(-dt / tuning.swat.speedSmoothing));
      if (speed < Number.EPSILON) speed = 0;
      x += dx * fraction; y += dy * fraction;
    },
    isOnPlant(anchor) { return Math.hypot(x - anchor.x, y - anchor.y) < tuning.lamp.plantRadius; },
  };
  lamp.setViewport(width, height);
  return lamp;
}
