# Building the player models

You only need this to change how the players look. The finished files are already in `public`: `body-<team>.bin` (meshes and bones), `body-<team>.avif` (colour) and `body-<team>-n.avif` (normals, with roughness in blue).

The people underneath come from Microsoft Rocketbox (MIT, see `licenses/rocketbox.txt`): `Military_Male_03` for the Raider and `Police_Male_02` for the Warden. The balaclava, gas mask, helmet and all paint are made here.

You need Blender 5.3, and Python 3 with numpy and Pillow 11.3 or newer. Put the unpacked character folders in one source folder and pick an empty work folder. Then, for each character and team:

1. `blender -b --factory-startup -P islands.py -- <source> <character>` lists the pieces of its texture.
2. `python paint.py <source> <work> <team>` repaints it.
3. `blender -b --factory-startup -P build.py -- <source> <work> <team>` adds the head gear, fits the game's bones and works out soft shadows.
4. `python pack.py <work> ../../public <team>` packs the textures and writes the three files.

Run the tests afterwards. They cap the triangles of each level of detail and check that every hand stays on its arm.
