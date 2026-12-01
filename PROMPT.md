# Build prompt: Portal House (2D top-down remodel)

> The optimised version of the brief used to build this project. Paste it into a fresh session to
> rebuild or extend the house. Attach the two reference images (floor plan and gameplay view)
> along with it.

---

## Goal

Remodel the existing website portal into a **2D, top-down, flat-illustration house** that the user
walks around as a small character. Each room groups a set of personal tools, and each object in a
room is the entry point to one tool. The 3D version stays archived in `_previous_3d_office/`.

Match the two reference images **as closely as possible**: layout, proportions, colours, line
weight and UI chrome.

## Reference 1: floor plan (used for the minimap and the "Full map" camera)

- Flat vector style: thick dark-brown walls (`#7a5c47`), sage-green ground (`#c9d5b9`), tan tiled
  floors with a faint grid, lighter tan doorway thresholds, round green plants in brown pots, and
  cream rounded-rectangle name pills with bold dark-brown text.
- Room layout (left to right, top to bottom):
  - **Office** (top left): desk with monitor and paper, green chair.
  - **Library** (top centre): bookshelf of coloured books along the top wall, green armchair,
    round table.
  - **Treasury** (top right, cream floor): long counter, grey safe with a dial.
  - **Wellness** (middle left, pale-green floor): white cabinet with a green cross, brown cabinet.
  - **Lounge** (centre, largest): blue sofa, green rug, wooden coffee table with paper and cup,
    TV console.
  - **Gym** (middle right, grey tiles): treadmill, dumbbell rack, blue bench.
  - **Workshop** (bottom left): workbench with a small screen, with a stepped outer wall.
  - **Foyer** (bottom centre): front entrance with a green doormat, plus a small hallway to its left.
  - **Arcade** (bottom right of the foyer, mauve floor): pink arcade cabinet.
- Dashed outline plots outside the house: "Future wing" (top left), "Expansion" (top right) and
  "Future extension" (bottom right).

## Reference 2: gameplay view

- Dark app shell (`#1b1b1b`) with white text.
- Header: a map-pin icon and the **current room name** on the left, "Camera preview" on the right.
- Camera tabs: **Close camera**, **Wide camera** and **Full map**. The active tab is white and
  bold, the inactive ones grey.
- A large viewport with rounded corners showing the same house up close: walls, tiles, windows set
  into the outer walls (light blue with a white mullion), and room names written on the floor as
  bold brown text.
- Bottom-left: a D-pad of circular outlined arrow buttons (up on top; left, down and right below).
- Bottom-centre: a solid black circular button with a down arrow. This is the **use / interact**
  button.
- **Minimap:** place the floor plan (reference 1) in the **top-right corner of the viewport**,
  replacing the small minimap shown at the bottom right of the mockup. Show the camera frame and
  the player's position on it. Clicking it opens the Full map.

## Character and controls

- A small blocky character: dark bob hair, skin-tone face with two dot eyes, a light-blue tee,
  brown shorts and a soft ground shadow. Four facings (down, up, left, right) and a 4-frame walk
  cycle.
- Spawns in the **Lounge**.
- **Move:** WASD and the arrow keys (layout-independent `KeyboardEvent.code`), diagonal movement
  normalised, **Shift** to run. The on-screen D-pad works the same way with press-and-hold
  (touch and mouse).
- **Collision:** walls and furniture block movement, you slide along walls, you can walk through
  doorways, and you can never leave the house.
- **Camera:** smooth follow, clamped to the house. Close camera is the zoomed-in view, Wide
  camera is further out, and Full map frames the whole house. Keys 1, 2 and 3 pick a camera, C
  cycles through them and M toggles the minimap.
- **Interacting:** when you are next to a usable object, it gets a dashed highlight and a pill
  appears ("**E** TV · Movie and show reviews"). Press **E** or **Enter**, tap the black button, or
  click the object to open its panel. **Esc** closes it, and movement pauses while a panel is open.
- Entering a room shows a short toast with the room's name and tagline.

## Rooms and objects (every object must be drawn in its room and be usable)

| Room | Object → feature |
| --- | --- |
| **Lounge**: your default spawn point and entertainment space | TV → Movie and show reviews · Gaming console → Game reviews · Coffee table → Customizable dashboard · Wall frame → Random motivational quotes · Bulletin board → Weekly quests |
| **Office**: everything related to work and responsibilities | Computer → Timedoor attendance generator · Wall calendar → Schedule · Planner on desk → Work day planner · Sticky notes → Reminders · Whiteboard → Tasks and priorities |
| **Memory Library**: things you want to remember | Bookshelf → Book reviews · Photo album → Memorables · Writing desk → Journal and daily logs · Mailbox → FutureMe letters · Archive cabinet → Personal wrapped statistics |
| **Treasury**: home of Chaching 💸 | Cash register → Log transactions · Safe → Savings and balances · Ledger → Budgets and financial history · Piggy bank → Savings goals |
| **Wellness Room**: a quieter space for personal care | Medicine cabinet → Medication log · Mirror → Mood tracker · Notebook → Brain dump · Plant → Habit and consistency tracker |
| **Gym**: your personal fitness headquarters | Dumbbell rack → Workout logger · Training board → Workout split · Treadmill → Cardio records · Clipboard → Personal records and progress |
| **Workshop**: your little collection of useful tools | Drawing tablet → Pixel art editor · Typewriter → Word count and text utilities · Computer terminal → File converter · Paint station → Custom themes |
| **Arcade**: because not everything needs to be productive | Arcade cabinet → Minesweeper · Puzzle table → Sudoku · Additional machines → Future minigames |

## Hard constraints

- **No hyperlinks and no navigation.** Using an object only opens an in-game panel. Features that
  are not built yet show a "Coming soon" placeholder. The wall frame's random quotes are the only
  live feature for now.
- All artwork is code-drawn SVG (no image files) and uses one shared world-coordinate data file,
  so the game view, minimap, collisions and room detection never drift apart.
- Responsive: works at phone width (portrait gets a tighter camera and larger touch targets).
  Respects `prefers-reduced-motion`.
- Stack: React 19, TypeScript (strict), Vite. No 3D libraries are needed.

## Definition of done

- `npm run build` passes (type-check and bundle).
- From the spawn point, all 10 areas and every object are reachable, and the character can never
  end up outside the house.
- The Close, Wide and Full map views and the minimap visually match the two references.
