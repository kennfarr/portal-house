# Portal House

A cosy 2D, top-down house you walk around in. Every room groups a set of personal tools, and every
object in a room is the doorway to one of them. Walk up to the TV, press **E**, and the movie
reviews panel opens. Nothing links out yet: every interaction stays inside the game.

The build brief is in [`PROMPT.md`](PROMPT.md). The previous 3D office version is archived in
[`_previous_3d_office/`](_previous_3d_office/) (and the version before that in `_previous/`).

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build to dist/
npm run preview    # serve the production build at http://localhost:4173
```

## Controls

| Input | Action |
| --- | --- |
| W A S D / arrow keys / on-screen pad | Walk (diagonals work; Shift runs) |
| E, Enter, the black button, or a click on an object | Use the object you are next to |
| Esc | Close the panel |
| 1 · 2 · 3 (or the tabs) | Close camera · Wide camera · Full map |
| C | Cycle cameras |
| M | Show or hide the minimap |
| Click the minimap | Open the full map |

## Rooms and objects

| Room | Objects |
| --- | --- |
| Lounge (spawn) | TV, gaming console, coffee table, wall frame (live random quotes), bulletin board |
| Office | Computer, wall calendar, planner, sticky notes, whiteboard |
| Memory Library | Bookshelf, photo album, writing desk, mailbox, archive cabinet |
| Treasury | Cash register, safe, ledger, piggy bank |
| Wellness Room | Medicine cabinet, mirror, notebook, plant |
| Gym | Dumbbell rack, training board, treadmill, clipboard |
| Workshop | Drawing tablet, typewriter, computer terminal, paint station |
| Arcade | Arcade cabinet, puzzle table, more machines |

Every feature except the quotes shows a "Coming soon" panel for now.

## Where things live

```
src/
  game/
    world.ts      ★ the house: rooms, walls + door gaps, windows, furniture, spawn point
    items.ts      ★ what each object is called, the feature it opens, and the quotes
    physics.ts    collision (slide along walls), "which object am I next to"
    input.ts      keyboard + on-screen pad → movement direction and facing
  render/
    House.tsx     the whole house as SVG (floors, furniture, walls, labels)
    Props.tsx     drawings for every piece of furniture
    Character.tsx the player sprite (4 facings, walk cycle)
    palette.ts    colours sampled from the floor plan
  ui/
    GameView.tsx  shell, camera tabs, game loop, camera, controls
    Minimap.tsx   floor plan in the top-right corner
    ItemPanel.tsx what opens when you use an object
  styles/game.css
```

### Common changes

- **Move or resize furniture:** edit its `rect` in `PROPS` (`world.ts`). Coordinates are world
  units from the 760 × 712 floor plan. Collision, the minimap and the highlight all follow.
- **Add a usable object:** add a prop with an `item` id in `world.ts`, an entry in `ITEMS`
  (`items.ts`), and a drawing for its `kind` in `Props.tsx`.
- **Build a real feature:** set the item's `status` to `'live'` and render its UI in
  `ItemPanel.tsx`. The wall frame is the example.
- **Change a doorway:** edit the `gaps` of the wall in `WALL_SPECS`.

## Notes

- Everything is drawn in code as SVG. There are no image files.
- The camera and character are moved by writing SVG attributes in a `requestAnimationFrame` loop,
  so React only re-renders on discrete changes (room, nearby object, walk frame).
- The 3D dependencies (three, @react-three/*, gsap, and so on) are still in `package.json` so the
  archived version can be restored. The new app does not import them.
