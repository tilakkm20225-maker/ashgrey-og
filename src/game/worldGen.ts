import {
  BridgeZone,
  Campfire,
  DiscoveryDef,
  EntityKind,
  NpcEntity,
  PathRect,
  PhysicsEntity,
  RopeLink,
  SpawnItemDef,
  StaticRect,
  TallGrassPatch,
  WaterZone,
  WorldCloud,
  WorldTree,
} from './types';

export const WORLD_W = 2200;
export const WORLD_H = 1480;

export const DISCOVERIES: DiscoveryDef[] = [
  { id: 'skip_water', title: 'Pond Skipper', hint: 'Skip a ball or sphere across the water surface.' },
  { id: 'cook_berry', title: 'Trail Chef', hint: 'Toast an Oran or Sitrus berry near a campfire.' },
  { id: 'electrify_water', title: 'Current Flow', hint: 'Send a spark into a puddle, creek, or pond.' },
  { id: 'bike_tow', title: 'Bike Trailer', hint: 'Tether an object with Rope and ride near it.' },
  { id: 'shatter_prop', title: 'Fragile Physics', hint: 'Break a wooden crate, ceramic pot, or glass bottle.' },
  { id: 'catch_creature', title: 'First Catch', hint: 'Catch a wild creature with a Capture Sphere.' },
  { id: 'steam_cloud', title: 'Quench to Steam', hint: 'Extinguish burning wood or grass with water.' },
  { id: 'paper_glide', title: 'Wind Rider', hint: 'Launch a paper airplane into a gust of wind.' },
  { id: 'shake_tree', title: 'Orchard Harvest', hint: 'Bump or throw something at a fruit tree to drop berries.' },
  { id: 'chain_fire', title: 'Chain Reaction', hint: 'Set off a firecracker or ignite 3 objects at once.' },
];

export const SPAWN_ITEMS: SpawnItemDef[] = [
  { kind: 'crate', label: 'Wood Crate', shortTag: 'Flammable · Breaks' },
  { kind: 'boulder', label: 'Boulder', shortTag: 'Heavy · Rolls' },
  { kind: 'rubber_ball', label: 'Bouncy Ball', shortTag: 'High Bounce · Floats' },
  { kind: 'soccer_ball', label: 'Soccer Ball', shortTag: 'Kickable · Light' },
  { kind: 'ceramic_pot', label: 'Clay Pot', shortTag: 'Fragile · Shards' },
  { kind: 'glass_bottle', label: 'Glass Bottle', shortTag: 'Brittle · Floats' },
  { kind: 'oran_berry', label: 'Oran Berry', shortTag: 'Cookable · Bounces' },
  { kind: 'sitrus_berry', label: 'Sitrus Berry', shortTag: 'Sweet · Golden' },
  { kind: 'paper_plane', label: 'Paper Plane', shortTag: 'Glides in Wind' },
  { kind: 'metal_bucket', label: 'Metal Bucket', shortTag: 'Conducts Sparks' },
  { kind: 'log', label: 'Timber Log', shortTag: 'Floats · Fuel' },
  { kind: 'tire', label: 'Rubber Tire', shortTag: 'Bouncy · Heavy' },
  { kind: 'trampoline', label: 'Spring Pad', shortTag: 'Launches High' },
  { kind: 'plushie', label: 'Poke Plush', shortTag: 'Soft · Floats' },
  { kind: 'firecracker', label: 'Firecracker', shortTag: 'Blast · Chain' },
  { kind: 'barrel', label: 'Oak Barrel', shortTag: 'Sturdy · Floats' },
];

let nextEntityId = 1;
export function resetEntityIdCounter() {
  nextEntityId = 1;
}
export function allocateEntityId() {
  return nextEntityId++;
}

export function createEntity(
  kind: EntityKind,
  x: number,
  y: number,
  z = 0,
  overrides?: Partial<PhysicsEntity>
): PhysicsEntity {
  const base: PhysicsEntity = {
    id: allocateEntityId(),
    kind,
    material: 'wood',
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    angle: Math.random() * Math.PI * 2,
    omega: 0,
    radius: 16,
    height: 18,
    mass: 2.0,
    restitution: 0.35,
    friction: 0.85,
    drag: 1.8,
    buoyancy: 1.2,
    flammability: 0.5,
    fragility: 0,
    conductivity: 0.05,
    temperature: 20,
    burnTimer: 0,
    charred: 0,
    isWet: 0,
    isElectrified: 0,
    isCooked: false,
    hitFlash: 0,
    squashX: 1,
    squashY: 1,
    skipCount: 0,
    broken: false,
    remove: false,
    inWater: false,
    hp: 100,
    age: 0,
    variant: Math.floor(Math.random() * 3),
  };

  switch (kind) {
    case 'crate':
      Object.assign(base, {
        material: 'wood', radius: 19, height: 22, mass: 3.0, restitution: 0.2,
        friction: 0.9, buoyancy: 1.45, flammability: 0.95, fragility: 360, angle: 0,
      });
      break;
    case 'barrel':
      Object.assign(base, {
        material: 'wood', radius: 17, height: 24, mass: 3.8, restitution: 0.28,
        friction: 0.72, buoyancy: 1.5, flammability: 0.85, fragility: 440,
      });
      break;
    case 'boulder':
      Object.assign(base, {
        material: 'stone', radius: 22, height: 22, mass: 10.5, restitution: 0.25,
        friction: 0.65, buoyancy: 0.22, flammability: 0, fragility: 0, conductivity: 0.1,
      });
      break;
    case 'rubber_ball':
      Object.assign(base, {
        material: 'rubber', radius: 12, height: 12, mass: 0.7, restitution: 0.88,
        friction: 0.45, drag: 0.9, buoyancy: 2.2, flammability: 0.15,
      });
      break;
    case 'soccer_ball':
      Object.assign(base, {
        material: 'rubber', radius: 13, height: 13, mass: 0.65, restitution: 0.82,
        friction: 0.42, drag: 0.85, buoyancy: 2.4, flammability: 0.2,
      });
      break;
    case 'ceramic_pot':
      Object.assign(base, {
        material: 'ceramic', radius: 14, height: 20, mass: 1.6, restitution: 0.12,
        friction: 0.88, buoyancy: 0.45, flammability: 0, fragility: 165, angle: 0,
      });
      break;
    case 'glass_bottle':
      Object.assign(base, {
        material: 'glass', radius: 10, height: 18, mass: 0.85, restitution: 0.2,
        friction: 0.6, buoyancy: 1.35, flammability: 0, fragility: 140,
      });
      break;
    case 'oran_berry':
      Object.assign(base, {
        material: 'organic', radius: 9, height: 9, mass: 0.35, restitution: 0.58,
        friction: 0.55, drag: 1.1, buoyancy: 1.5, flammability: 0.65,
      });
      break;
    case 'sitrus_berry':
      Object.assign(base, {
        material: 'organic', radius: 10, height: 10, mass: 0.4, restitution: 0.55,
        friction: 0.52, drag: 1.1, buoyancy: 1.55, flammability: 0.6,
      });
      break;
    case 'paper_plane':
      Object.assign(base, {
        material: 'paper', radius: 12, height: 8, mass: 0.12, restitution: 0.15,
        friction: 0.55, drag: 0.35, buoyancy: 1.6, flammability: 1.0,
      });
      break;
    case 'metal_bucket':
      Object.assign(base, {
        material: 'metal', radius: 14, height: 18, mass: 2.4, restitution: 0.3,
        friction: 0.72, buoyancy: 0.65, flammability: 0, conductivity: 1.0, angle: 0,
      });
      break;
    case 'log':
      Object.assign(base, {
        material: 'wood', radius: 15, height: 14, mass: 3.4, restitution: 0.2,
        friction: 0.8, buoyancy: 1.75, flammability: 0.95, fragility: 520,
      });
      break;
    case 'tire':
      Object.assign(base, {
        material: 'rubber', radius: 20, height: 12, mass: 4.2, restitution: 0.86,
        friction: 0.75, buoyancy: 1.35, flammability: 0.4,
      });
      break;
    case 'plushie':
      Object.assign(base, {
        material: 'plush', radius: 13, height: 16, mass: 0.45, restitution: 0.45,
        friction: 0.88, buoyancy: 1.9, flammability: 0.92, angle: 0,
      });
      break;
    case 'trampoline':
      Object.assign(base, {
        material: 'rubber', radius: 28, height: 8, mass: 12, restitution: 1.25,
        friction: 0.95, buoyancy: 1.1, flammability: 0.1, angle: 0,
      });
      break;
    case 'firecracker':
      Object.assign(base, {
        material: 'explosive', radius: 11, height: 14, mass: 0.6, restitution: 0.32,
        friction: 0.78, buoyancy: 1.0, flammability: 1.0, fuseTimer: 0, angle: 0,
      });
      break;
    case 'capture_sphere':
      Object.assign(base, {
        material: 'sphere', radius: 10, height: 10, mass: 0.55, restitution: 0.62,
        friction: 0.55, drag: 0.95, buoyancy: 1.45, flammability: 0, conductivity: 0.5,
        sphereState: 'idle', catchTarget: null, catchTimer: 0, catchWobbles: 0, catchMaxWobbles: 3,
      });
      break;
    case 'companion':
      Object.assign(base, {
        material: 'creature', radius: 14, height: 18, mass: 1.4, restitution: 0.35,
        friction: 0.7, drag: 2.2, buoyancy: 1.15, flammability: 0, conductivity: 1.0,
        angle: 0, facing: 0, aiState: 'follow', aiTimer: 0, mood: 'happy', moodTimer: 2,
        speciesName: 'Sparky', speciesColor: '#F5C52C', speciesAccent: '#C9442A', animPhase: 0,
      });
      break;
    case 'bird':
      Object.assign(base, {
        material: 'creature', radius: 11, height: 14, mass: 0.55, restitution: 0.4,
        friction: 0.6, drag: 1.6, buoyancy: 1.2, flammability: 0, angle: 0,
        facing: Math.random() * Math.PI * 2, aiState: 'wander', aiTimer: 1 + Math.random() * 2,
        mood: 'none', moodTimer: 0, speciesName: 'Pipwing', speciesColor: '#B57A4B', speciesAccent: '#F3DFC1',
        animPhase: Math.random() * 6,
      });
      break;
    case 'sprout_bug':
      Object.assign(base, {
        material: 'creature', radius: 11, height: 12, mass: 0.6, restitution: 0.5,
        friction: 0.65, drag: 2.0, buoyancy: 1.25, flammability: 0, angle: 0,
        facing: Math.random() * Math.PI * 2, aiState: 'wander', aiTimer: 1 + Math.random() * 2,
        mood: 'none', moodTimer: 0, speciesName: 'Leafwig', speciesColor: '#56AB56', speciesAccent: '#D96459',
        animPhase: Math.random() * 6,
      });
      break;
    case 'shell_turtle':
      Object.assign(base, {
        material: 'creature', radius: 13, height: 15, mass: 2.2, restitution: 0.35,
        friction: 0.8, drag: 2.1, buoyancy: 1.4, flammability: 0, angle: 0,
        facing: Math.random() * Math.PI * 2, aiState: 'wander', aiTimer: 2 + Math.random() * 2,
        mood: 'none', moodTimer: 0, speciesName: 'Dewshell', speciesColor: '#4A9BB8', speciesAccent: '#C48A47',
        animPhase: Math.random() * 6,
      });
      break;
    case 'ember_lizard':
      Object.assign(base, {
        material: 'creature', radius: 13, height: 16, mass: 1.5, restitution: 0.35,
        friction: 0.72, drag: 2.0, buoyancy: 1.1, flammability: 0, temperature: 65, angle: 0,
        facing: Math.random() * Math.PI * 2, aiState: 'wander', aiTimer: 1.5 + Math.random() * 2,
        mood: 'none', moodTimer: 0, speciesName: 'Cindertail', speciesColor: '#E57A39', speciesAccent: '#F8D486',
        animPhase: Math.random() * 6,
      });
      break;
    case 'pond_frog':
      Object.assign(base, {
        material: 'creature', radius: 11, height: 12, mass: 0.65, restitution: 0.45,
        friction: 0.6, drag: 1.8, buoyancy: 1.65, flammability: 0, conductivity: 0.25, angle: 0,
        facing: Math.random() * Math.PI * 2, aiState: 'hop', aiTimer: 1 + Math.random() * 1.5,
        mood: 'none', moodTimer: 0, speciesName: 'Ripplon', speciesColor: '#3A8FA6', speciesAccent: '#F4F1E1',
        animPhase: Math.random() * 6,
      });
      break;
  }

  if (overrides) {
    Object.assign(base, overrides);
  }
  return base;
}

export interface WorldData {
  paths: PathRect[];
  waterZones: WaterZone[];
  bridges: BridgeZone[];
  statics: StaticRect[];
  npcs: NpcEntity[];
  campfires: Campfire[];
  trees: WorldTree[];
  grassPatches: TallGrassPatch[];
  entities: PhysicsEntity[];
  ropes: RopeLink[];
  clouds: WorldCloud[];
}

function makeGrassPatch(id: number, x: number, y: number, w: number, h: number): TallGrassPatch {
  const blades = [];
  const stepX = 18;
  const stepY = 17;
  for (let gy = 10; gy < h - 6; gy += stepY) {
    for (let gx = 10; gx < w - 6; gx += stepX) {
      const jitterX = (Math.random() - 0.5) * 9;
      const jitterY = (Math.random() - 0.5) * 7;
      blades.push({
        rx: gx + jitterX,
        ry: gy + jitterY,
        h: 13 + Math.random() * 7,
        bendX: 0,
        bendY: 0,
        vbX: 0,
        vbY: 0,
        burn: 0,
        phase: Math.random() * Math.PI * 2,
        shade: (Math.random() - 0.5) * 0.14,
      });
    }
  }
  return { id, x, y, w, h, blades };
}

export function buildWorld(): WorldData {
  resetEntityIdCounter();

  const paths: PathRect[] = [
    // Pallet Hamlet cobblestone plaza
    { x: 170, y: 520, w: 500, h: 110, kind: 'cobble' },
    { x: 255, y: 310, w: 85, h: 240, kind: 'cobble' },
    { x: 520, y: 310, w: 85, h: 240, kind: 'cobble' },
    { x: 400, y: 620, w: 90, h: 310, kind: 'cobble' },
    // Route 1 dirt trail going east through orchard and past pond
    { x: 660, y: 545, w: 690, h: 74, kind: 'dirt' },
    { x: 1330, y: 420, w: 80, h: 480, kind: 'dirt' },
    { x: 1340, y: 810, w: 620, h: 72, kind: 'dirt' },
    // North meadow lane
    { x: 960, y: 180, w: 72, h: 380, kind: 'dirt' },
    { x: 960, y: 180, w: 960, h: 68, kind: 'dirt' },
    // Sandy shore aprons around pond
    { x: 740, y: 760, w: 460, h: 320, kind: 'sand' },
    // Lab courtyard deck
    { x: 290, y: 920, w: 320, h: 86, kind: 'deck' },
    // Orchard clearing dirt
    { x: 1620, y: 430, w: 190, h: 160, kind: 'dirt' },
    // Paths to Healing Center, Mart, and the 3 Gyms!
    { x: 400, y: 1000, w: 90, h: 205, kind: 'cobble' },
    { x: 170, y: 1055, w: 250, h: 72, kind: 'cobble' },
    { x: 1410, y: 200, w: 150, h: 90, kind: 'cobble' },
    { x: 1210, y: 745, w: 145, h: 72, kind: 'cobble' },
    { x: 1695, y: 1185, w: 245, h: 85, kind: 'cobble' },
    { x: 1765, y: 880, w: 72, h: 130, kind: 'dirt' },
  ];

  const waterZones: WaterZone[] = [
    // Main crystal pond in the heart of Pallet Orchard
    { id: 'pond', x: 785, y: 800, w: 370, h: 240, flowX: 16, flowY: 6, depth: 0.9, kind: 'pond', electrified: 0 },
    // Flowing southern creek draining from pond down & right
    { id: 'creek_south', x: 920, y: 1030, w: 110, h: 440, flowX: 8, flowY: 65, depth: 0.65, kind: 'creek', electrified: 0 },
    // Small bubbling spring brook in the northeast ridge
    { id: 'brook_east', x: 1660, y: 1020, w: 290, h: 110, flowX: -52, flowY: 0, depth: 0.6, kind: 'creek', electrified: 0 },
  ];

  const bridges: BridgeZone[] = [
    // Wooden footbridge crossing the southern creek
    { x: 895, y: 1135, w: 160, h: 72, horizontal: true },
    // Fishing pier jutting into the pond
    { x: 748, y: 882, w: 108, h: 52, horizontal: true },
    // Narrow bridge across the east brook
    { x: 1765, y: 995, w: 68, h: 160, horizontal: false },
  ];

  const statics: StaticRect[] = [
    // Red's House (left)
    { id: 'red_house', x: 165, y: 205, w: 195, h: 132, kind: 'building', roofColor: '#C84B3A', wallColor: '#F3E9D2', label: "Ash's Home", solid: true, height: 48 },
    // Rival's House (right)
    { id: 'rival_house', x: 465, y: 205, w: 195, h: 132, kind: 'building', roofColor: '#486B8A', wallColor: '#ECE6DA', label: "Gary's Home", solid: true, height: 48 },
    // Oak's Research Lab
    { id: 'oaks_lab', x: 255, y: 725, w: 330, h: 185, kind: 'lab', roofColor: '#5B7F66', wallColor: '#F0ECE0', label: "Oak's Lab", solid: true, height: 64 },
    // White wooden fences bordering Pallet Hamlet
    { id: 'fence_1', x: 145, y: 635, w: 210, h: 16, kind: 'fence', solid: true },
    { id: 'fence_2', x: 520, y: 635, w: 135, h: 16, kind: 'fence', solid: true },
    { id: 'fence_3', x: 145, y: 170, w: 540, h: 16, kind: 'fence', solid: true },
    { id: 'fence_4', x: 145, y: 185, w: 16, h: 455, kind: 'fence', solid: true },
    { id: 'fence_5', x: 1205, y: 500, w: 115, h: 16, kind: 'fence', solid: true },
    // Mailboxes & signs
    { id: 'mail_1', x: 372, y: 318, w: 20, h: 24, kind: 'mailbox', solid: true },
    { id: 'mail_2', x: 432, y: 318, w: 20, h: 24, kind: 'mailbox', solid: true },
    { id: 'sign_town', x: 648, y: 512, w: 24, h: 24, kind: 'sign', label: 'Route 1 →', solid: true },
    { id: 'sign_pond', x: 750, y: 775, w: 24, h: 24, kind: 'sign', label: 'Orchard Pond', solid: true },
    // Tether anchor post near Route 1 meadow
    { id: 'tether_post_1', x: 1495, y: 625, w: 18, h: 18, kind: 'post', solid: true },
    { id: 'tether_post_2', x: 615, y: 890, w: 18, h: 18, kind: 'post', solid: true },
    // Healing Center & Mart Kiosk in Pallet Hamlet
    { id: 'heal_center', x: 125, y: 945, w: 120, h: 92, kind: 'center', roofColor: '#D65045', wallColor: '#F8F6F2', label: 'Center', solid: true, height: 42 },
    { id: 'mart_shop', x: 615, y: 390, w: 105, h: 72, kind: 'mart', roofColor: '#3675B5', wallColor: '#F6F4EF', label: 'Mart', solid: true, height: 34 },
    // 3 Kanto-Inspired Gym Arenas!
    { id: 'gym_stone', x: 1295, y: 75, w: 195, h: 122, kind: 'gym', roofColor: '#7D6E5D', wallColor: '#E8E2D5', accentColor: '#C4AE8D', badgeIcon: 'rock', label: 'Stone Gym', solid: true, height: 56 },
    { id: 'gym_cascade', x: 1170, y: 585, w: 175, h: 112, kind: 'gym', roofColor: '#3885BA', wallColor: '#EAF4FA', accentColor: '#9CD8F5', badgeIcon: 'water', label: 'Cascade Gym', solid: true, height: 52 },
    { id: 'gym_thunder', x: 1720, y: 1255, w: 195, h: 122, kind: 'gym', roofColor: '#B88920', wallColor: '#F7F1DE', accentColor: '#FFE478', badgeIcon: 'electric', label: 'Thunder Gym', solid: true, height: 56 },
  ];

  const npcs: NpcEntity[] = [
    {
      id: 'mom',
      name: 'Mom',
      role: 'mom',
      x: 268,
      y: 356,
      shirtColor: '#C96D59',
      hairColor: '#5C3A24',
      greeting: 'Have fun exploring Pallet Hamlet! If Sparky gets tired, stop by the Center just south of the Lab.',
    },
    {
      id: 'prof_oak',
      name: 'Prof. Oak',
      role: 'professor',
      x: 412,
      y: 938,
      shirtColor: '#EAE6DB',
      hairColor: '#8B8E8A',
      greeting: 'Welcome to my sandbox research field! Catch wild creatures with Capture Spheres, test physics, and earn all 3 Gym Badges.',
    },
    {
      id: 'nurse_joy',
      name: 'Nurse Joy',
      role: 'nurse',
      x: 185,
      y: 1058,
      shirtColor: '#E699A8',
      hairColor: '#C95A7A',
      greeting: 'Welcome to the Healing Center! Let me restore your entire team to full health and PP.',
    },
    {
      id: 'mart_clerk',
      name: 'Mart Clerk',
      role: 'mart',
      x: 668,
      y: 478,
      shirtColor: '#3876B5',
      hairColor: '#3B2F28',
      hatColor: '#2B5B8F',
      greeting: 'Need extra Capture Spheres, Field Potions, or berries? Spend coins earned from battles!',
    },
    {
      id: 'rival_gary',
      name: 'Gary',
      role: 'rival',
      x: 530,
      y: 365,
      shirtColor: '#5A4B7A',
      hairColor: '#7C4B2C',
      greeting: 'Smell ya later! Think your team is strong enough? Let us settle it with a battle right now!',
      defeatedLine: 'Hmph! Not bad. Go challenge Brock at Stone Gym north of Route 1 next!',
    },
    {
      id: 'leader_brock',
      name: 'Brock',
      role: 'gym_leader',
      x: 1392,
      y: 222,
      shirtColor: '#7D6A4E',
      hairColor: '#3E2E22',
      badgeId: 'boulder',
      greeting: 'My rock-solid defenses will stop any careless attack! Ready for the Stone Gym challenge?',
      defeatedLine: 'Your bond with your team is stronger than granite. Keep shining with the Boulder Badge!',
    },
    {
      id: 'leader_misty',
      name: 'Misty',
      role: 'gym_leader',
      x: 1258,
      y: 722,
      shirtColor: '#E6B83E',
      hairColor: '#D66D29',
      badgeId: 'cascade',
      greeting: 'Water flows around every obstacle! Can your team keep up with my Cascade Gym waves?',
      defeatedLine: 'Whoa, you splashed right past me! Wear the Cascade Badge with pride!',
    },
    {
      id: 'leader_surge',
      name: 'Lt. Surge',
      role: 'gym_leader',
      x: 1816,
      y: 1232,
      shirtColor: '#4A5D3B',
      hairColor: '#D9AE38',
      badgeId: 'thunder',
      greeting: 'Hey kid! Hope you brought insulated boots—my Thunder Gym jolts challengers sky-high!',
      defeatedLine: 'Shocking defeat! You earned the Thunder Badge fair and square!',
    },
  ];

  const campfires: Campfire[] = [
    // Orchard campfire spot (right beside the pond)
    { id: 1, x: 1235, y: 870, radius: 22, intensity: 1.0, fuel: 100, emberPhase: 0 },
    // Route 1 campsite clearing
    { id: 2, x: 1715, y: 510, radius: 22, intensity: 0.75, fuel: 100, emberPhase: 1.7 },
  ];

  const trees: WorldTree[] = [
    // Perimeter & orchard fruit trees
    { id: 1, x: 80, y: 120, trunkRadius: 14, canopyRadius: 46, hasBerries: false, berryKind: 'oran_berry', berryCount: 0, shake: 0, swayOffset: 0.1, tint: '#3F7D47' },
    { id: 2, x: 80, y: 320, trunkRadius: 14, canopyRadius: 48, hasBerries: true, berryKind: 'oran_berry', berryCount: 3, shake: 0, swayOffset: 1.1, tint: '#46874B' },
    { id: 3, x: 80, y: 540, trunkRadius: 14, canopyRadius: 44, hasBerries: false, berryKind: 'oran_berry', berryCount: 0, shake: 0, swayOffset: 2.3, tint: '#3A7443' },
    { id: 4, x: 80, y: 820, trunkRadius: 15, canopyRadius: 50, hasBerries: true, berryKind: 'sitrus_berry', berryCount: 3, shake: 0, swayOffset: 3.1, tint: '#4B8E4E' },
    { id: 5, x: 120, y: 1120, trunkRadius: 15, canopyRadius: 52, hasBerries: false, berryKind: 'oran_berry', berryCount: 0, shake: 0, swayOffset: 0.7, tint: '#3F7D47' },
    { id: 6, x: 260, y: 1220, trunkRadius: 14, canopyRadius: 48, hasBerries: true, berryKind: 'oran_berry', berryCount: 3, shake: 0, swayOffset: 1.9, tint: '#4B8E4E' },
    { id: 7, x: 470, y: 1260, trunkRadius: 14, canopyRadius: 48, hasBerries: false, berryKind: 'oran_berry', berryCount: 0, shake: 0, swayOffset: 2.8, tint: '#3A7443' },
    // Orchard cluster above pond
    { id: 8, x: 785, y: 245, trunkRadius: 14, canopyRadius: 46, hasBerries: true, berryKind: 'oran_berry', berryCount: 4, shake: 0, swayOffset: 0.4, tint: '#4B8E4E' },
    { id: 9, x: 865, y: 365, trunkRadius: 14, canopyRadius: 44, hasBerries: true, berryKind: 'sitrus_berry', berryCount: 3, shake: 0, swayOffset: 1.5, tint: '#549650' },
    { id: 10, x: 1120, y: 335, trunkRadius: 14, canopyRadius: 48, hasBerries: true, berryKind: 'oran_berry', berryCount: 3, shake: 0, swayOffset: 2.1, tint: '#448249' },
    { id: 11, x: 1225, y: 255, trunkRadius: 15, canopyRadius: 50, hasBerries: true, berryKind: 'sitrus_berry', berryCount: 4, shake: 0, swayOffset: 0.9, tint: '#4C8F4B' },
    // Trees framing the Route 1 ridge
    { id: 12, x: 1510, y: 120, trunkRadius: 15, canopyRadius: 50, hasBerries: false, berryKind: 'oran_berry', berryCount: 0, shake: 0, swayOffset: 1.2, tint: '#3D7845' },
    { id: 13, x: 1680, y: 110, trunkRadius: 15, canopyRadius: 48, hasBerries: true, berryKind: 'oran_berry', berryCount: 3, shake: 0, swayOffset: 2.6, tint: '#4B8E4E' },
    { id: 14, x: 1960, y: 160, trunkRadius: 16, canopyRadius: 52, hasBerries: false, berryKind: 'oran_berry', berryCount: 0, shake: 0, swayOffset: 0.3, tint: '#3A7443' },
    { id: 15, x: 2070, y: 390, trunkRadius: 15, canopyRadius: 50, hasBerries: true, berryKind: 'sitrus_berry', berryCount: 3, shake: 0, swayOffset: 1.8, tint: '#4B8E4E' },
    { id: 16, x: 2060, y: 690, trunkRadius: 15, canopyRadius: 48, hasBerries: false, berryKind: 'oran_berry', berryCount: 0, shake: 0, swayOffset: 2.9, tint: '#3F7D47' },
    { id: 17, x: 2050, y: 1090, trunkRadius: 15, canopyRadius: 50, hasBerries: true, berryKind: 'oran_berry', berryCount: 3, shake: 0, swayOffset: 0.5, tint: '#46874B' },
    { id: 18, x: 1300, y: 1280, trunkRadius: 15, canopyRadius: 50, hasBerries: false, berryKind: 'oran_berry', berryCount: 0, shake: 0, swayOffset: 1.4, tint: '#3A7443' },
    { id: 19, x: 1530, y: 1320, trunkRadius: 15, canopyRadius: 48, hasBerries: true, berryKind: 'sitrus_berry', berryCount: 3, shake: 0, swayOffset: 2.2, tint: '#4B8E4E' },
    { id: 20, x: 1120, y: 685, trunkRadius: 13, canopyRadius: 42, hasBerries: true, berryKind: 'oran_berry', berryCount: 3, shake: 0, swayOffset: 3.5, tint: '#4D904C' },
  ];

  const grassPatches: TallGrassPatch[] = [
    makeGrassPatch(1, 1080, 410, 155, 110),
    makeGrassPatch(2, 1465, 290, 210, 130),
    makeGrassPatch(3, 1480, 680, 230, 115),
    makeGrassPatch(4, 1795, 600, 195, 155),
    makeGrassPatch(5, 1420, 960, 190, 165),
    makeGrassPatch(6, 610, 1080, 210, 145),
    makeGrassPatch(7, 1140, 1055, 220, 140),
  ];

  const entities: PhysicsEntity[] = [];
  const ropes: RopeLink[] = [];

  // Companion spark mouse right beside Pallet Plaza!
  entities.push(createEntity('companion', 445, 558));

  // Pallet Hamlet everyday interactive objects
  entities.push(
    createEntity('soccer_ball', 495, 578),
    createEntity('rubber_ball', 360, 565),
    createEntity('crate', 235, 365),
    createEntity('crate', 278, 368),
    createEntity('ceramic_pot', 195, 365),
    createEntity('ceramic_pot', 625, 365),
    createEntity('ceramic_pot', 330, 960),
    createEntity('glass_bottle', 370, 965),
    createEntity('plushie', 300, 552),
    createEntity('metal_bucket', 565, 955),
    createEntity('paper_plane', 465, 455),
    createEntity('tire', 605, 505),
    createEntity('capture_sphere', 435, 945),
    createEntity('capture_sphere', 465, 945),
    createEntity('capture_sphere', 495, 945),
  );

  // Orchard & Pond floating/岸 objects
  entities.push(
    createEntity('log', 925, 895),
    createEntity('crate', 1020, 935),
    createEntity('rubber_ball', 875, 955),
    createEntity('glass_bottle', 1065, 855),
    createEntity('metal_bucket', 1175, 845),
    createEntity('oran_berry', 1190, 895),
    createEntity('sitrus_berry', 1210, 912),
    createEntity('oran_berry', 835, 420),
    createEntity('sitrus_berry', 895, 412),
    createEntity('log', 1280, 910),
    createEntity('ceramic_pot', 1275, 825),
  );

  // Route 1 physics playground (crates, boulders, barrels, trampoline, firecrackers, tethered ball!)
  entities.push(
    createEntity('boulder', 1395, 320),
    createEntity('boulder', 1620, 365),
    createEntity('boulder', 1860, 445),
    createEntity('crate', 1550, 520),
    createEntity('crate', 1592, 522),
    createEntity('crate', 1570, 478),
    createEntity('barrel', 1650, 520),
    createEntity('barrel', 1658, 560),
    createEntity('trampoline', 1390, 625),
    createEntity('tire', 1425, 720),
    createEntity('paper_plane', 1540, 620),
    createEntity('firecracker', 1765, 535),
    createEntity('firecracker', 1795, 545),
    createEntity('soccer_ball', 1495, 705),
    createEntity('glass_bottle', 1740, 468),
    createEntity('ceramic_pot', 1690, 455),
    createEntity('oran_berry', 1720, 565),
  );

  // Pre-attach a fun tether ball to post 1!
  const tetherBall = createEntity('rubber_ball', 1555, 625, 0, { radius: 13, mass: 0.9 });
  entities.push(tetherBall);
  ropes.push({
    id: 1,
    aId: null,
    bId: tetherBall.id,
    ax: 1504,
    ay: 634,
    restLength: 62,
    stiffness: 18,
    color: '#D8C79B',
  });

  // Pre-attach a bucket to lab post 2
  const labCrate = createEntity('crate', 672, 920);
  entities.push(labCrate);
  ropes.push({
    id: 2,
    aId: null,
    bId: labCrate.id,
    ax: 624,
    ay: 899,
    restLength: 62,
    stiffness: 16,
    color: '#D8C79B',
  });

  // Roaming wild creatures across the meadow, pond, and ridge
  entities.push(
    createEntity('bird', 760, 515),
    createEntity('bird', 1140, 455),
    createEntity('bird', 1560, 355),
    createEntity('sprout_bug', 1160, 480),
    createEntity('sprout_bug', 1525, 735),
    createEntity('sprout_bug', 1865, 675),
    createEntity('shell_turtle', 1015, 765),
    createEntity('shell_turtle', 1205, 1110),
    createEntity('ember_lizard', 1765, 495),
    createEntity('ember_lizard', 1525, 1040),
    createEntity('pond_frog', 890, 990),
    createEntity('pond_frog', 1070, 915),
    createEntity('pond_frog', 1785, 1055),
  );

  // Drifting sunlit clouds
  const clouds: WorldCloud[] = [];
  for (let i = 0; i < 7; i++) {
    clouds.push({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      rx: 120 + Math.random() * 140,
      ry: 55 + Math.random() * 55,
      speed: 14 + Math.random() * 14,
      alpha: 0.08 + Math.random() * 0.05,
    });
  }

  return {
    paths,
    waterZones,
    bridges,
    statics,
    npcs,
    campfires,
    trees,
    grassPatches,
    entities,
    ropes,
    clouds,
  };
}
