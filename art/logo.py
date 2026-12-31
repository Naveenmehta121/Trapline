import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import potrace
src,out=sys.argv[1:3]
im=Image.open(src).convert('RGB').crop((200,180,1054,1080))
im=im.resize((im.width*2,im.height*2),Image.LANCZOS)
a=np.asarray(im).astype(float)
# the emblem ends above the word
split=(892-180)*2
E=a[:split]
d=255-E.min(axis=2)                       # distance from white
solid=d>28
lab,n=nd.label(solid);sz=nd.sum(solid,lab,range(1,n+1))
keep=np.isin(lab,1+np.flatnonzero(sz>400))
ys,xs=np.where(keep);print('emblem',xs.min(),ys.min(),xs.max(),ys.max(),'parts',int((sz>400).sum()))
# a white edge around the whole emblem keeps the navy readable on a dark page
R=16
dist=nd.distance_transform_edt(~keep)
near=nd.binary_fill_holes(dist<R*1.0)
closed=nd.binary_closing(np.pad(near,60),iterations=1)[60:-60,60:-60]
al=np.clip(R+.5-dist,0,1); al[nd.binary_fill_holes(dist<=R)]=1
rgba=np.dstack([np.where((dist>3)[...,None],255,E),al*255]).astype('uint8')
y0,y1,x0,x1=max(0,ys.min()-R-2),ys.max()+R+3,xs.min()-R-2,xs.max()+R+3
if y1>split:
    rgba=np.pad(rgba,((0,y1-split),(0,0),(0,0)))
mark=Image.fromarray(rgba[y0:y1,x0:x1]);mark.save(out+'/mark.png');print('mark',mark.size)
# the word as real shapes
W=a[split:]
red=(W[...,0]-W[...,2]>70)&(W[...,1]<150); dark=(W.max(axis=2)<150)&~red
def path(m,ox,oy):
    lab,n=nd.label(m);sz=nd.sum(m,lab,range(1,n+1));m=np.isin(lab,1+np.flatnonzero(sz>300))
    o=[]
    for c in potrace.Bitmap(~m).trace(turdsize=50,alphamax=1.0,opttolerance=0.4):
        f=lambda p:f'{(p.x-ox)/10:.1f} {(p.y-oy)/10:.1f}'
        s='M'+f(c.start_point)
        for g in c.segments: s+=('L'+f(g.c)+'L'+f(g.end_point)) if g.is_corner else ('C'+f(g.c1)+' '+f(g.c2)+' '+f(g.end_point))
        o.append(s+'z')
    return ''.join(o)
ys,xs=np.where(red|dark);ox,oy=xs.min(),ys.min();w,h=(xs.max()-ox)/10,(ys.max()-oy)/10
p1,p2=path(red,ox,oy),path(dark,ox,oy)
print('word',w,h,len(p1),len(p2));open(out+'/word.txt','w').write(f'{w:.1f} {h:.1f}\n{p1}\n{p2}\n')
open(out+'/word.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><path fill="#e4003a" d="{p1}"/><path fill="#f2f2ee" d="{p2}"/></svg>')
