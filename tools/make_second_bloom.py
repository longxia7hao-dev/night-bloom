#!/usr/bin/env python3
"""Placeholder art for the two-flower night (until Codex draws the real plant_5 / plant_6).

plant_5 = plant_4 + a second bud on the left (green-to-pink tube from the arching left leaf)
plant_6 = plant_4 + a second, smaller flower on the left
The flower sprite comes from Codex's original bloom (before the tube was added), the bud
from plant_3. Usage: python3 tools/make_second_bloom.py <codex_plant_4.webp>
"""
import sys, pathlib, numpy as np
from PIL import Image, ImageDraw

root = pathlib.Path(__file__).resolve().parent.parent
web = root / 'assets/web'
codex4 = np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(float)
base4 = np.array(Image.open(web / 'plant_4.webp').convert('RGBA')).astype(float)
p3 = np.array(Image.open(web / 'plant_3.webp').convert('RGBA')).astype(float)
H, W = 768, 512
ys = np.arange(H)[:, None]

def over(top, bottom):
    ta, ba = top[..., 3:4] / 255, bottom[..., 3:4] / 255
    oa = ta + ba * (1 - ta)
    rgb = (top[..., :3] * ta + bottom[..., :3] * ba * (1 - ta)) / np.maximum(oa, 1e-6)
    return np.concatenate([rgb, oa * 255], axis=2)

def tube(P0, P1, P2, w0, w1, SS=4):
    P0, P1, P2 = map(np.array, (P0, P1, P2))
    bez = lambda t: (1 - t) ** 2 * P0 + 2 * (1 - t) * t * P1 + t ** 2 * P2
    green, pink, dark = np.array([118, 150, 72.]), np.array([176, 102, 124.]), np.array([58, 52, 40.])
    layer = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    for pass_ in ('outline', 'fill', 'hi'):
        for k in range(161):
            t = k / 160; p = bez(t) * SS; w = w0 + (w1 - w0) * t * t
            tt = min(1, max(0, (t - 0.25) / 0.55)); col = green * (1 - tt) + pink * tt
            if pass_ == 'outline': r, c = (w + 1) * SS, dark
            elif pass_ == 'fill': r, c = w * SS, col
            else:
                tan = bez(min(1, t + .01)) - bez(max(0, t - .01)); n = np.array([-tan[1], tan[0]]); n /= np.linalg.norm(n)
                p = p - n * w * .45 * SS; r, c = w * .28 * SS, np.minimum(255, col * 1.28)
            d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=tuple(int(v) for v in c) + (255,))
    return np.array(layer.resize((W, H), Image.LANCZOS)).astype(float)

def sprite(src, mask, box, anchor, dest, scale, flip):
    """Cut `mask` pixels inside box, scale about `anchor`, optionally mirror, place anchor at dest."""
    x0, y0, x1, y1 = box
    cut = src.copy(); cut[~mask] = 0
    im = Image.fromarray(np.clip(cut[y0:y1, x0:x1], 0, 255).astype(np.uint8))
    ax, ay = anchor[0] - x0, anchor[1] - y0
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT); ax = (x1 - x0) - ax
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    canvas.alpha_composite(im, (round(dest[0] - ax * scale), round(dest[1] - ay * scale)))
    return np.array(canvas).astype(float)

r, g, b, a = (codex4[..., i] for i in range(4))
flower_mask = (a > 10) & (r >= g - 4) & (ys < 336)
first_flower = base4.copy(); first_flower[~((base4[..., 3] > 10) & (base4[..., 0] >= base4[..., 1] - 4) & (ys < 336))] = 0

# second flower: mirrored, 62 %, base at the end of a tube from the arching left leaf
TUBE = ((132, 362), (112, 322), (118, 292))
flower2 = sprite(codex4, flower_mask, (190, 140, 480, 340), (330, 300), TUBE[2], 0.62, True)
p6 = over(flower2, over(tube(*TUBE, 3.4, 5.6), base4))
p6 = over(first_flower, p6)  # the first bloom stays in front where they overlap

# second bud: plant_3's hanging bud, mirrored, at the end of a shorter tube
r3, g3, b3, a3 = (p3[..., i] for i in range(4))
bud_mask = (a3 > 10) & (r3 > g3 + 10)
BUD_TUBE = ((132, 362), (118, 335), (112, 312))
bud = sprite(p3, bud_mask, (328, 300, 395, 390), (339, 313), BUD_TUBE[2], 1.0, True)
p5 = over(bud, over(tube(*BUD_TUBE, 3.0, 3.6), base4))

for name, img in (('plant_5', p5), ('plant_6', p6)):
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(web / f'{name}.webp', lossless=True)
print('wrote plant_5.webp, plant_6.webp')
