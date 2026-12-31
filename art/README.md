# Pieces, brass ranks and hero picture

`python3 art/flat.py` draws the flat pieces used on the board as SVG files.

`python art/logo.py art/logo/trapline.png out` cuts the logo out of its white background and turns the word into shapes (`pip install numpy scipy pillow potracer`).

The brass rank pieces and the hero picture are modelled in code and rendered with Blender (`pip install bpy==5.2.6 numpy scipy scikit-image pillow`). Nothing here comes from another set.

```
python art/gold.py 512 72 out/g "gP gN gB gR gQ gK"
python art/hero.py 2400 1200 72 out/heroF.png art/hero_cam.py
python art/pack.py out                     # writes the webp files the app uses
```
