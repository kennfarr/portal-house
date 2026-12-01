# Brightside: a cartoon 3D website portal

A stylised, diorama-style office you can look into from above. A cartoon character waits in the
lobby, surrounded by three rooms. Each room is a website. Hover a door (or tap it on a phone) to
preview the room. Click it and the character turns, walks to the door, reaches for the handle, swings
the door open on its hinge and steps inside. Confetti pops, the camera rises to frame the room, a
doorway-shaped colour wipe fills the screen, and the browser opens the real site.

| Room | Website | Style |
| --- | --- | --- |
| 01 Creative Office | Main Website | birch work table with teal task chairs, cube shelving, palms (orange accents) |
| 02 Trading Room | Trading | three trading desks with six-screen monitor walls (candlesticks, watchlists, order books, market maps), big chart screens and a scrolling ticker, kept homey with a reading corner, a sleeping cat and a coffee station (sky-blue accents) |
| 03 Collaboration Lounge | Applications | long meeting table with teal chairs, whiteboard, sofa (lavender accents) |

The look is **modern minimal in black, grey and white**: white walls, black cube shelving and
cabinets, white desks with black legs, black task chairs, pale grey rugs with a black border, slim
black window grids, and greyscale screens and artwork. Two warm, natural accents keep it homely: the
natural oak plank floor and green plants in black or white pots. The trading room's charts keep their
green and red. The palettes live in `src/scene/materials.ts` (`LIGHT` and `DARK`), and the interface
colours in `src/styles/globals.css`.

### Light and dark mode

The sun / moon switch in the top bar flips between the two themes; the choice is remembered in
`localStorage`, and light is the default. `?theme=dark` or `?theme=light` forces one.

- **Light:** white walls, black furniture, natural oak floor, daylight in the windows.
- **Dark:** an evening interior. Charcoal walls, pale chairs, sofas and doors against near-black
  shelving, a smoked-oak floor, a night sky in the windows, cool moonlight outside and warm lamp
  light inside.

Each room has an `accentColorDark` in `src/config/destinations.ts` for its door, sign, chip and
transition colour in dark mode. Text on accent colours picks black or white automatically for
contrast. Switching re-mounts only the building and furniture (with a short fade); the character,
camera and any walk in progress carry on.

Stack: React 19, TypeScript, Vite 8, three.js r187, React Three Fiber 9, drei 10,
@react-three/postprocessing (N8AO), GSAP, Zustand, Framer Motion, Tailwind CSS 4, React Router 7.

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

## Customising destinations

Everything a room needs is in **`src/config/destinations.ts`**. Nothing else has to change.

```ts
{
  id: 'analytics',                       // unique, URL-safe
  name: 'Analytics',                     // door sign, preview card, menus
  description: 'Explore reports, dashboards and insights.',
  destination: 'https://analytics.example.com',   // ← the website this room opens
  accentColor: '#65b9e8',                // door, sign, rug, light, transition colour
  roomType: 'trading-room',              // furniture set
  slot: 'back',                          // where the room sits around the lobby
}
```

- **Change a URL:** edit `destination`. Absolute `http://` or `https://` URLs open with
  `window.location.assign()`. A path such as `/destinations` is an internal route and uses React
  Router. It must be listed in `INTERNAL_ROUTES` (and have a route in `src/app/router.tsx`).
- **Rename a room:** edit `name` and `description`. The painted door sign redraws itself.
- **Recolour a room:** edit `accentColor`. The door, frame, sign, welcome mat, wainscoting, room
  light, confetti and transition all follow it.
- **Brand and intro text:** `SITE` in the same file.

Destinations are validated at start-up and again just before navigating. Only `http:` and `https:`
are accepted. `javascript:`, `data:`, protocol-relative URLs, URLs with embedded credentials and
internal paths outside `INTERNAL_ROUTES` are rejected. A room with an invalid destination stays
visible but is marked unavailable, and the console says why.

### Adding another destination

Append an object with a unique `id` and a free `slot`:

```ts
{
  id: 'docs',
  name: 'Documentation',
  description: 'Guides and API reference.',
  destination: 'https://docs.example.com',
  accentColor: '#7cc49a',
  roomType: 'creative-office',   // 'creative-office' | 'analytics-studio' | 'trading-room' | 'collaboration-room'
  slot: 'back-right',            // 'left' | 'back-left' | 'back' | 'back-right' | 'right'
}
```

There are five slots. `left` and `right` are full side rooms. The three `back-*` slots share the
space behind the lobby, which is split evenly between however many are used. Narrow back rooms
switch to a compact furniture layout. The building walls, door openings, glass partitions, the
walking route, camera shots, lobby furniture clearance, keyboard order, chips and menus are all
generated from this list. Lobby props that would block a new route are left out automatically.

To create a **new room style**, add a component in `src/scene/rooms/` (see `rooms/types.ts` for
the room-local coordinate convention), add its name to the `RoomType` union in
`src/types/config.ts`, and register it in `INTERIORS` in `src/scene/Room.tsx`.

---

## The character

`public/models/character.glb` is **"Casual Character" by Quaternius (CC0, public domain)**, a
rigged, fully modelled stylised human with face, eyebrows, hair, hands and sneakers, plus Idle,
Walk, Wave and Interact clips. See [`public/models/README.md`](public/models/README.md) for the
licence and for how to swap in another model.

At runtime (`src/scene/character/`):

- **Shading:** flat-shaded normals are re-smoothed with a crease angle, so the low-poly mesh reads
  as soft and sculpted while shoe soles and hair tufts stay crisp. Materials are recoloured to the
  palette with a soft warm rim light.
- **Outfit** (`outfit.ts`, configured in `CHARACTER.outfit`): a grey open blazer over a peach tee,
  a brown belt, navy trousers with rolled cuffs and white sneakers with light-blue laces. The
  blazer, belt and cuffs are inflated copies of the model's own skinned meshes, bound to the same
  skeleton, so they follow every animation. The blazer's open front is cut in the shader for clean
  lapel edges. The ponytail is trimmed for short hair, and round cartoon eyes (white, brown iris,
  catchlight) and a small smile are attached to the head bone. Remove `outfit` to show the model as
  authored.
- **Proportions:** the head (×1.18) and hands (×1.08) are scaled up for a cartoon look.
- **Idle:** the idle clip plus an occasional drift into a second idle pose, idle glances, and
  blinking (the cartoon eyes squash shut).
- **Looking:** the head, neck and chest turn toward the previewed door (additive, after the mixer).
  Linger on a door and the character waves.
- **Turning:** turns on the spot toward the route while shuffling its feet.
- **Walking:** idle and walk are blended by measured ground speed. The walk clip's own speed is
  measured from the planted foot when the model loads (1.36 m/s for this model), and playback is
  scaled to the actual speed, so the feet don't slide, even while GSAP eases in and out.
- **Entering:** stops at the door, plays the reach clip while the door swings open on its hinge,
  walks through, decelerates and settles back into idle inside the room.

---

## Interaction and accessibility

| Input | Action |
| --- | --- |
| Mouse hover / click on a door or room | Preview / enter |
| Touch | First tap previews (the camera leans in), second tap or **Enter** goes |
| Room chips (bottom) | Hover or focus previews; click enters (touch: tap twice) |
| ← → ↑ ↓ | Browse rooms |
| Enter / Space | Enter the previewed room |
| Esc | Skip intro, cancel the walk (until the door opens), or clear the preview |

- During the walk a status pill offers **Cancel** (the character walks back) and **Skip** (jump to
  the transition).
- **All rooms** (top right) is a keyboard-trapped dialog of real links. A plain click plays the
  animation, Ctrl/⌘-click opens a new tab. A "Skip to the room list" link appears on first Tab.
- `/destinations` is a plain list of rooms with no 3D.
- **No WebGL**, or if the scene crashes or loses its context, the same list is shown with a retry
  button.
- **Reduced motion** (`prefers-reduced-motion`): no intro and no walking. Selecting a room gives a
  short colour fade, then navigates.
- Sound is **off by default**. The speaker button enables soft, synthesised plucks, footsteps synced
  to the walk cycle, a door "whoosh" and a sparkle chime. There are no audio files.
- After **Back** from a destination, the lobby resets (back/forward-cache aware).

### URL switches for QA

| Param | Effect |
| --- | --- |
| `?quality=high\|medium\|low` | Force a rendering tier |
| `?motion=reduce\|full` | Override the reduced-motion preference |
| `?webgl=off` | Force the no-WebGL fallback |
| `?nav=off` | Play everything but don't navigate (resets instead) |
| `?lag=off` | Keep GSAP on wall-clock time when frames are throttled (headless/hidden tabs) |
| `?theme=dark\|light` | Force a theme (otherwise the saved choice, or light) |
| `?cam=char`, `?cam=charback`, `?cam=face`, `?cam=<roomId>` | Debug camera: character full-body, back, face close-up, or a room's entry shot |

---

## Art direction notes

- **Diorama building:** no ceiling, so the elevated camera sees into every room and never needs
  to pass through a wall. Every camera shot stays outside the open front or above wall height.
- Walls are extruded outlines with arched door notches and tall grid windows, softly bevelled.
- No outdoor scenery: the building sits on a soft plain backdrop, and the windows glow with hazy
  daylight instead of showing a view.
- Floors, rugs, screens, signs, whiteboard and art are **procedural canvas textures** (nothing to
  download or license). Furniture is built from rounded primitives and lathed ceramics.
- **Lighting:** a hemisphere fill, one soft shadow-casting sun, a warm lobby light, one tinted light
  per room (it brightens on hover and on entry), and a procedural environment map from drei
  Lightformers for gentle highlights. Neutral tone mapping keeps the palette true.
- **Small animations:** swaying plants (the plant beside a door perks up when you hover it), a
  swinging door sign, a live bar-chart sculpture, a spinning globe, a real-time wall clock,
  drifting dust motes and entry confetti.

## Performance

- Quality tiers (`src/services/capabilities.ts`) are chosen from the device and lowered at runtime
  by drei's `PerformanceMonitor`:
  - **high:** 2048² shadows, N8AO ambient occlusion, MSAA, DPR ≤ 2
  - **medium:** 1024² shadows, no AO, DPR ≤ 1.5, 60% particles
  - **low** (most phones): no real-time shadows (soft blob shadow under the character), DPR ≤ 1.25,
    30% particles
- Shared, cached materials and geometries. Books are instanced. Textures are drawn once.
- The UI never imports three.js. The 3D scene is a lazy chunk (about 460 KB gzipped), and the
  first paint (React, router, UI, fonts) is about 156 KB gzipped.
- Animation state lives in a mutable `runtime` object that GSAP tweens and `useFrame` reads, so
  React re-renders only on discrete state changes.

## Project structure

```
src/
  config/destinations.ts      ← THE file to edit: rooms, URLs, brand copy, character settings
  types/config.ts             config types
  services/                   navigation (validation + redirect), capabilities, audio
  state/                      store.ts (Zustand), actions.ts (UI ↔ scene bridge)
  hooks/useExperienceControls keyboard, reduced motion, bfcache restore
  scene/
    Scene.tsx                 <Canvas>, quality, post-processing, intro start
    layout.ts                 ★ building layout, routes and camera shots generated from config
    director.ts               ★ GSAP choreography: intro → turn → walk → door → enter → wipe
    runtime.ts                mutable per-frame state
    CameraRig.tsx             overview / hover lean / follow / room entry / push-in
    Building.tsx              plinth, floors, walls, windows, garden
    Door.tsx                  hinged door, frame, sign, mat, hover effects, click target
    Room.tsx · Lobby.tsx      room shell + lobby furnishing
    rooms/                    CreativeOffice, TradingRoom, AnalyticsStudio (unused by default), CollaborationLounge
    props/                    Furniture, Office (cube shelves, cabinets, lamps, laptops), Plants, Lamps
    character/                Character (mixer, blending, look-at), outfit, creaseNormals, walkAnalysis
    Lighting.tsx · Effects.tsx · materials.ts · textures.ts · geometry.ts
  ui/                         TopBar, IntroMessage, RoomPanel, DestinationMenu,
                              TransitionOverlay, Overlays (loading, hint, toast), StaticDestinations
  app/                        App, router, Experience (scene + overlays + fallbacks)
```

## Deploying

`npm run build` outputs a static site in `dist/`. Configure the host to serve `index.html` for
unknown paths (an SPA fallback) so `/destinations` works on a direct load. Netlify, Vercel and
Cloudflare Pages each do this with a single rewrite rule.

## Credits

- Character: "Casual Character", Ultimate Modular Men Pack by Quaternius, CC0.
- Fonts: the system sans (Inter, Segoe UI or Helvetica Neue, whichever the device has). No font files are bundled.
- Everything else (building, furniture, textures, sounds) is generated in code in this repository.
