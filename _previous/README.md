# Meridian — Immersive 3D Website Portal

An interactive transit chamber built with React Three Fiber. A traveller stands at the centre of an
open-roofed sanctuary ringed by three portals. Hover a portal to preview it. Click it and the
traveller turns, walks to the threshold and dissolves into the light while the camera follows and
pushes through. Then the browser opens the real destination.

- **Room 01 · Main Website**: a monumental rectangular gateway (ember)
- **Room 02 · Analytics**: a segmented mechanical ring gate (cyan)
- **Room 03 · Applications**: a pointed arch grown from faceted crystal (violet)

Stack: React 19 · TypeScript · Vite 8 · three.js r187 · @react-three/fiber 9 · drei 10 ·
@react-three/postprocessing · GSAP · Framer Motion · Zustand · Tailwind CSS 4 · React Router 7.

---

## Quick start

Requires Node 20.19+ or 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build to dist/
npm run preview    # serve the production build at http://localhost:4173
```

---

## Changing the destinations

Everything about the portals lives in **`src/config/portals.ts`**. Nothing else needs editing.

```ts
{
  id: 'analytics',
  label: 'Room 02',
  name: 'Analytics',
  description: 'Live dashboards, data and insight across every channel.',
  destination: { type: 'external', url: 'https://analytics.example.com' }, // ← edit this
  color: '#45d9ff',
  secondaryColor: '#b6f3ff',
  position: [8.0, 0, -7.0],
  shape: 'gate',
}
```

- **External site:** `{ type: 'external', url: 'https://…' }`. It opens with
  `window.location.assign()` after the entry animation.
- **Internal route:** `{ type: 'internal', path: '/destinations' }`. The path must also be listed in
  `INTERNAL_ROUTE_ALLOWLIST` and have a route in `src/app/router.tsx`.
- Brand name, tagline and intro copy are in `SITE` in the same file.

Destinations are validated at startup and again right before navigating. Anything that isn't
`http:`/`https:` is rejected, as are `javascript:`, `data:`, URLs with embedded credentials, and
internal paths outside the allowlist. A portal with an invalid destination is shown dimmed and
marked "Unavailable", and the browser console says why.

### Adding a fourth portal

Append another object to `PORTALS`:

```ts
{
  id: 'docs',
  label: 'Room 04',
  name: 'Documentation',
  description: 'Guides and API reference.',
  destination: { type: 'external', url: 'https://docs.example.com' },
  color: '#7dffb2',
  secondaryColor: '#d8ffe9',
  position: [0, 0, 11],   // behind the starting camera, or e.g. [10.5, 0, 1]
  shape: 'monolith',      // 'monolith' | 'gate' | 'crystal'
}
```

Placement tips:

- Keep portals **9–11 units from the centre**. They turn to face the character automatically
  (override with `rotationY`).
- The camera framing adapts on its own: it backs away (staying inside the room), then widens the
  lens, until every portal fits. Positions with negative `z` (in front of the start camera) read best.
- Pillars and walls rearrange to keep a clear sightline behind each portal. The floor light-paths,
  lights, particles, keyboard cycling, mobile chips and destination menu all pick up the new
  entry with no further code.
- The floor shader supports up to 6 portals (`MAX_PORTALS` in `shaders/floorPattern.ts`).
- For a new **shape**, add it to the `PortalShape` union (`src/types/portal.ts`), add its metadata
  to `SHAPE_META` (`portals/shapes.ts`) and register a frame component in `FRAMES` (`portals/Portal.tsx`).

---

## The character

By default the traveller is a **procedural humanoid** (ceramic shell, graphite joints, glowing visor)
built from primitives. It needs no assets and has:

- an idle layer: breathing, slow weight shifts, glances;
- head and torso tracking toward the hovered portal;
- a walk cycle driven by **distance travelled divided by stride length**, so the planted foot moves
  back exactly as fast as the body moves forward (no foot sliding), even while GSAP eases the speed;
- hip height derived from the stance leg's geometry, so the feet stay on the floor;
- small stepping-in-place while turning;
- a noise dissolve with a glowing edge as it enters the portal.

**Using a rigged GLB instead:** see [`public/models/README.md`](public/models/README.md). Set
`CHARACTER.modelUrl` in the config. Idle and walk clips are blended by measured speed, and the walk
playback rate is scaled to avoid sliding. If the file is missing or broken, the procedural character
is used automatically.

---

## Controls and accessibility

| Input | Action |
| --- | --- |
| Mouse hover / click | Preview / enter a portal |
| Touch | First tap previews (the camera turns to face it), second tap or **Enter world** enters |
| Drag (phones) | Look around the chamber |
| ← → ↑ ↓ | Cycle the highlighted portal |
| Enter / Space | Enter the highlighted portal |
| Esc | Skip intro · cancel the walk (before the point of no return) · close menu · clear preview |

- **Destinations** (top right) opens a semantic, keyboard-navigable list of real links (focus is
  trapped while open, and Ctrl/⌘-click opens in a new tab). A "Skip to destination list" link
  appears on first Tab.
- `/destinations` is a static page listing every destination, with no 3D.
- **No WebGL, or the scene crashes / loses its context:** the same static navigation is shown, with
  a retry button.
- **Reduced motion** (`prefers-reduced-motion`): no intro, no walking or camera moves. Selecting a
  portal gives a short colour fade, then navigates.
- After a redirect, pressing **Back** restores a working chamber (back/forward-cache aware).

### URL switches (handy for QA)

| Param | Effect |
| --- | --- |
| `?quality=high\|medium\|low` | Force a rendering tier |
| `?motion=reduce\|full` | Override the reduced-motion preference |
| `?webgl=off` | Force the no-WebGL fallback |

---

## Performance

- Quality tiers (`src/services/capabilities.ts`) are picked from the device (cores, memory, pointer
  type, screen size) and lowered at runtime by drei's `PerformanceMonitor` if frame rate drops.
  - **high**: reflective floor, 1024² shadows, bloom + grain, ~3,000 particles, DPR ≤ 1.75
  - **medium**: no real-time reflections, 512² shadows, bloom
  - **low** (most phones): no shadows, no post-processing, ~830 particles, DPR ≤ 1.25
- All particles are GPU-animated (positions computed in the vertex shader, so there's no per-frame
  CPU work). Repeated geometry (pillars, beams, gate segments, crystal shards, skyline) is instanced.
- Six scene lights in total: one shadow-casting spot plus a light per portal.
- Animation values live in a mutable `runtime` object that GSAP tweens and `useFrame` reads. Per
  frame, React only re-renders on discrete state changes (hover, phase).
- The 3D scene and three.js are a lazy chunk. The first paint (UI, router, fonts) is ~190 KB gzipped,
  and the scene chunk is ~345 KB gzipped.
- The environment map is procedural (drei `Lightformer`s), so nothing is downloaded at runtime.

## Sound

Off by default. The speaker button creates the Web Audio context on click (autoplay-safe) and plays a
**procedurally synthesised** drone, per-portal hover tones, soft footsteps and an activation whoosh.
There are no audio files, so there's nothing to license.

---

## Project structure

```
src/
  config/portals.ts           ← THE file to edit: destinations, brand copy, character
  types/portal.ts             Portal / destination / character types
  services/
    navigation.ts             validation, resolved portal list, the actual redirect
    capabilities.ts           WebGL detection, quality tiers
    audio.ts                  procedural Web Audio sound design
  state/useExperienceStore.ts Zustand: phase, hover, selection, menu, sound, quality
  hooks/
    usePortalInteraction.ts   UI bindings, keyboard controls, bfcache restore
    useReducedMotion.ts
  components/Scene/
    PortalScene.tsx           <Canvas>, quality wiring, intro start
    director.ts               ★ GSAP choreography: intro, select, walk, enter, cancel, reset
    runtime.ts                mutable per-frame animation state
    CameraRig.tsx             adaptive framing, parallax, follow cam, push-through
    Room.tsx · Floor.tsx · Atmosphere.tsx · Lighting.tsx · Effects.tsx
    portals/                  Portal.tsx + MonolithFrame / GateFrame / CrystalFrame + shapes.ts
    character/                Character (chooser), ProceduralCharacter, GLBCharacter, locomotion, dissolve
    shaders/                  portal surface, floor pattern, particles, noise
  components/UI/              TopBar, IntroOverlay, PortalOverlay, DestinationMenu, MobileSelector,
                              TransitionOverlay, LoadingScreen, ControlsHint, Toast, StaticDestinations
  app/                        App, router, Experience (scene + overlays + fallbacks)
```

## Deploying

`npm run build` outputs a static site in `dist/`. Configure your host to serve `index.html` for
unknown paths (an SPA fallback) so `/destinations` works on a direct load. Netlify, Vercel and
Cloudflare Pages do this with a single rewrite rule.
