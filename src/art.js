import { artManifest } from "./art-manifest.js";

// Bump when any file in assets/web changes, so phones do not keep the old picture.
const ART_VERSION = "5e3334d62b";
const images = new Map();
const warned = new Set();
let loading;
const colors = {
  bg_landscape: "#343d58", bg_portrait: "#514367",
  plant_0: "#71925a", plant_1: "#619b60", plant_2: "#4ba66b",
  plant_3: "#368b69", plant_4: "#287459", plant_5: "#287459", plant_6: "#287459",
  pest_beetle: "#a65d4e", pest_moth: "#9a7ab0",
  icon_leaf: "#70b85c", icon_lamp: "#d6a84c",
};

function warnMissing(filename) {
  if (warned.has(filename)) return;
  warned.add(filename);
  console.warn(`Missing art: ${filename}`);
}

function loadEntry(name, entry) {
  if (!entry.available) {
    warnMissing(entry.filename);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => { images.set(name, image); resolve(); };
    image.onerror = () => { warnMissing(entry.filename); resolve(); };
    image.src = `assets/web/${entry.filename}?v=${ART_VERSION}`;
  });
}

// Idempotent: repeated callers share the same load and warning set.
export function loadArt() {
  if (!loading) {
    loading = Promise.all(Object.entries(artManifest).map(([name, entry]) =>
      Promise.resolve().then(() => loadEntry(name, entry)).catch(() => { warnMissing(entry.filename); })
    )).then(() => undefined);
  }
  return loading;
}

export function artLoadStatus() {
  return Object.fromEntries(Object.entries(artManifest).map(([name, entry]) =>
    [name, { available: entry.available, naturalWidth: images.get(name)?.naturalWidth ?? 0 }]));
}

export function artInfo(name) {
  return artManifest[name] ?? null;
}

export function getArt(name) {
  return images.get(name) ?? null;
}

export function drawArt(ctx, name, x, y, w, h, opts = {}) {
  const entry = artManifest[name];
  if (!entry) return;
  const image = getArt(name);
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  if (image) {
    // Sprite strips: `frames` square frames laid out left to right; opts.frame picks one.
    const frames = entry.frames ?? 1;
    if (frames > 1) {
      const fw = image.naturalWidth / frames, f = ((Math.floor(opts.frame ?? 0) % frames) + frames) % frames;
      ctx.drawImage(image, f * fw, 0, fw, image.naturalHeight, x, y, w, h);
    } else ctx.drawImage(image, x, y, w, h);
  } else {
    const stage = /^plant_([0-6])$/.exec(name);
    const fraction = stage ? Math.min(1, 0.35 + Number(stage[1]) * 0.11) : 1;
    const blockHeight = h * fraction;
    ctx.fillStyle = colors[name];
    ctx.fillRect(x, y + h - blockHeight, w, blockHeight);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${Math.max(8, Math.min(20, w / 10, blockHeight / 4))}px sans-serif`;
    ctx.fillText(entry.filename, x + w / 2, y + h - blockHeight / 2, Math.max(0, w - 4));
  }
  ctx.restore();
}
