# Mixing the sounds

You only need this to change how the game sounds. The finished files are already in `public`.

1. Make a work folder. Unpack the Free Firearm Sound Library to `x/guns/Prepared SFX Library` in it, and put the other recordings listed in `licenses/sounds.txt` anywhere inside. BigSoundBank files are named by number, such as `1318.ogg`, and Freesound ones the same with `fs` in front, such as `fs568010.ogg`.
2. Run `node tools/sound/lab.mjs <work folder>`, open http://localhost:8799 in Chrome or Edge and press **Decode sources**.
3. Run `node tools/sound/build.mjs <work folder> <pack>` for each of `guns`, `far`, `gear`, `steps`, `wild`, `jets` and `beds`, then once with `index`.
4. Press **Encode mixes**. The files go straight into `public`.
5. Run the tests. They read `report.json`, which `index` writes.

`GUN`, `STEP`, `EFFECT`, `FAR`, `SHOW` and `BED` in `build.mjs` are the recipes, and `FIELD` lists the Freesound shots with the seconds they start at. Guns must stay made of recordings only. Loudness comes from `vol` in `synth.mjs` for guns and the second number of each entry for effects.
