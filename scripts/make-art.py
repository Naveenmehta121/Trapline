# Draws the board textures and recolours the piece set. Usage: python3 scripts/make-art.py <folder with RhosGFX svgs named rhosgfx-wK.svg>
import sys, os, numpy as np
from PIL import Image, ImageFilter
root = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets')
N, SQ = 1040, 130
rng = np.random.default_rng(7)
def noise(h, w, sy, sx):
    a = rng.random((max(2, h // sy + 3), max(2, w // sx + 3))).astype('f4')
    return np.asarray(Image.fromarray(a).resize((w + 2 * sx, h + 2 * sy), Image.BICUBIC))[sy:sy + h, sx:sx + w] - .5
def wood(size, vertical=False):
    """A plank: slow colour drift, wavy growth rings and fine pores along the grain."""
    h = w = size
    y = np.linspace(0, 1, h)[:, None] * np.ones((1, w))
    warp = noise(h, w, h, w) * .5 + noise(h, w, h // 4, w) * .05
    f = rng.uniform(4, 7)
    ring = np.sin((y + warp) * f * 6.28 + rng.uniform(0, 6))
    ring = np.sign(ring) * np.abs(ring) ** .7
    pores = noise(h, w, 1, 34) * .8 + noise(h, w, 2, 70) * .6
    t = ring * .20 + pores * .42 + noise(h, w, h // 2, w // 2) * .9
    return t.T if vertical else t
def stone(size):
    t = sum(noise(size, size, s, s) * a for s, a in ((90, 1.1), (40, .6), (14, .3), (3, .18)))
    v = np.abs(noise(size, size, 70, 70) + noise(size, size, 22, 22) * .5)
    return t * .6 - np.exp(-v * 60) * .55
def flat(size): return noise(size, size, 60, 60) * .25 + noise(size, size, 1, 1) * .12
def board(name, light, dark, kind, amp):
    img = np.zeros((N, N, 3), 'f4')
    for r in range(8):
        for c in range(8):
            dk = (r + c) % 2
            base = np.array(dark if dk else light, 'f4')
            t = kind(SQ) if kind is not wood else wood(SQ)
            cell = base * (1 + t[..., None] * amp * (1.15 if dk else .75)) * rng.uniform(.965, 1.035)
            # a hair of bevel so the squares read as inlaid
            e = np.ones((SQ, SQ), 'f4'); e[0] *= 1.10; e[:, 0] *= 1.05; e[-1] *= .86; e[:, -1] *= .92
            img[r * SQ:(r + 1) * SQ, c * SQ:(c + 1) * SQ] = cell * e[..., None]
    yy, xx = np.mgrid[0:N, 0:N] / N  # light falls from the top left
    img *= (1.07 - .17 * ((xx + yy) / 2))[..., None]
    Image.fromarray(np.clip(img, 0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(.35)).save(f'{root}/boards/{name}.webp', quality=80, method=6)
board('walnut', (229, 196, 150), (150, 97, 60), wood, .155)
board('ebony', (196, 188, 178), (84, 74, 70), wood, .15)
board('emerald', (233, 237, 214), (86, 138, 92), flat, .22)
board('ocean', (222, 232, 242), (84, 126, 168), flat, .22)
board('marble', (236, 234, 230), (124, 128, 140), stone, .16)
W = {'#fff2d4': '#fffaf0', '#ffdfb5': '#f0e4cf', '#f4c38e': '#d9c4a2', '#eba969': '#c2a67d', '#1a1a1a': '#3a2c22'}
B = {'#d1774b': '#53525e', '#bb5938': '#3e3d48', '#9c3d29': '#2c2b34', '#1a1a1a': '#121116'}
for p in 'KQRBNP':
    for side, m in (('w', W), ('b', B)):
        s = open(f'{sys.argv[1]}/rhosgfx-{side}{p}.svg').read()
        for a, b in m.items(): s = s.replace(a, b)
        s = s.replace(' style="color-scheme:light only"', '')
        open(f'{root}/pieces/{side}{p}.svg', 'w').write(s)
