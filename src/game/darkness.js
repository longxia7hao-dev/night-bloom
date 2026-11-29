import { tuning } from './tuning.js';

export const darknessAlpha = 0.88;

export function createDarkness() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  return {
    draw(target, size, lamp, lightStrength = 1) {
      const width = Math.round(size.w * size.dpr);
      const height = Math.round(size.h * size.dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.fillStyle = `rgba(0,0,0,${darknessAlpha})`;
      ctx.fillRect(0, 0, size.w, size.h);
      ctx.globalCompositeOperation = 'destination-out';
      const outerRadius = tuning.lamp.radius * 1.15;
      const gradient = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, outerRadius);
      gradient.addColorStop(0, `rgba(0,0,0,${lightStrength})`);
      gradient.addColorStop(0.87, `rgba(0,0,0,${lightStrength})`);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(lamp.x - outerRadius, lamp.y - outerRadius,
        outerRadius * 2, outerRadius * 2);
      target.drawImage(canvas, 0, 0, size.w, size.h);
    },
  };
}
