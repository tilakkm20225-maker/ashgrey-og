export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED';

export type WeatherMode = 'sunny' | 'windy' | 'rainy' | 'stormy';
export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';

export type ToolId =
  | 'hand'
  | 'ball'
  | 'bike'
  | 'spawn'
  | 'spark'
  | 'water'
  | 'wind'
  | 'rope'
  | 'match';

export type MaterialKind =
  | 'wood'
  | 'stone'
  | 'rubber'
  | 'ceramic'
  | 'glass'
  | 'metal'
  | 'organic'
  | 'paper'
  | 'plush'
  | 'explosive'
  | 'creature'
  | 'sphere';

export type EntityKind =
  | 'crate'
  | 'barrel'
  | 'boulder'
  | 'rubber_ball'
  | 'soccer_ball'
  | 'ceramic_pot'
  | 'glass_bottle'
  | 'oran_berry'
  | 'sitrus_berry'
  | 'paper_plane'
  | 'metal_bucket'
  | 'log'
  | 'tire'
  | 'plushie'
  | 'trampoline'
  | 'firecracker'
  | 'capture_sphere'
  | 'companion'
  | 'bird'
  | 'sprout_bug'
  | 'shell_turtle'
  | 'ember_lizard'
  | 'pond_frog';

export interface PhysicsEntity {
  id: number;
  kind: EntityKind;
  material: MaterialKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  angle: number;
  omega: number;
  radius: number;
  height: number; // visual height for shadow/render
  mass: number;
  restitution: number;
  friction: number;
  drag: number;
  buoyancy: number; // > 1 floats strongly, < 1 sinks
  flammability: number; // 0 = non-flammable, 1 = very flammable
  fragility: number; // impulse threshold to break (0 = unbreakable)
  conductivity: number; // 0..1
  temperature: number; // ambient ~20, ignition >= 100
  burnTimer: number; // > 0 means currently on fire
  charred: number; // 0..1 soot / cooked level
  isWet: number; // 0..1 wetness
  isElectrified: number; // > 0 shock timer
  isCooked: boolean;
  hitFlash: number;
  squashX: number;
  squashY: number;
  skipCount: number;
  broken: boolean;
  remove: boolean;
  inWater: boolean;
  hp: number;
  // For capture spheres
  sphereState?: 'thrown' | 'catching' | 'caught' | 'idle' | 'broke_free';
  catchTarget?: CreatureCatchData | null;
  catchTimer?: number;
  catchWobbles?: number;
  catchMaxWobbles?: number;
  // For creatures
  facing?: number; // radians
  aiTimer?: number;
  aiState?: 'idle' | 'wander' | 'flee' | 'curious' | 'follow' | 'warm' | 'sleep' | 'hop';
  mood?: 'happy' | 'startled' | 'curious' | 'sleepy' | 'none';
  moodTimer?: number;
  speciesName?: string;
  speciesColor?: string;
  speciesAccent?: string;
  animPhase?: number;
  // For firecracker
  fuseTimer?: number;
  // For anchored props
  isStatic?: boolean;
  heldByPlayer?: boolean;
  variant?: number;
  label?: string;
  age?: number;
  // Trail / last splash
  lastRippleTime?: number;
}

export interface CreatureCatchData {
  kind: EntityKind;
  name: string;
  color: string;
  accent: string;
}

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facingX: number;
  facingY: number;
  angle: number;
  onBike: boolean;
  walkPhase: number;
  stepTimer: number;
  squashX: number;
  squashY: number;
  heldEntityId: number | null;
  throwCharge: number;
  chargingThrow: boolean;
  bellCooldown: number;
  sparkCooldown: number;
  waterCooldown: number;
  dashCooldown: number;
  inWater: boolean;
  surface: 'grass' | 'dirt' | 'cobble' | 'wood' | 'water' | 'sand';
}

export interface RopeLink {
  id: number;
  aId: number | null; // null = static anchor point at (ax, ay)
  bId: number;
  ax: number;
  ay: number;
  restLength: number;
  stiffness: number;
  color: string;
}

export interface StaticRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'building' | 'fence' | 'lab' | 'sign' | 'mailbox' | 'post' | 'gym' | 'center' | 'mart';
  roofColor?: string;
  wallColor?: string;
  label?: string;
  accentColor?: string;
  badgeIcon?: 'rock' | 'water' | 'electric';
  solid: boolean;
  height?: number;
}

export interface WaterZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  flowX: number;
  flowY: number;
  depth: number; // 0..1
  kind: 'pond' | 'creek';
  electrified: number; // > 0 when sparked
}

export interface BridgeZone {
  x: number;
  y: number;
  w: number;
  h: number;
  horizontal: boolean;
}

export interface PathRect {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'cobble' | 'dirt' | 'sand' | 'deck';
}

export interface Puddle {
  id: number;
  x: number;
  y: number;
  radius: number;
  targetRadius: number;
  life: number;
  electrified: number;
}

export interface Campfire {
  id: number;
  x: number;
  y: number;
  radius: number;
  intensity: number; // 0 = extinguished, 1 = roaring
  fuel: number;
  emberPhase: number;
}

export interface WorldTree {
  id: number;
  x: number;
  y: number;
  trunkRadius: number;
  canopyRadius: number;
  hasBerries: boolean;
  berryKind: 'oran_berry' | 'sitrus_berry';
  berryCount: number;
  shake: number;
  swayOffset: number;
  tint: string;
}

export interface TallGrassPatch {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  blades: GrassBlade[];
}

export interface GrassBlade {
  rx: number;
  ry: number;
  h: number;
  bendX: number;
  bendY: number;
  vbX: number;
  vbY: number;
  burn: number; // 0..1
  phase: number;
  shade: number;
}

export interface SootDecal {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

export interface TireMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

export interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  gravity: number;
  drag: number;
  kind: 'dust' | 'spark' | 'flame' | 'smoke' | 'steam' | 'water' | 'leaf' | 'shard' | 'splinter' | 'star' | 'heart' | 'bubble' | 'firefly' | 'rain';
  angle: number;
  omega: number;
  splashOnGround?: boolean;
}

export interface FloatingSign {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface LightningBolt {
  points: { x: number; y: number }[];
  life: number;
  maxLife: number;
  color: string;
  width: number;
}

export interface WorldCloud {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  alpha: number;
}

export interface DiscoveryDef {
  id: string;
  title: string;
  hint: string;
}

export interface SpawnItemDef {
  kind: EntityKind;
  label: string;
  shortTag: string;
}

export type ElementType = 'normal' | 'electric' | 'water' | 'fire' | 'grass' | 'rock' | 'flying';

export interface MoveDef {
  id: string;
  name: string;
  type: ElementType;
  power: number;
  accuracy: number;
  maxPp: number;
}

export interface PartyMember {
  uid: string;
  kind: EntityKind;
  name: string;
  type: ElementType;
  color: string;
  accent: string;
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  moves: { def: MoveDef; pp: number }[];
}

export interface BagInventory {
  spheres: number;
  potions: number;
  oranBerries: number;
  sitrusBerries: number;
}

export interface NpcEntity {
  id: string;
  name: string;
  role: 'professor' | 'mom' | 'nurse' | 'mart' | 'rival' | 'gym_leader';
  x: number;
  y: number;
  shirtColor: string;
  hairColor: string;
  hatColor?: string;
  badgeId?: 'boulder' | 'cascade' | 'thunder';
  greeting: string;
  defeatedLine?: string;
}

export interface BadgeDef {
  id: 'boulder' | 'cascade' | 'thunder';
  name: string;
  leader: string;
  type: ElementType;
  color: string;
  accent: string;
}

export interface BattleState {
  mode: 'wild' | 'trainer' | 'gym';
  opponentName: string;
  opponentTitle: string;
  opponentId?: string;
  badgeId?: 'boulder' | 'cascade' | 'thunder';
  rewardCoins: number;
  enemyTeam: PartyMember[];
  enemyIndex: number;
  playerIndex: number;
  phase: 'player_turn' | 'animating' | 'enemy_turn' | 'victory' | 'defeat' | 'caught';
  log: string;
  playerAnim: 'none' | 'attack' | 'hit' | 'heal';
  enemyAnim: 'none' | 'attack' | 'hit' | 'catch';
  menu: 'root' | 'fight' | 'bag' | 'party';
}

export interface DialogueState {
  npcId: string;
  speaker: string;
  role: NpcEntity['role'];
  text: string;
  canBattle: boolean;
  isShop: boolean;
  isHealer: boolean;
  badgeEarned?: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  zoneName: string;
  activeTool: ToolId;
  spawnKind: EntityKind;
  weather: WeatherMode;
  timeOfDay: TimeOfDay;
  muted: boolean;
  onBike: boolean;
  caughtCount: number;
  caughtList: CreatureCatchData[];
  discoveredIds: string[];
  totalDiscoveries: number;
  latestDiscovery: DiscoveryDef | null;
  activeObjectsCount: number;
  windStrength: number;
  fpsTip: string;
  promptHint: string | null;
  ropePending: boolean;
  // RPG state
  coins: number;
  badges: ('boulder' | 'cascade' | 'thunder')[];
  party: PartyMember[];
  bag: BagInventory;
  nearNpc: { id: string; name: string; actionLabel: string } | null;
  battle: BattleState | null;
  dialogue: DialogueState | null;
  playerX: number;
  playerY: number;
}
