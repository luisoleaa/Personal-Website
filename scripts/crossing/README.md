# The crossing

Source for the four views in `public/crossing/`. They are Blender (Cycles)
renders taken from one standing point, and `components/home/Crossing.tsx`
places them around the visitor as the walls of a CSS 3D box.

- `window.py` draws the stained glass, the Immaculate Heart of Mary.
- `art.py` runs it and draws the colored light, the wall ornament and the labyrinth.
- `scene.py` models, lights and renders the building.
- `render.sh` runs everything and writes the finished `.webp` files.

To re-render, install Blender 4.5 and Python with Pillow, download the textures
below as 2K JPGs into `scripts/crossing/tex/`, then run:

    BLENDER=/path/to/blender bash scripts/crossing/render.sh

The About text, the project panels, the visitor marks and the labyrinth are HTML placed
over the renders, so changing them needs no re-render.

If the standing point (`CX`) or the choir screen moves, the text positions in
`Crossing.module.css` have to move too. They are multiples of `--p`.

## Textures

From Poly Haven, public domain (CC0): each needs its `Diffuse` and `Rough` map.

- https://polyhaven.com/a/plastered_wall_04 (all stone and the painted wall)
- https://polyhaven.com/a/worn_tile_floor (floor)
- https://polyhaven.com/a/walnut_veneer_02 (choir stalls)

Everything else, including the window, is drawn in code.
