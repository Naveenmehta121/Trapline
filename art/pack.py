"""Turns the renders into the webp files the app loads."""
import glob, os, sys
from PIL import Image
SRC = sys.argv[1]; D = os.path.join(os.path.dirname(__file__), '../src/assets/')

for f in glob.glob(SRC+'/g/*.png'):
    Image.open(f).convert('RGBA').resize((384, 384), Image.LANCZOS).save(D+f'ranks/{os.path.basename(f)[1]}.webp', quality=90, method=6, alpha_quality=95)
Image.open(SRC+'/heroF.png').save(D+'hero.webp', quality=84, method=6, alpha_quality=85)
