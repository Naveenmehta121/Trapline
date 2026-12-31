import sys, os, math; sys.path.insert(0, os.path.dirname(__file__)); from pieces import *
import time
size, spp, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]; which = sys.argv[4] if len(sys.argv) > 4 else 'wK wQ wR wB wN wP bK bQ bR bB bN bP'
SC = dict(P=1.20, N=1.40, B=1.42, R=1.28, Q=1.52, K=1.66); HT = dict(P=.838, N=1.225, B=1.158, R=.955, Q=1.257, K=1.44)
for t in which.split():
    t0 = time.time(); reset(); M = mats(); side, k = 'w', t[1]; M['w'] = M['brass'] = mat('gold', (.90, .60, .24), .17, metal=1)
    e = piece(k, side, M, yaw=math.radians({'N': 14, 'K': 0, 'B': 24}.get(k, 0)))
    wide = dict(K=1.16, Q=1.15, B=1.15, P=1.06).get(k, 1); e.scale = (wide, wide, 1)
    el = math.radians(16); D = 6; low = -.36*wide*math.sin(el); mid = (low+.455*SC[k])/math.cos(el)
    camera((0, -D*math.cos(el), mid+D*math.sin(el)), (0, 0, mid), ortho=SC[k])
    dark = side == 'b'
    world((.55, .6, .66) if dark else (.80, .84, .90), .35 if dark else .42)
    area((-2.6, -2.6, 3.4), (0, 0, .6), 2.0, 190 if dark else 185, (1, .97, .92))
    area((2.9, -.6, 1.6), (0, 0, .6), .7, 110 if dark else 30, (.78, .9, 1), 2.6)
    area((-2.8, 1.2, 1.2), (0, 0, .6), .6, 95 if dark else 26, (1, .9, .78), 2.4)
    area((0, 2.6, 3.2), (0, 0, .8), 1.6, 130 if dark else 60)
    world((.35, .30, .25), .16); area((0, -3, .1), (0, 0, .4), 1.2, 40, (1, .8, .6), .3)
    s = setup(size, size, spp, True, 'AgX', 'AgX - Medium High Contrast', .75 if not dark else .15)
    s.render.filepath = f'{out}/{t}.png'; bpy.ops.render.render(write_still=True); print(t, round(time.time()-t0, 1), flush=True)
