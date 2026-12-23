# AshGray Physics Sandbox

A top-down 2D real-life physics sandbox and town-and-route RPG adventure featuring realistic everyday object interactions, dynamic weather and day/night cycles, wild creature catching, rival fights, three Gym Arenas, a Healing Center, and a Mart Shop.

## Live Demo

- **Play the Game:** [https://ais-pre-dpdmmalruuvhlqkyozglxz-1040626351055.asia-northeast1.run.app](https://ais-pre-dpdmmalruuvhlqkyozglxz-1040626351055.asia-northeast1.run.app)
- **GitHub Repository:** [https://github.com/tilakkm20225-maker/ashgrey-og](https://github.com/tilakkm20225-maker/ashgrey-og)

---

## Features

### Everyday 2.5D Physics Sandbox
- **Realistic Material Properties:** Mass, friction, bounce (restitution), air drag, water buoyancy, fragility/shattering, flammability, charring, wetness, and electrical conductivity.
- **Gravity & Throwing Arcs:** Pick up and throw crates, boulders, rubber balls, soccer balls, ceramic pots, glass bottles, berries, timber logs, tires, paper airplanes, plushies, metal buckets, spring pads, firecrackers, and Capture Spheres.
- **Water & Weather Systems:** Ponds and flowing creeks with buoyancy, currents, splashing ripples, water-skipping, puddles, rain, wind gusts, and storm lightning/thunder.
- **Elemental Interactions:** Electrify puddles and streams with sparks, extinguish fires into rising steam clouds, cook berries by the campfire, bend individual tall-grass blades, link objects with spring ropes, and trigger firecracker chain reactions.
- **Dynamic Day/Night & Procedural Audio:** Dawn, Day, Dusk, and Night lighting with cottage windows, glowing campfires, and fireflies, paired with synthesized Web Audio footsteps, collisions, ambience, and battle chimes.

### Classic Town-and-Route RPG Gameplay
- **3 Gym Arenas & Badges:**
  - **Stone Gym (Brock):** Boulder Badge
  - **Cascade Gym (Misty):** Cascade Badge
  - **Thunder Gym (Lt. Surge):** Thunder Badge
- **Rival Battle:** Challenge **Gary** outside his house in Pallet Hamlet.
- **Turn-Based Battles:** Elemental type matchups, PP tracking, critical hits, XP & level-ups, wild creature catching, team switching, and coin rewards.
- **Healing Center & Mart:** Restore your team's HP and PP with Nurse Joy, or spend battle coins at the Mart for Capture Spheres, Field Potions, Oran Berries, and Sitrus Berries.
- **Tall-Grass Encounters & Sandbox Catching:** Battle wild creatures in tall grass or throw physical Capture Spheres directly in the world.
- **Clickable Fast-Travel Mini-Map:** Jump straight to Stone Gym, Cascade Gym, Thunder Gym, Rival Gary, the Healing Center, or the Mart from the top-right radar.
- **Persistent Progress:** Badges, coins, bag items, party levels, caught creatures, and physics discoveries save automatically in `localStorage`.

---

## Controls

| Key / Input | Action |
| :--- | :--- |
| **WASD / Arrow Keys** | Move on foot or ride the bicycle |
| **Click** | Use active tool, pick up/throw items, or interact with NPCs |
| **E / B** | Talk / Heal / Shop / Battle nearby NPC, ring bike bell, or shake a tree |
| **Space** | Hop |
| **R** | Quick-throw the currently held object |
| **1–9** | Switch active sandbox tool |
| **Right-Click** | Untie nearby ropes |
| **Scroll Wheel** | Zoom camera in or out |
| **M** | Mute / unmute audio |
| **Esc** | Open or close Trainer Card & Field Guide |

## Tools (`1–9`)

| Slot | Tool | Purpose |
| :---: | :--- | :--- |
| **1** | Grab | Pick up, carry, shake trees, and charge-throw objects |
| **2** | Sphere | Throw weighted Capture Spheres at wild creatures |
| **3** | Bike | Toggle bicycle riding with drift momentum and tire tracks |
| **4** | Items | Open spawn drawer to drop 16 interactive physics objects |
| **5** | Spark | Cast lightning arcs that electrify puddles, ponds, and metal |
| **6** | Hose | Spray water to push objects, wet surfaces, form puddles, and make steam |
| **7** | Gust | Blow strong directional wind through grass, leaves, and paper planes |
| **8** | Rope | Link two objects (or player/post) with a spring tether |
| **9** | Match | Light campfires, dry grass, wooden props, and firecrackers |

## Key World Locations

| Location | Pin | Details |
| :--- | :---: | :--- |
| **Healing Center** | `+` | Restore full party HP & PP with Nurse Joy |
| **Mart Shop** | `M` | Buy Capture Spheres, Potions, and Berries |
| **Rival Gary** | `G` | Friendly trainer battle north of Pallet Hamlet |
| **Stone Gym** | `R` | Challenge Brock for the Boulder Badge |
| **Cascade Gym** | `W` | Challenge Misty for the Cascade Badge |
| **Thunder Gym** | `E` | Challenge Lt. Surge for the Thunder Badge |

---

## Local Development

### Prerequisites
- Node.js 18+

### Setup & Run

```bash
git clone https://github.com/tilakkm20225-maker/ashgrey-og.git
cd ashgrey-og
npm install
npm run dev
```

The dev server starts at `http://localhost:3000`.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server on port `3000` |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |

---

## Project Structure

```text
├── public/               # Static assets & favicon
├── src/
│   ├── components/       # UI shell, TitleScreen, Hud, BattleModal, DialogueBox, PauseModal
│   ├── game/
│   │   ├── audio.ts      # Procedural Web Audio synthesizer
│   │   ├── engine.ts     # 60fps simulation loop, input, tools, RPG state, persistence
│   │   ├── physics.ts    # 2.5D rigid-body physics, water, wind, fire, tethers, creature AI
│   │   ├── renderer.ts   # Layered HTML5 2D Canvas renderer
│   │   ├── rpgData.ts    # Type chart, moves, badges, shop catalog, trainer teams
│   │   ├── types.ts      # Shared TypeScript interfaces
│   │   └── worldGen.ts   # World map, buildings, gyms, NPCs, entity factory
│   ├── App.tsx           # Root game shell
│   ├── index.css         # Tailwind CSS v4 styles & theme fonts
│   └── main.tsx          # React entry point
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Tech Stack

- **React 19** & **TypeScript**
- **Vite 8**
- **Tailwind CSS v4**
- **Lucide React** icons
- **HTML5 2D Canvas** & **Web Audio API**
