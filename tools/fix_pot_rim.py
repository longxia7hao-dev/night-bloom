import sys, numpy as np
from PIL import Image

def binary_dilation(m,iterations=1):
    for _ in range(iterations):
        n=m.copy()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)): n|=np.roll(np.roll(m,dy,0),dx,1)
        m=n
    return m
SRC=sys.argv[1]; OUT=sys.argv[2]
X0,X1,Y0,Y1=166,351,452,509   # patch box (inclusive-exclusive)
XL,XR=162,354                 # clean reference columns
def top(a,x):
    ys=np.where(a[:,x,3]>128)[0]; return ys[0] if len(ys) else None
# fit outer-rim top ellipse on clean pot_0 (pot is identical across stages)
ref=np.array(Image.open(SRC+'/plant_0.webp').convert('RGBA')).astype(float)
pts=[(x,top(ref,x)) for x in list(range(118,X0-1))+list(range(X1+2,395))]
pts=np.array(pts,float)
def res(p):
    cx,cy,ax,by=p
    t=np.clip(1-((pts[:,0]-cx)/ax)**2,1e-9,None)
    return cy-by*np.sqrt(t)-pts[:,1]
best=None
for cx in np.arange(252,262,0.5):
  for ax in np.arange(140,170,1):
    for by in np.arange(30,90,1):
      t=np.clip(1-((pts[:,0]-cx)/ax)**2,1e-9,None); s_=np.sqrt(t)
      cy=np.mean(pts[:,1]+by*s_); e=np.sum((cy-by*s_-pts[:,1])**2)
      if best is None or e<best[0]: best=(e,(cx,cy,ax,by))
p=np.array(best[1])
cx,cy,ax,by=p
ytop=lambda x: cy-by*np.sqrt(max(1e-9,1-((x-cx)/ax)**2))
print('ellipse',np.round(p,2),'rms',np.sqrt(np.mean(res(p)**2)).round(2))
for i in range(5):
    im=np.array(Image.open(f'{SRC}/plant_{i}.webp').convert('RGBA')).astype(float)
    r,g,b,al=[im[...,k] for k in range(4)]
    if i==4:
        Image.fromarray(im.astype(np.uint8)).save(f'{OUT}/plant_{i}.webp',lossless=True); continue
    green=(g>r+12)&(g>b)&(g>80)&(al>40)
    keep=green|(binary_dilation(green,iterations=3)&(g>=r-4)&(al>40))
    out=im.copy()
    pm=ref.copy(); pm[...,:3]*=pm[...,3:4]/255  # premultiplied, clean pot_0 reference
    for x in range(X0,X1):
        xr=XL if x<cx else XR
        d=ytop(x)-ytop(xr)
        for y in range(Y0,Y1):
            if keep[y,x]: continue
            if i==3 and not (r[y,x]>g[y,x]+8 and al[y,x]>200): continue
            sy=y-d; y0=int(np.floor(sy)); f=sy-y0
            v=pm[y0,xr]*(1-f)+pm[y0+1,xr]*f
            a=v[3]
            if i==3 and a<200: continue
            out[y,x,:3]=v[:3]*255/a if a>0 else 0
            out[y,x,3]=a
    Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save(f'{OUT}/plant_{i}.webp',lossless=True)
