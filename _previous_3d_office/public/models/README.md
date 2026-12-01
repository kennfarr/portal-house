# Character model

`character.glb` is **"Casual Character"** from the **Ultimate Modular Men Pack** by
[Quaternius](https://quaternius.com), released under **CC0 1.0 (public domain)**. You may use,
modify and redistribute it, commercially or not, without attribution (credit is appreciated).

- Source: https://poly.pizza/bundle/Ultimate-Modular-Men-Pack-ZiH8muWqwQ
- Format: GLB, about 1.4 MB, rigged (humanoid armature with fingers)
- Clips used: `Idle`, `Idle_Neutral`, `Walk`, `Wave`, `Interact`
  (the file also contains Run, Roll, Punch, Kick and others)

At runtime the app recolours its materials to the office palette, smooths its flat-shaded
normals, enlarges the head and hands slightly for cartoon proportions, and adds a soft rim light.
All of that is configured in `CHARACTER` in `src/config/destinations.ts`.

## Replacing the character

1. Put your GLB/GLTF here, for example `public/models/hero.glb`. It needs:
   - a skinned mesh with a skeleton;
   - an **idle** clip and an **in-place walk** clip (no root motion);
   - optionally a **wave** and a **reach / interact** clip.
2. In `src/config/destinations.ts`, edit `CHARACTER`:
   - `modelUrl`: `'/models/hero.glb'`
   - `clips`: your clip names. `'Walk'` also matches `'Armature|Walk'`.
   - `scale`: so the character is about 1.8–1.9 units tall.
   - `bones`: head, neck, chest and hand bone names. Dots are fine: `'Wrist.L'` also finds
     the loader's sanitised `'WristL'`. For Mixamo rigs use `mixamorigHead`, `mixamorigNeck`,
     `mixamorigSpine2`, `mixamorigLeftHand` / `mixamorigRightHand`.
   - `materialColors`: recolour by material name, or empty `{}` to keep the originals.
   - `eyeMaterial` / `skinMaterial`: used for blinking. Remove them if your model has none.
   - `walkClipSpeed`: leave `null` to measure it from the feet automatically. If the console warns
     that the feet were not found, set it by hand (metres per second the walk was animated at).
   - `yawOffset`: only if the model doesn't face +Z.
3. Reload. In development the console logs the measured walk speed.

**Licensing:** only commit models you are allowed to redistribute. Mixamo characters and
animations may be used in projects but not redistributed as standalone files, so keep those out
of public repositories. Check the licence of whatever you add.
