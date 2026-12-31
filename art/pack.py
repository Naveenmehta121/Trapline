"""Turns the renders into the webp files the app loads."""
import glob, os, sys
import numpy as np
from PIL import Image
SRC = sys.argv[1]; D = os.path.join(os.path.dirname(__file__), '../src/assets/')

def tone(im):
    """Warm the light squares a little so ivory pieces stand out."""
    a = np.asarray(im).astype(float); w = np.clip((a[..., 0:1]-150)/40, 0, 1)
    return Image.fromarray(np.clip(a*(1-w)+a*np.array([.975, .940, .862])*w, 0, 255).astype('uint8'))

for f in glob.glob(SRC+'/f/*.png')+glob.glob(SRC+'/g/*.png'):
    n = os.path.basename(f)[:2]; px = 384 if n[0] == 'g' else 224
    Image.open(f).convert('RGBA').resize((px, px), Image.LANCZOS).save(D+f'set/{n}.webp', quality=90, method=6, alpha_quality=95)
tone(Image.open(SRC+'/boardF.png').convert('RGB')).save(D+'set/board.webp', quality=86, method=6)
Image.open(SRC+'/heroF.png').save(D+'hero.webp', quality=84, method=6, alpha_quality=85)
