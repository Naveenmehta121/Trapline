# Piece set, board and hero picture

Modelled in code and rendered with Blender (`pip install bpy==5.2.6 numpy scipy scikit-image pillow`). Nothing here comes from another set.

```
python art/icons.py 512 72 out/f          # ivory and obsidian pieces
python art/gold.py 512 72 out/g "gP gN gB gR gQ gK"
python art/board.py 1600 56 out/boardF.png
python art/hero.py 2400 1200 72 out/heroF.png art/hero_cam.py
python art/pack.py out                     # writes the webp files the app uses
```
