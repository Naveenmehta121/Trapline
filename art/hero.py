import sys, os, math; sys.path.insert(0, os.path.dirname(__file__)); from pieces import *; from board import board
import random
w, h, spp, out = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
FEN = 'rn1q1bnr/ppp1kB1p/3p2p1/3NN3/4P3/8/PPPP1PPP/R1BbK2R'
reset(); M = mats(); board(M, True); random.seed(4)
for r, row in enumerate(FEN.split('/')):
    f = 0
    for c in row:
        if c.isdigit(): f += int(c); continue
        side = 'w' if c.isupper() else 'b'; K = c.upper(); x, y = f-3.5+random.uniform(-.03, .03), 3.5-r+random.uniform(-.03, .03)
        yaw = 0
        if K == 'N': yaw = math.radians(-38 if side == 'w' else 40)
        elif K == 'K': yaw = math.radians(-28)
        elif K == 'B': yaw = math.radians(random.uniform(-60, 10))
        else: yaw = random.uniform(0, 1)
        piece(K, side, M, (x, y, 0), yaw).scale = (1.02, 1.02, 1.02); f += 1
exec(open(sys.argv[5]).read())
s = setup(w, h, spp, True, 'AgX', 'AgX - Medium High Contrast', EXPO); s.render.filepath = out; bpy.ops.render.render(write_still=True)
