import sys, numpy as np
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA'); A = np.array(im).astype(float)
SS = 4
P0, P1, P2 = np.array([349., 379.]), np.array([356., 322.]), np.array([326., 280.])
def bez(t): return (1-t)**2*P0 + 2*(1-t)*t*P1 + t**2*P2
green = np.array([118, 150, 72.]); pink = np.array([176, 102, 124.]); dark = np.array([58, 52, 40.])
layer = Image.new('RGBA', (512*SS, 768*SS), (0,0,0,0)); d = ImageDraw.Draw(layer)
N = 160
for pass_ in ('outline', 'fill', 'hi'):
    for k in range(N+1):
        t = k/N; p = bez(t)*SS
        w = (4.4 + 4.2*t*t)  # half-width in px
        tt = min(1, max(0, (t-0.25)/0.55))
        col = green*(1-tt) + pink*tt
        if pass_ == 'outline': r, c = (w+1.0)*SS, dark
        elif pass_ == 'fill': r, c = w*SS, col
        else:
            # small highlight offset to the upper-left
            tan = bez(min(1,t+0.01)) - bez(max(0,t-0.01)); nrm = np.array([-tan[1], tan[0]]); nrm /= np.linalg.norm(nrm)
            p = p + nrm*w*0.45*SS*(-1); r, c = w*0.28*SS, np.minimum(255, col*1.28)
        d.ellipse([p[0]-r, p[1]-r, p[0]+r, p[1]+r], fill=tuple(int(v) for v in c)+(255,))
tube = np.array(layer.resize((512, 768), Image.LANCZOS)).astype(float)
# composite tube over the plant
ta = tube[...,3:4]/255; base_a = A[...,3:4]/255
outa = ta + base_a*(1-ta)
rgb = (tube[...,:3]*ta + A[...,:3]*base_a*(1-ta)) / np.maximum(outa, 1e-6)
res = np.concatenate([rgb, outa*255], axis=2)
# keep the flower (whitish/pink/yellow, i.e. not green) on top of the tube
r, g, b, a = [A[...,i] for i in range(4)]
flower = (a > 10) & (r >= g - 4) & (np.arange(768)[:, None] < 336)
res[flower] = A[flower]
Image.fromarray(np.clip(res, 0, 255).astype(np.uint8)).save(out, lossless=True)
