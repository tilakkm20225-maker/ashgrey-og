import { soundFX } from './audio';
import {
  addBolt,
  addFloatingSign,
  addOrGrowPuddle,
  addRipple,
  addTireMark,
  createParticlePool,
  getSurfaceAt,
  getWaterZoneAt,
  getZoneName,
  GRAVITY,
  shakeTree,
  SimEffects,
  spawnParticle,
  stepSimulation,
  triggerElectricPulse,
} from './physics';
import { renderGame } from './renderer';
import {
  buildTrainerTeam,
  createPartyMember,
  getTypeMultiplier,
  SHOP_ITEMS,
} from './rpgData';
import {
  BagInventory,
  BattleState,
  CreatureCatchData,
  DialogueState,
  DiscoveryDef,
  EntityKind,
  FloatingSign,
  GamePhase,
  HudSnapshot,
  LightningBolt,
  NpcEntity,
  Particle,
  PartyMember,
  PlayerState,
  Puddle,
  Ripple,
  SootDecal,
  TimeOfDay,
  TireMark,
  ToolId,
  WeatherMode,
} from './types';
import { buildWorld, createEntity, DISCOVERIES, WORLD_H, WORLD_W, WorldData } from './worldGen';

const STORAGE_KEY = 'ashgray_sandbox_save_v2';

interface SaveData {
  discoveredIds: string[];
  caughtList: CreatureCatchData[];
  coins?: number;
  badges?: ('boulder' | 'cascade' | 'thunder')[];
  defeatedTrainers?: string[];
  bag?: BagInventory;
  party?: PartyMember[];
}

export class SandboxEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snap: HudSnapshot) => void;

  private phase: GamePhase = 'TITLE_MENU';
  private world: WorldData;
  private player: PlayerState;
  private particles: Particle[] = createParticlePool();
  private ripples: Ripple[] = [];
  private soot: SootDecal[] = [];
  private tireMarks: TireMark[] = [];
  private signs: FloatingSign[] = [];
  private bolts: LightningBolt[] = [];
  private puddles: Puddle[] = [];

  private activeTool: ToolId = 'hand';
  private spawnKind: EntityKind = 'crate';
  private weather: WeatherMode = 'sunny';
  private timeOfDay: TimeOfDay = 'afternoon';

  private caughtList: CreatureCatchData[] = [];
  private discoveredIds: Set<string> = new Set();
  private latestDiscovery: DiscoveryDef | null = null;
  private discoveryTimer = 0;

  // RPG State
  private coins = 150;
  private badges: ('boulder' | 'cascade' | 'thunder')[] = [];
  private defeatedTrainers: Set<string> = new Set();
  private bag: BagInventory = { spheres: 6, potions: 3, oranBerries: 3, sitrusBerries: 1 };
  private party: PartyMember[] = [];
  private nearNpc: NpcEntity | null = null;
  private battle: BattleState | null = null;
  private dialogue: DialogueState | null = null;
  private grassEncounterTimer = 5.5;
  private battleAnimTimers: number[] = [];

  private keys = new Set<string>();
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseWorldX = 500;
  private mouseWorldY = 500;
  private mouseDown = false;
  private hoverEntityId: number | null = null;
  private ropeAnchor: { id: number | null; x: number; y: number } | null = null;

  private camX = 860;
  private camY = 760;
  private zoom = 1.08;
  private targetZoom = 1.08;
  private shakeMag = 0;
  private hitstopTimer = 0;
  private stormFlash = 0;
  private stormTimer = 6;
  private time = 0;

  private windAngle = 0.2;
  private windTargetMag = 24;
  private windMag = 24;
  private windShiftTimer = 5;

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private snapTimer = 0;
  private nextRopeId = 100;

  private fx: SimEffects;

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not acquire 2D canvas context');
    this.ctx = context;
    this.onSnapshot = onSnapshot;

    this.loadSave();
    if (this.party.length === 0) {
      this.party = [createPartyMember('companion', 5, 'Sparky')];
    }
    this.world = buildWorld();
    this.player = this.createInitialPlayer();

    this.fx = {
      particles: this.particles,
      ripples: this.ripples,
      soot: this.soot,
      tireMarks: this.tireMarks,
      signs: this.signs,
      bolts: this.bolts,
      puddles: this.puddles,
      addShake: (a) => { this.shakeMag = Math.min(14, Math.max(this.shakeMag, a)); },
      addHitstop: (ms) => { this.hitstopTimer = Math.max(this.hitstopTimer, ms / 1000); },
      unlockDiscovery: (id) => this.unlockDiscovery(id),
      onCreatureCaught: (data) => {
        this.caughtList.push(data);
        if (this.party.length < 6) {
          this.party.push(
            createPartyMember(data.kind, Math.max(3, Math.min(7, this.party[0]?.level ?? 4)), data.name, undefined, data.color, data.accent)
          );
        }
        this.coins += 30;
        this.persistSave();
        this.emitSnapshot();
      },
    };

    this.handleResize();
    this.bindEvents();
    this.emitSnapshot();
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private createInitialPlayer(): PlayerState {
    return {
      x: 415,
      y: 560,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facingX: 1,
      facingY: 0,
      angle: 0,
      onBike: false,
      walkPhase: 0,
      stepTimer: 0,
      squashX: 1,
      squashY: 1,
      heldEntityId: null,
      throwCharge: 0,
      chargingThrow: false,
      bellCooldown: 0,
      sparkCooldown: 0,
      waterCooldown: 0,
      dashCooldown: 0,
      inWater: false,
      surface: 'cobble',
    };
  }

  private loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('ashgray_sandbox_save_v1');
      if (!raw) return;
      const parsed = JSON.parse(raw) as SaveData;
      if (Array.isArray(parsed.discoveredIds)) {
        this.discoveredIds = new Set(parsed.discoveredIds);
      }
      if (Array.isArray(parsed.caughtList)) {
        this.caughtList = parsed.caughtList;
      }
      if (typeof parsed.coins === 'number') this.coins = parsed.coins;
      if (Array.isArray(parsed.badges)) this.badges = parsed.badges;
      if (Array.isArray(parsed.defeatedTrainers)) {
        this.defeatedTrainers = new Set(parsed.defeatedTrainers);
      }
      if (parsed.bag) this.bag = { ...this.bag, ...parsed.bag };
      if (Array.isArray(parsed.party) && parsed.party.length > 0) {
        this.party = parsed.party;
      }
    } catch {
      // Ignore invalid save
    }
  }

  private persistSave() {
    try {
      const data: SaveData = {
        discoveredIds: Array.from(this.discoveredIds),
        caughtList: this.caughtList.slice(-30),
        coins: this.coins,
        badges: this.badges,
        defeatedTrainers: Array.from(this.defeatedTrainers),
        bag: this.bag,
        party: this.party,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota error
    }
  }

  private unlockDiscovery(id: string) {
    if (this.discoveredIds.has(id)) return;
    const def = DISCOVERIES.find(d => d.id === id);
    if (!def) return;
    this.discoveredIds.add(id);
    this.coins += 25;
    this.latestDiscovery = def;
    this.discoveryTimer = 4.2;
    soundFX.playDiscovery();
    this.persistSave();
    this.emitSnapshot();
  }

  // Public API for React controls
  public startGame() {
    soundFX.unlock();
    this.phase = 'PLAYING';
    this.camX = this.player.x + 80;
    this.camY = this.player.y;
    this.emitSnapshot();
  }

  public togglePause() {
    if (this.phase === 'TITLE_MENU') return;
    this.phase = this.phase === 'PLAYING' ? 'PAUSED' : 'PLAYING';
    this.keys.clear();
    this.mouseDown = false;
    this.emitSnapshot();
  }

  public setTool(tool: ToolId) {
    soundFX.unlock();
    if (tool === 'bike') {
      this.player.onBike = !this.player.onBike;
      if (this.player.onBike) {
        soundFX.playBell();
        addFloatingSign(this.signs, this.player.x, this.player.y, 44, 'Bike On!', '#FFE066');
      }
      this.emitSnapshot();
      return;
    }
    this.activeTool = tool;
    if (tool !== 'rope') this.ropeAnchor = null;
    if (tool !== 'hand' && this.player.heldEntityId !== null) {
      this.releaseHeld(false);
    }
    this.emitSnapshot();
  }

  public setSpawnKind(kind: EntityKind) {
    this.spawnKind = kind;
    this.activeTool = 'spawn';
    this.emitSnapshot();
  }

  public setWeather(w: WeatherMode) {
    soundFX.unlock();
    this.weather = w;
    if (w === 'windy') this.windTargetMag = 155;
    else if (w === 'stormy') this.windTargetMag = 190;
    else if (w === 'rainy') this.windTargetMag = 68;
    else this.windTargetMag = 24;
    this.emitSnapshot();
  }

  public setTimeOfDay(t: TimeOfDay) {
    this.timeOfDay = t;
    this.emitSnapshot();
  }

  public toggleMute() {
    soundFX.unlock();
    soundFX.setMuted(!soundFX.isMuted());
    this.emitSnapshot();
  }

  public releaseCaughtCreature(index: number) {
    const item = this.caughtList[index];
    if (!item) return;
    this.caughtList.splice(index, 1);
    const angle = Math.random() * Math.PI * 2;
    const spawned = createEntity(
      item.kind,
      this.player.x + Math.cos(angle) * 44,
      this.player.y + Math.sin(angle) * 44,
      14,
      { vx: Math.cos(angle) * 80, vy: Math.sin(angle) * 80, vz: 140, mood: 'happy', moodTimer: 1.5 }
    );
    this.world.entities.push(spawned);
    soundFX.playCatchSuccess();
    this.persistSave();
    this.emitSnapshot();
  }

  public resetWorld() {
    this.world = buildWorld();
    this.player = this.createInitialPlayer();
    this.ripples.length = 0;
    this.soot.length = 0;
    this.tireMarks.length = 0;
    this.signs.length = 0;
    this.bolts.length = 0;
    this.puddles.length = 0;
    this.particles.forEach(p => { p.active = false; });
    this.world.ropes = [];
    this.ropeAnchor = null;
    this.dialogue = null;
    this.battle = null;
    this.camX = this.player.x + 80;
    this.camY = this.player.y;
    this.phase = 'PLAYING';
    this.emitSnapshot();
  }

  // ---- RPG PUBLIC API ----
  public teleportTo(x: number, y: number, label?: string) {
    soundFX.unlock();
    if (this.player.heldEntityId !== null) {
      this.releaseHeld(false);
    }
    this.dialogue = null;
    this.player.x = Math.max(48, Math.min(WORLD_W - 48, x));
    this.player.y = Math.max(48, Math.min(WORLD_H - 48, y));
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.z = 12;
    this.player.vz = 0;
    const comp = this.world.entities.find((e) => e.kind === 'companion');
    if (comp) {
      comp.x = this.player.x - 30;
      comp.y = this.player.y + 8;
      comp.vx = 0;
      comp.vy = 0;
    }
    this.camX = this.player.x;
    this.camY = this.player.y;
    soundFX.playDiscovery();
    if (label) {
      addFloatingSign(this.signs, this.player.x, this.player.y, 44, label, '#FFE478');
    }
    this.emitSnapshot();
  }

  public interactNearestNpc() {
    if (this.battle || !this.nearNpc) return;
    this.openNpcDialogue(this.nearNpc);
  }

  public closeDialogue() {
    this.dialogue = null;
    this.emitSnapshot();
  }

  public healParty() {
    for (const m of this.party) {
      m.hp = m.maxHp;
      m.moves.forEach((mv) => { mv.pp = mv.def.maxPp; });
    }
    soundFX.playHealChime();
    addFloatingSign(this.signs, this.player.x, this.player.y, 44, 'Team Healed!', '#6EE7B7');
    for (let i = 0; i < 8; i++) {
      spawnParticle(this.particles, {
        x: this.player.x + (Math.random() - 0.5) * 32,
        y: this.player.y + (Math.random() - 0.5) * 20,
        z: 16,
        vx: (Math.random() - 0.5) * 20,
        vy: -12,
        vz: 45 + Math.random() * 30,
        size: 4.5, maxLife: 0.7, color: '#F472B6', kind: 'star',
      });
    }
    if (this.dialogue) {
      this.dialogue = { ...this.dialogue, text: 'Your entire party is refreshed and ready for adventure!' };
    }
    this.persistSave();
    this.emitSnapshot();
  }

  public buyShopItem(itemId: 'spheres' | 'potions' | 'oranBerries' | 'sitrusBerries') {
    const def = SHOP_ITEMS.find((s) => s.id === itemId);
    if (!def || this.coins < def.price) return;
    this.coins -= def.price;
    this.bag[itemId] += 1;
    soundFX.playCoins();
    this.persistSave();
    this.emitSnapshot();
  }

  public setLeadPartyMember(uid: string) {
    const idx = this.party.findIndex((p) => p.uid === uid);
    if (idx <= 0) return;
    const [picked] = this.party.splice(idx, 1);
    this.party.unshift(picked);
    this.persistSave();
    this.emitSnapshot();
  }

  public useFieldHeal(uid: string, item: 'potions' | 'oranBerries' | 'sitrusBerries') {
    const target = this.party.find((p) => p.uid === uid);
    if (!target || this.bag[item] <= 0 || target.hp >= target.maxHp) return;
    const amount = item === 'potions' ? 35 : item === 'oranBerries' ? 18 : 48;
    this.bag[item] -= 1;
    target.hp = Math.min(target.maxHp, target.hp + amount);
    soundFX.playHealChime();
    this.persistSave();
    this.emitSnapshot();
  }

  public startDialogueBattle() {
    if (!this.dialogue) return;
    const npcId = this.dialogue.npcId;
    this.dialogue = null;
    this.startTrainerBattle(npcId);
  }

  private openNpcDialogue(npc: NpcEntity) {
    soundFX.unlock();
    this.keys.clear();
    const alreadyBeat = npc.badgeId ? this.badges.includes(npc.badgeId) : this.defeatedTrainers.has(npc.id);
    this.dialogue = {
      npcId: npc.id,
      speaker: npc.name,
      role: npc.role,
      text: alreadyBeat && npc.defeatedLine ? npc.defeatedLine : npc.greeting,
      canBattle: npc.role === 'rival' || npc.role === 'gym_leader',
      isShop: npc.role === 'mart',
      isHealer: npc.role === 'nurse',
      badgeEarned: npc.badgeId ? this.badges.includes(npc.badgeId) : false,
    };
    this.emitSnapshot();
  }

  private ensureHealthyLead(): number {
    const idx = this.party.findIndex((p) => p.hp > 0);
    if (idx === -1) {
      // Auto-heal starter gently if player fainted earlier
      this.party[0].hp = Math.max(12, Math.floor(this.party[0].maxHp * 0.6));
      return 0;
    }
    return idx;
  }

  private startTrainerBattle(npcId: string) {
    const t = buildTrainerTeam(npcId);
    const pIdx = this.ensureHealthyLead();
    this.keys.clear();
    this.mouseDown = false;
    soundFX.playBattleStart();
    this.battle = {
      mode: t.badgeId ? 'gym' : 'trainer',
      opponentName: t.name,
      opponentTitle: t.title,
      opponentId: npcId,
      badgeId: t.badgeId,
      rewardCoins: t.rewardCoins,
      enemyTeam: t.team,
      enemyIndex: 0,
      playerIndex: pIdx,
      phase: 'player_turn',
      log: `${t.title} ${t.name} sent out ${t.team[0].name}!`,
      playerAnim: 'none',
      enemyAnim: 'none',
      menu: 'root',
    };
    this.emitSnapshot();
  }

  private startWildBattle() {
    const pool: { kind: EntityKind; name: string }[] = [
      { kind: 'bird', name: 'Pipwing' },
      { kind: 'sprout_bug', name: 'Leafwig' },
      { kind: 'shell_turtle', name: 'Dewshell' },
      { kind: 'ember_lizard', name: 'Cindertail' },
      { kind: 'pond_frog', name: 'Ripplon' },
    ];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const avgLvl = Math.max(3, Math.min(9, (this.party[0]?.level ?? 5) - 1 + Math.floor(Math.random() * 2)));
    const foe = createPartyMember(pick.kind, avgLvl, pick.name);
    const pIdx = this.ensureHealthyLead();
    this.keys.clear();
    this.mouseDown = false;
    soundFX.playBattleStart();
    this.battle = {
      mode: 'wild',
      opponentName: foe.name,
      opponentTitle: 'Wild Creature',
      rewardCoins: 35 + avgLvl * 6,
      enemyTeam: [foe],
      enemyIndex: 0,
      playerIndex: pIdx,
      phase: 'player_turn',
      log: `A wild ${foe.name} jumped out of the tall grass!`,
      playerAnim: 'none',
      enemyAnim: 'none',
      menu: 'root',
    };
    this.emitSnapshot();
  }

  private queueBattleStep(ms: number, fn: () => void) {
    const id = window.setTimeout(() => {
      this.battleAnimTimers = this.battleAnimTimers.filter((x) => x !== id);
      fn();
    }, ms);
    this.battleAnimTimers.push(id);
  }

  public setBattleMenu(menu: BattleState['menu']) {
    if (!this.battle || this.battle.phase !== 'player_turn') return;
    this.battle = { ...this.battle, menu };
    this.emitSnapshot();
  }

  public battleUseMove(moveIdx: number) {
    const b = this.battle;
    if (!b || b.phase !== 'player_turn') return;
    const p = this.party[b.playerIndex];
    const e = b.enemyTeam[b.enemyIndex];
    const mv = p?.moves[moveIdx];
    if (!p || !e || !mv) return;
    if (mv.pp <= 0) {
      this.battle = { ...b, log: `${mv.def.name} has no PP left!` };
      this.emitSnapshot();
      return;
    }

    mv.pp -= 1;
    const mult = getTypeMultiplier(mv.def.type, e.type);
    const stab = mv.def.type === p.type ? 1.2 : 1.0;
    const crit = Math.random() < 0.1 ? 1.35 : 1.0;
    const rawDmg = ((mv.def.power * (p.atk / Math.max(8, e.def))) * 0.42 + 4) * mult * stab * crit;
    const dmg = Math.max(4, Math.round(rawDmg));
    e.hp = Math.max(0, e.hp - dmg);

    soundFX.playAttackHit(mult > 1);
    let note = `${p.name} used ${mv.def.name}!`;
    if (mult > 1) note += ' Super effective!';
    else if (mult < 1) note += ' Not very effective.';
    if (crit > 1) note += ' Critical hit!';

    this.battle = {
      ...b,
      phase: 'animating',
      menu: 'root',
      playerAnim: 'attack',
      enemyAnim: 'hit',
      log: note,
    };
    this.emitSnapshot();

    this.queueBattleStep(540, () => {
      const cur = this.battle;
      if (!cur) return;
      if (e.hp <= 0) {
        this.handleEnemyFainted();
      } else {
        this.battle = { ...cur, playerAnim: 'none', enemyAnim: 'none', phase: 'enemy_turn' };
        this.emitSnapshot();
        this.queueBattleStep(380, () => this.performEnemyTurn());
      }
    });
  }

  public battleUseItem(itemId: 'spheres' | 'potions' | 'oranBerries' | 'sitrusBerries') {
    const b = this.battle;
    if (!b || b.phase !== 'player_turn') return;
    if (this.bag[itemId] <= 0) {
      this.battle = { ...b, log: 'None left in your bag!' };
      this.emitSnapshot();
      return;
    }

    const p = this.party[b.playerIndex];
    const e = b.enemyTeam[b.enemyIndex];

    if (itemId === 'spheres') {
      if (b.mode !== 'wild') {
        this.battle = { ...b, log: "Can't catch another trainer's creature!" };
        this.emitSnapshot();
        return;
      }
      this.bag.spheres -= 1;
      const hpFactor = 1 - (e.hp / e.maxHp) * 0.55;
      const caught = Math.random() < Math.min(0.95, 0.42 + hpFactor * 0.55);
      soundFX.playWobble();
      this.battle = {
        ...b,
        phase: 'animating',
        menu: 'root',
        enemyAnim: 'catch',
        log: `Threw a Capture Sphere at ${e.name}...`,
      };
      this.emitSnapshot();

      this.queueBattleStep(850, () => {
        const cur = this.battle;
        if (!cur) return;
        if (caught) {
          soundFX.playCatchSuccess();
          this.caughtList.push({ kind: e.kind, name: e.name, color: e.color, accent: e.accent });
          if (this.party.length < 6) {
            this.party.push({ ...e });
          }
          this.coins += 30;
          this.unlockDiscovery('catch_creature');
          this.battle = {
            ...cur,
            phase: 'caught',
            log: `Gotcha! ${e.name} was caught and joined your team! (+30 coins)`,
          };
          this.persistSave();
          this.emitSnapshot();
        } else {
          this.battle = {
            ...cur,
            enemyAnim: 'none',
            phase: 'enemy_turn',
            log: `${e.name} broke free!`,
          };
          this.emitSnapshot();
          this.queueBattleStep(550, () => this.performEnemyTurn());
        }
      });
      return;
    }

    // Healing item
    const heal = itemId === 'potions' ? 35 : itemId === 'oranBerries' ? 18 : 48;
    this.bag[itemId] -= 1;
    p.hp = Math.min(p.maxHp, p.hp + heal);
    soundFX.playHealChime();
    this.battle = {
      ...b,
      phase: 'animating',
      menu: 'root',
      playerAnim: 'heal',
      log: `${p.name} recovered ${heal} HP!`,
    };
    this.emitSnapshot();
    this.queueBattleStep(580, () => {
      const cur = this.battle;
      if (!cur) return;
      this.battle = { ...cur, playerAnim: 'none', phase: 'enemy_turn' };
      this.emitSnapshot();
      this.queueBattleStep(380, () => this.performEnemyTurn());
    });
  }

  public battleSwitch(idx: number) {
    const b = this.battle;
    if (!b || b.phase !== 'player_turn') return;
    const next = this.party[idx];
    if (!next || next.hp <= 0 || idx === b.playerIndex) return;
    this.battle = {
      ...b,
      playerIndex: idx,
      menu: 'root',
      phase: 'enemy_turn',
      log: `Go, ${next.name}!`,
    };
    this.emitSnapshot();
    this.queueBattleStep(520, () => this.performEnemyTurn());
  }

  public battleRun() {
    const b = this.battle;
    if (!b) return;
    if (b.mode !== 'wild') {
      this.battle = { ...b, log: "Can't run from a trainer battle!" };
      this.emitSnapshot();
      return;
    }
    this.battle = null;
    addFloatingSign(this.signs, this.player.x, this.player.y, 40, 'Got away!', '#F3EEE0');
    this.emitSnapshot();
  }

  public battleClose() {
    this.battle = null;
    this.persistSave();
    this.emitSnapshot();
  }

  private performEnemyTurn() {
    const b = this.battle;
    if (!b) return;
    const p = this.party[b.playerIndex];
    const e = b.enemyTeam[b.enemyIndex];
    if (!p || !e) return;

    const mv = e.moves[Math.floor(Math.random() * e.moves.length)];
    const mult = getTypeMultiplier(mv.def.type, p.type);
    const rawDmg = ((mv.def.power * (e.atk / Math.max(8, p.def))) * 0.36 + 3) * mult;
    const dmg = Math.max(3, Math.round(rawDmg));
    p.hp = Math.max(0, p.hp - dmg);
    soundFX.playAttackHit(mult > 1);

    let note = `${e.name} used ${mv.def.name}!`;
    if (mult > 1) note += ' Super effective!';

    this.battle = {
      ...b,
      phase: 'animating',
      enemyAnim: 'attack',
      playerAnim: 'hit',
      log: note,
    };
    this.emitSnapshot();

    this.queueBattleStep(540, () => {
      const cur = this.battle;
      if (!cur) return;
      if (p.hp <= 0) {
        const nextAlive = this.party.findIndex((m) => m.hp > 0);
        if (nextAlive >= 0) {
          this.battle = {
            ...cur,
            playerIndex: nextAlive,
            playerAnim: 'none',
            enemyAnim: 'none',
            phase: 'player_turn',
            log: `${p.name} fainted! Go, ${this.party[nextAlive].name}!`,
          };
          this.emitSnapshot();
        } else {
          // Restore gently back at Center
          this.party.forEach((m) => { m.hp = Math.max(12, Math.floor(m.maxHp * 0.7)); });
          this.battle = {
            ...cur,
            playerAnim: 'none',
            enemyAnim: 'none',
            phase: 'defeat',
            log: 'Your team is out of energy. Rest up at the Healing Center!',
          };
          this.emitSnapshot();
        }
      } else {
        this.battle = { ...cur, playerAnim: 'none', enemyAnim: 'none', phase: 'player_turn' };
        this.emitSnapshot();
      }
    });
  }

  private handleEnemyFainted() {
    const b = this.battle;
    if (!b) return;
    const p = this.party[b.playerIndex];
    const e = b.enemyTeam[b.enemyIndex];
    const xpGain = 24 + e.level * 12;
    p.xp += xpGain;
    let lvlMsg = `${e.name} fainted! ${p.name} gained ${xpGain} XP.`;
    while (p.xp >= p.xpToNext) {
      p.xp -= p.xpToNext;
      p.level += 1;
      p.xpToNext = p.level * 45;
      p.maxHp += 6;
      p.hp = p.maxHp;
      p.atk += 3;
      p.def += 2;
      lvlMsg = `${e.name} fainted! ${p.name} grew to Lv. ${p.level}!`;
    }

    if (b.enemyIndex + 1 < b.enemyTeam.length) {
      const nextIdx = b.enemyIndex + 1;
      const nextFoe = b.enemyTeam[nextIdx];
      this.battle = {
        ...b,
        enemyIndex: nextIdx,
        playerAnim: 'none',
        enemyAnim: 'none',
        phase: 'player_turn',
        log: `${lvlMsg} ${b.opponentName} sent out ${nextFoe.name}!`,
      };
      this.emitSnapshot();
    } else {
      this.coins += b.rewardCoins;
      if (b.opponentId) this.defeatedTrainers.add(b.opponentId);
      let winText = `${lvlMsg} Earned ${b.rewardCoins} coins!`;
      if (b.badgeId && !this.badges.includes(b.badgeId)) {
        this.badges.push(b.badgeId);
        soundFX.playBadgeFanfare();
        winText = `Victory! You won the ${b.badgeId.toUpperCase()} Badge and ${b.rewardCoins} coins!`;
      } else {
        soundFX.playCatchSuccess();
      }
      this.battle = {
        ...b,
        playerAnim: 'none',
        enemyAnim: 'none',
        phase: 'victory',
        log: winText,
      };
      this.persistSave();
      this.emitSnapshot();
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  public destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.battleAnimTimers.forEach((id) => window.clearTimeout(id));
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  private handleResize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handleBlur = () => {
    this.keys.clear();
    this.mouseDown = false;
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    // Right-click cuts ropes near cursor!
    if (this.phase === 'PLAYING') {
      this.ropeAnchor = null;
      const before = this.world.ropes.length;
      this.world.ropes = this.world.ropes.filter(r => {
        const b = this.world.entities.find(ent => ent.id === r.bId);
        if (!b) return false;
        const d = Math.hypot(b.x - this.mouseWorldX, b.y - this.mouseWorldY);
        return d > 44;
      });
      if (this.world.ropes.length < before) {
        soundFX.playTwang();
        addFloatingSign(this.signs, this.mouseWorldX, this.mouseWorldY, 18, 'Untied', '#FDE68A');
      }
      this.emitSnapshot();
    }
  };

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.targetZoom = Math.max(0.72, Math.min(1.65, this.targetZoom - e.deltaY * 0.0008));
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (this.phase === 'TITLE_MENU') {
      if (k === 'enter' || k === ' ') {
        e.preventDefault();
        this.startGame();
      }
      return;
    }

    if (k === 'escape') {
      e.preventDefault();
      if (this.dialogue) {
        this.closeDialogue();
      } else if (!this.battle) {
        this.togglePause();
      }
      return;
    }

    if (this.phase !== 'PLAYING' || this.battle || this.dialogue) return;

    this.keys.add(k);

    if (k === '1') this.setTool('hand');
    else if (k === '2') this.setTool('ball');
    else if (k === '3') this.setTool('bike');
    else if (k === '4') this.setTool('spawn');
    else if (k === '5') this.setTool('spark');
    else if (k === '6') this.setTool('water');
    else if (k === '7') this.setTool('wind');
    else if (k === '8') this.setTool('rope');
    else if (k === '9') this.setTool('match');
    else if (k === 'm') this.toggleMute();
    else if (k === 'e' || k === 'b') {
      if (this.nearNpc) {
        this.openNpcDialogue(this.nearNpc);
      } else if (this.player.onBike && this.player.bellCooldown <= 0) {
        soundFX.playBell();
        this.player.bellCooldown = 0.35;
        addFloatingSign(this.signs, this.player.x, this.player.y, 44, 'Ring!', '#FDE047');
        // Startle nearby birds!
        for (const ent of this.world.entities) {
          if (ent.material === 'creature' && ent.kind !== 'companion' && Math.hypot(ent.x - this.player.x, ent.y - this.player.y) < 170) {
            ent.aiState = 'flee'; ent.aiTimer = 1.8; ent.mood = 'startled'; ent.moodTimer = 1.0;
          }
        }
      } else {
        // Shake nearest fruit tree!
        const tree = this.world.trees.find(t => Math.hypot(t.x - this.player.x, t.y - this.player.y) < 88);
        if (tree) {
          shakeTree(tree, this.world, this.fx);
        }
      }
    } else if (k === ' ' && this.player.z <= 1) {
      e.preventDefault();
      this.player.vz = this.player.onBike ? 235 : 210;
      this.player.squashX = 0.84;
      this.player.squashY = 1.18;
      soundFX.playImpact('organic', 120);
    } else if (k === 'r' && this.player.heldEntityId !== null) {
      this.releaseHeld(true, 1.15);
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private handlePointerMove = (e: PointerEvent) => {
    this.mouseScreenX = e.clientX;
    this.mouseScreenY = e.clientY;
    this.updateMouseWorld();
  };

  private updateMouseWorld() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.mouseWorldX = (this.mouseScreenX - w / 2) / this.zoom + this.camX;
    this.mouseWorldY = (this.mouseScreenY - h / 2) / this.zoom + this.camY;
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || this.phase !== 'PLAYING' || this.battle || this.dialogue) return;
    soundFX.unlock();
    this.mouseScreenX = e.clientX;
    this.mouseScreenY = e.clientY;
    this.updateMouseWorld();

    // Clicking an NPC opens dialogue or starts battle!
    const clickedNpc = this.world.npcs.find((n) => Math.hypot(n.x - this.mouseWorldX, n.y - 16 - this.mouseWorldY) < 28);
    if (clickedNpc) {
      this.openNpcDialogue(clickedNpc);
      return;
    }

    this.mouseDown = true;

    if (this.activeTool === 'hand') {
      if (this.player.heldEntityId !== null) {
        this.player.chargingThrow = true;
        this.player.throwCharge = 0;
      } else {
        const target = this.findEntityAt(this.mouseWorldX, this.mouseWorldY, 26);
        if (target) {
          this.player.heldEntityId = target.id;
          target.heldByPlayer = true;
          target.vx = 0; target.vy = 0; target.vz = 0;
          soundFX.playImpact(target.material, 110);
        } else {
          // Clicking a tree shakes berries off!
          const tree = this.world.trees.find(t => Math.hypot(t.x - this.mouseWorldX, t.y - this.mouseWorldY) < t.canopyRadius + 10);
          if (tree) {
            shakeTree(tree, this.world, this.fx);
          }
        }
      }
    } else if (this.activeTool === 'ball') {
      this.throwCaptureSphere();
    } else if (this.activeTool === 'spawn') {
      this.spawnObjectAt(this.spawnKind, this.mouseWorldX, this.mouseWorldY);
    } else if (this.activeTool === 'spark') {
      this.castSparkAt(this.mouseWorldX, this.mouseWorldY);
    } else if (this.activeTool === 'match') {
      this.strikeMatchAt(this.mouseWorldX, this.mouseWorldY);
    } else if (this.activeTool === 'rope') {
      this.handleRopeClick(this.mouseWorldX, this.mouseWorldY);
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (e.button !== 0) return;
    if (this.activeTool === 'hand' && this.player.chargingThrow && this.player.heldEntityId !== null) {
      this.releaseHeld(true, 0.55 + this.player.throwCharge * 0.9);
      this.player.chargingThrow = false;
      this.player.throwCharge = 0;
    }
    this.mouseDown = false;
  };

  private findEntityAt(wx: number, wy: number, pad = 16) {
    let best: { e: WorldData['entities'][number]; d: number } | null = null;
    for (const e of this.world.entities) {
      if (e.remove) continue;
      const d = Math.hypot(e.x - wx, (e.y - e.z) - wy);
      if (d <= e.radius + pad && (!best || d < best.d)) {
        best = { e, d };
      }
    }
    return best ? best.e : null;
  }

  private releaseHeld(throwIt: boolean, power = 1.0) {
    if (this.player.heldEntityId === null) return;
    const e = this.world.entities.find(ent => ent.id === this.player.heldEntityId);
    this.player.heldEntityId = null;
    if (!e) return;
    e.heldByPlayer = false;
    if (throwIt) {
      const dx = this.mouseWorldX - this.player.x;
      const dy = this.mouseWorldY - this.player.y;
      const len = Math.hypot(dx, dy) || 1;
      const speed = (Math.min(540, Math.max(190, len * 2.1)) * power) / Math.max(0.55, Math.sqrt(e.mass));
      e.vx = (dx / len) * speed + this.player.vx * 0.35;
      e.vy = (dy / len) * speed + this.player.vy * 0.35;
      e.vz = 210 * power;
      e.omega = (Math.random() - 0.5) * 9;
      e.skipCount = 0;
      soundFX.playThrow();
    }
  }

  private throwCaptureSphere() {
    const dx = this.mouseWorldX - this.player.x;
    const dy = this.mouseWorldY - this.player.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const dist = Math.min(340, Math.max(60, len));
    const speed = dist * 1.95;

    const sp = createEntity('capture_sphere', this.player.x + nx * 16, this.player.y + ny * 16, 18, {
      vx: nx * speed,
      vy: ny * speed,
      vz: 245 + dist * 0.22,
      omega: (nx >= 0 ? 1 : -1) * 11,
      sphereState: 'thrown',
    });
    this.world.entities.push(sp);
    soundFX.playThrow();
    this.player.squashX = 1.14;
    this.player.squashY = 0.88;
  }

  private spawnObjectAt(kind: EntityKind, wx: number, wy: number) {
    const x = Math.max(40, Math.min(WORLD_W - 40, wx));
    const y = Math.max(40, Math.min(WORLD_H - 40, wy));
    const ent = createEntity(kind, x, y, 42, { vz: 30, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20 });
    this.world.entities.push(ent);
    // Keep entity count reasonable for smooth 60fps
    if (this.world.entities.length > 130) {
      const oldestIdx = this.world.entities.findIndex(e => e.material !== 'creature' && e.kind !== 'capture_sphere');
      if (oldestIdx >= 0) this.world.entities.splice(oldestIdx, 1);
    }
    soundFX.playImpact(ent.material, 120);
    for (let i = 0; i < 6; i++) {
      spawnParticle(this.particles, {
        x, y, z: 24,
        vx: (Math.random() - 0.5) * 60,
        vy: (Math.random() - 0.5) * 60,
        vz: 40 + Math.random() * 40,
        size: 3.5, maxLife: 0.35, color: '#FAF6E8', kind: 'dust',
      });
    }
    this.emitSnapshot();
  }

  private castSparkAt(wx: number, wy: number) {
    if (this.player.sparkCooldown > 0) return;
    this.player.sparkCooldown = 0.25;
    const comp = this.world.entities.find(e => e.kind === 'companion');
    const ox = comp ? comp.x : this.player.x;
    const oy = comp ? comp.y - 12 : this.player.y - 16;
    if (comp) {
      comp.mood = 'happy'; comp.moodTimer = 0.8;
      comp.facing = Math.atan2(wy - comp.y, wx - comp.x);
      comp.vz = Math.max(comp.vz, 80);
    }
    addBolt(this.bolts, ox, oy, wx, wy, '#FFE866', 4);
    triggerElectricPulse(wx, wy, 72, this.world, this.fx, comp?.id);
  }

  private strikeMatchAt(wx: number, wy: number) {
    soundFX.playMatchStrike();
    for (let i = 0; i < 10; i++) {
      spawnParticle(this.particles, {
        x: wx, y: wy, z: 10,
        vx: (Math.random() - 0.5) * 75,
        vy: (Math.random() - 0.5) * 75,
        vz: 50 + Math.random() * 60,
        size: 4 + Math.random() * 4, maxLife: 0.4, color: i % 2 === 0 ? '#FFE066' : '#F26B24', kind: 'flame',
      });
    }
    // Re-light campfires
    for (const cf of this.world.campfires) {
      if (Math.hypot(cf.x - wx, cf.y - wy) < 55) {
        cf.intensity = 1.0;
        addFloatingSign(this.signs, cf.x, cf.y, 28, 'Lit!', '#FFD452');
      }
    }
    // Ignite entities
    for (const e of this.world.entities) {
      if (Math.hypot(e.x - wx, e.y - wy) < e.radius + 36) {
        if (e.kind === 'firecracker') e.fuseTimer = 0.9;
        else if (e.flammability > 0) e.temperature = 140;
      }
    }
    // Ignite grass
    for (const patch of this.world.grassPatches) {
      if (wx + 32 < patch.x || wx - 32 > patch.x + patch.w || wy + 32 < patch.y || wy - 32 > patch.y + patch.h) continue;
      for (const blade of patch.blades) {
        if (Math.hypot(patch.x + blade.rx - wx, patch.y + blade.ry - wy) < 30) {
          blade.burn = Math.max(blade.burn, 0.14);
        }
      }
    }
  }

  private handleRopeClick(wx: number, wy: number) {
    const ent = this.findEntityAt(wx, wy, 24);
    const hitPlayer = Math.hypot(this.player.x - wx, this.player.y - wy) < 28;
    const post = this.world.statics.find(s => s.kind === 'post' && Math.hypot(s.x + 9 - wx, s.y + 9 - wy) < 28);

    if (!this.ropeAnchor) {
      if (hitPlayer) {
        this.ropeAnchor = { id: -1, x: this.player.x, y: this.player.y };
        soundFX.playImpact('organic', 80);
      } else if (ent) {
        this.ropeAnchor = { id: ent.id, x: ent.x, y: ent.y };
        soundFX.playImpact('organic', 80);
      } else if (post) {
        this.ropeAnchor = { id: null, x: post.x + 9, y: post.y + 9 };
        soundFX.playImpact('wood', 80);
      }
      this.emitSnapshot();
    } else {
      if (ent && ent.id !== this.ropeAnchor.id) {
        const dist = Math.max(38, Math.min(180, Math.hypot(ent.x - this.ropeAnchor.x, ent.y - this.ropeAnchor.y)));
        this.world.ropes.push({
          id: this.nextRopeId++,
          aId: this.ropeAnchor.id,
          bId: ent.id,
          ax: this.ropeAnchor.x,
          ay: this.ropeAnchor.y,
          restLength: dist,
          stiffness: 18,
          color: '#E5CFA0',
        });
        soundFX.playTwang();
        addFloatingSign(this.signs, ent.x, ent.y, 24, 'Linked!', '#FDE68A');
      }
      this.ropeAnchor = null;
      this.emitSnapshot();
    }
  }

  private loop = (now: number) => {
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(rawDt, 0.05);

    if (this.phase !== 'PAUSED') {
      this.update(dt);
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    this.time += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.discoveryTimer > 0) {
      this.discoveryTimer -= dt;
      if (this.discoveryTimer <= 0) {
        this.latestDiscovery = null;
        this.emitSnapshot();
      }
    }

    // Dynamic wind shifts
    this.windShiftTimer -= dt;
    if (this.windShiftTimer <= 0) {
      this.windShiftTimer = 4 + Math.random() * 5;
      this.windAngle += (Math.random() - 0.5) * 1.1;
      const base = this.weather === 'windy' ? 145 : this.weather === 'stormy' ? 185 : this.weather === 'rainy' ? 62 : 22;
      this.windTargetMag = base + Math.random() * 35;
    }
    this.windMag += (this.windTargetMag - this.windMag) * Math.min(1, dt * 1.2);
    const windX = Math.cos(this.windAngle) * this.windMag;
    const windY = Math.sin(this.windAngle) * this.windMag;

    // Storm thunder & lightning
    if (this.stormFlash > 0) this.stormFlash = Math.max(0, this.stormFlash - dt * 3.5);
    if (this.weather === 'stormy') {
      this.stormTimer -= dt;
      if (this.stormTimer <= 0) {
        this.stormTimer = 5 + Math.random() * 6;
        this.stormFlash = 1;
        soundFX.playThunder();
        this.fx.addShake(5);
      }
    }

    // Update continuous tools (water hose & leaf blower wind)
    if (this.phase === 'PLAYING' && this.mouseDown) {
      if (this.activeTool === 'water') {
        this.useWaterHose(dt);
      } else if (this.activeTool === 'wind') {
        this.useLeafBlower(dt);
      }
    }

    // Charge throw when holding hand tool
    if (this.player.chargingThrow) {
      this.player.throwCharge = Math.min(1, this.player.throwCharge + dt * 1.4);
    }

    // Update player movement (pause movement during dialogue/battle)
    if (this.phase === 'PLAYING' && !this.battle && !this.dialogue) {
      this.updatePlayer(dt);
    }

    // Update held entity spring follow
    if (this.player.heldEntityId !== null) {
      const held = this.world.entities.find(e => e.id === this.player.heldEntityId);
      if (held && !held.remove) {
        const dx = this.mouseWorldX - this.player.x;
        const dy = this.mouseWorldY - this.player.y;
        const dist = Math.min(72, Math.hypot(dx, dy));
        const len = Math.hypot(dx, dy) || 1;
        const tx = this.player.x + (dx / len) * Math.max(26, dist);
        const ty = this.player.y + (dy / len) * Math.max(26, dist);
        held.vx = (tx - held.x) * 14;
        held.vy = (ty - held.y) * 14;
        held.x += (tx - held.x) * Math.min(1, dt * 16);
        held.y += (ty - held.y) * Math.min(1, dt * 16);
        held.z += (26 - held.z) * Math.min(1, dt * 12);
      } else {
        this.player.heldEntityId = null;
      }
    }

    // Step physics world
    stepSimulation(dt, this.world, this.player, windX, windY, this.weather, this.fx);

    // Update hover highlight
    if (this.phase === 'PLAYING' && this.activeTool === 'hand') {
      const h = this.findEntityAt(this.mouseWorldX, this.mouseWorldY, 24);
      this.hoverEntityId = h ? h.id : null;
    } else {
      this.hoverEntityId = null;
    }

    // Camera tracking
    if (this.phase === 'TITLE_MENU') {
      // Atmospheric slow scenic pan across Pallet Hamlet, Orchard Pond & Route 1
      this.camX = 760 + Math.sin(this.time * 0.14) * 260;
      this.camY = 660 + Math.cos(this.time * 0.11) * 150;
      this.targetZoom = 1.05;
    } else {
      const lookX = (this.mouseWorldX - this.player.x) * 0.08;
      const lookY = (this.mouseWorldY - this.player.y) * 0.08;
      const tx = this.player.x + Math.max(-70, Math.min(70, lookX));
      const ty = this.player.y + Math.max(-55, Math.min(55, lookY));
      this.camX += (tx - this.camX) * Math.min(1, dt * 6.5);
      this.camY += (ty - this.camY) * Math.min(1, dt * 6.5);
    }
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 8);

    // Clamp camera softly inside world bounds
    const halfW = window.innerWidth / (2 * this.zoom);
    const halfH = window.innerHeight / (2 * this.zoom);
    this.camX = Math.max(Math.min(WORLD_W / 2, halfW), Math.min(Math.max(WORLD_W / 2, WORLD_W - halfW), this.camX));
    this.camY = Math.max(Math.min(WORLD_H / 2, halfH), Math.min(Math.max(WORLD_H / 2, WORLD_H - halfH), this.camY));

    // Decay camera shake
    this.shakeMag = Math.max(0, this.shakeMag - dt * 26);

    // Update ambient audio beds
    let fireProx = 0;
    for (const cf of this.world.campfires) {
      if (cf.intensity > 0.05) {
        const d = Math.hypot(this.player.x - cf.x, this.player.y - cf.y);
        fireProx = Math.max(fireProx, Math.max(0, 1 - d / 260) * cf.intensity);
      }
    }
    soundFX.updateAmbience(this.weather, fireProx, this.windMag);

    // Throttled HUD update
    this.snapTimer += dt;
    if (this.snapTimer >= 0.18) {
      this.snapTimer = 0;
      this.emitSnapshot();
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    p.bellCooldown = Math.max(0, p.bellCooldown - dt);
    p.sparkCooldown = Math.max(0, p.sparkCooldown - dt);
    p.waterCooldown = Math.max(0, p.waterCooldown - dt);
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 12);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 12);

    let ix = 0;
    let iy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) iy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) iy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) ix -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) ix += 1;

    const moving = ix !== 0 || iy !== 0;
    if (moving) {
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;
      p.facingX = ix;
      p.facingY = iy;
    }

    const oldX = p.x;
    const oldY = p.y;
    const wz = getWaterZoneAt(p.x, p.y, this.world.waterZones, this.world.bridges);
    p.inWater = wz !== null && p.z < 10;
    p.surface = getSurfaceAt(p.x, p.y, this.world);

    const maxSpeed = (p.onBike ? 335 : 178) * (p.inWater ? 0.62 : 1.0);
    const accel = p.onBike ? 5.2 : 12.0;
    const decel = p.onBike ? 3.0 : 10.5;

    if (moving) {
      p.vx += (ix * maxSpeed - p.vx) * Math.min(1, accel * dt);
      p.vy += (iy * maxSpeed - p.vy) * Math.min(1, accel * dt);
    } else {
      p.vx *= Math.max(0, 1 - decel * dt);
      p.vy *= Math.max(0, 1 - decel * dt);
    }

    // Water current carries player gently
    if (p.inWater && wz) {
      p.vx += wz.flowX * 0.9 * dt;
      p.vy += wz.flowY * 0.9 * dt;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Vertical jump arc
    p.vz -= GRAVITY * dt;
    p.z += p.vz * dt;
    if (p.z < 0) {
      if (p.vz < -150) {
        p.squashX = 1.16;
        p.squashY = 0.85;
        soundFX.playFootstep(p.surface);
      }
      p.z = 0;
      p.vz = 0;
    }

    // World bounds
    p.x = Math.max(36, Math.min(WORLD_W - 36, p.x));
    p.y = Math.max(36, Math.min(WORLD_H - 36, p.y));

    // Solid rect collision
    const pRad = p.onBike ? 16 : 12;
    for (const st of this.world.statics) {
      if (!st.solid) continue;
      const cx = Math.max(st.x, Math.min(st.x + st.w, p.x));
      const cy = Math.max(st.y, Math.min(st.y + st.h, p.y));
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < pRad) {
        const nx = dist > 0.01 ? dx / dist : 0;
        const ny = dist > 0.01 ? dy / dist : 1;
        p.x += nx * (pRad - dist);
        p.y += ny * (pRad - dist);
      }
    }

    // Tree trunk collision + shake if biking into it!
    for (const tr of this.world.trees) {
      const dx = p.x - tr.x;
      const dy = p.y - tr.y;
      const dist = Math.hypot(dx, dy);
      const minD = pRad + tr.trunkRadius;
      if (dist < minD) {
        const nx = dist > 0.01 ? dx / dist : 1;
        const ny = dist > 0.01 ? dy / dist : 0;
        const sp = Math.hypot(p.vx, p.vy);
        p.x += nx * (minD - dist);
        p.y += ny * (minD - dist);
        if (sp > 140) {
          shakeTree(tr, this.world, this.fx);
          this.fx.addShake(3);
          p.vx *= -0.25;
          p.vy *= -0.25;
        }
      }
    }

    // Footstep sound & bike tire tracks
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 20 && p.z <= 2) {
      p.walkPhase += dt * (p.onBike ? 14 : 10);
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = p.onBike ? 0.34 : 0.28;
        if (!p.onBike) soundFX.playFootstep(p.surface);
        if (p.inWater) addRipple(this.ripples, p.x, p.y, 24, '#D6F5FF');
      }
      if (p.onBike && (p.surface === 'dirt' || p.surface === 'sand' || p.surface === 'grass')) {
        if (Math.hypot(p.x - oldX, p.y - oldY) > 1.5) {
          addTireMark(this.tireMarks, oldX, oldY + 4, p.x, p.y + 4, 0.22);
        }
      }
    }

    // Track nearest NPC for talk/battle/heal prompt
    let closestNpc: NpcEntity | null = null;
    let closestDist = 78;
    for (const npc of this.world.npcs) {
      const d = Math.hypot(npc.x - p.x, npc.y - p.y);
      if (d < closestDist) {
        closestDist = d;
        closestNpc = npc;
      }
    }
    this.nearNpc = closestNpc;

    // Classic wild tall-grass encounters when walking through grass!
    if (speed > 45 && !this.battle && !this.dialogue && !this.player.onBike) {
      const inTallGrass = this.world.grassPatches.some(
        (gp) => p.x >= gp.x && p.x <= gp.x + gp.w && p.y >= gp.y && p.y <= gp.y + gp.h
      );
      if (inTallGrass) {
        this.grassEncounterTimer -= dt;
        if (this.grassEncounterTimer <= 0) {
          this.grassEncounterTimer = 7.5 + Math.random() * 6;
          this.startWildBattle();
        }
      }
    }
  }

  private useWaterHose(dt: number) {
    const dx = this.mouseWorldX - this.player.x;
    const dy = this.mouseWorldY - this.player.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;

    if (this.player.waterCooldown <= 0) {
      soundFX.playWaterSpray();
      this.player.waterCooldown = 0.08;
    }

    for (let i = 0; i < 2; i++) {
      const sp = 290 + Math.random() * 90;
      const spread = (Math.random() - 0.5) * 0.22;
      const cos = Math.cos(spread);
      const sin = Math.sin(spread);
      spawnParticle(this.particles, {
        x: this.player.x + nx * 16,
        y: this.player.y + ny * 16,
        z: 14,
        vx: (nx * cos - ny * sin) * sp,
        vy: (nx * sin + ny * cos) * sp,
        vz: 45 + Math.random() * 35,
        size: 4 + Math.random() * 2.5,
        maxLife: 0.48,
        color: '#8CDCF5',
        gravity: 340,
        drag: 0.8,
        kind: 'water',
        splashOnGround: true,
      });
    }

    // Push light entities, wet objects, extinguish fires into steam!
    for (const e of this.world.entities) {
      const d = Math.hypot(e.x - this.mouseWorldX, e.y - this.mouseWorldY);
      if (d < 56) {
        e.isWet = Math.min(1, e.isWet + dt * 2.4);
        e.vx += nx * (180 / Math.max(0.4, e.mass)) * dt;
        e.vy += ny * (180 / Math.max(0.4, e.mass)) * dt;
        if (e.burnTimer > 0) {
          e.burnTimer = Math.max(0, e.burnTimer - dt * 6);
          if (e.burnTimer <= 0) {
            soundFX.playSteam();
            this.unlockDiscovery('steam_cloud');
            addFloatingSign(this.signs, e.x, e.y, 26, 'Steam!', '#E6F5FA');
          }
          spawnParticle(this.particles, {
            x: e.x, y: e.y, z: 14,
            vx: (Math.random() - 0.5) * 20, vy: -14, vz: 55,
            size: 11, maxLife: 0.8, color: '#EEF7FA', alpha: 0.55, gravity: -15, kind: 'steam',
          });
        }
      }
    }

    // Extinguish campfires with steam
    for (const cf of this.world.campfires) {
      if (cf.intensity > 0 && Math.hypot(cf.x - this.mouseWorldX, cf.y - this.mouseWorldY) < 48) {
        cf.intensity = Math.max(0, cf.intensity - dt * 0.9);
        if (Math.random() < 0.4) {
          soundFX.playSteam();
          this.unlockDiscovery('steam_cloud');
          spawnParticle(this.particles, {
            x: cf.x, y: cf.y, z: 16,
            vx: (Math.random() - 0.5) * 28, vy: -16, vz: 60,
            size: 12, maxLife: 0.85, color: '#EEF7FA', alpha: 0.6, gravity: -18, kind: 'steam',
          });
        }
      }
    }

    // Make puddles under spray!
    if (Math.random() < 0.16 && !getWaterZoneAt(this.mouseWorldX, this.mouseWorldY, this.world.waterZones, this.world.bridges)) {
      addOrGrowPuddle(this.puddles, this.mouseWorldX, this.mouseWorldY, 6, 44);
    }
  }

  private useLeafBlower(dt: number) {
    const dx = this.mouseWorldX - this.player.x;
    const dy = this.mouseWorldY - this.player.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;

    // Gust particles
    for (let i = 0; i < 2; i++) {
      spawnParticle(this.particles, {
        x: this.player.x + nx * 18 + (Math.random() - 0.5) * 18,
        y: this.player.y + ny * 18 + (Math.random() - 0.5) * 18,
        z: 10 + Math.random() * 14,
        vx: nx * (360 + Math.random() * 120),
        vy: ny * (360 + Math.random() * 120),
        vz: (Math.random() - 0.5) * 40,
        size: 3.5, maxLife: 0.35, color: 'rgba(245,252,248,0.85)', kind: 'dust',
      });
    }

    // Push entities inside wind cone
    for (const e of this.world.entities) {
      const ex = e.x - this.player.x;
      const ey = e.y - this.player.y;
      const d = Math.hypot(ex, ey);
      if (d < 220 && d > 8) {
        const dot = (ex * nx + ey * ny) / d;
        if (dot > 0.65) {
          const strength = (1 - d / 220) * (e.kind === 'paper_plane' ? 560 : 340);
          e.vx += nx * (strength / Math.max(0.28, e.mass)) * dt;
          e.vy += ny * (strength / Math.max(0.28, e.mass)) * dt;
          if (e.kind === 'paper_plane') {
            e.vz += 155 * dt;
            e.z = Math.max(e.z, 10);
            this.unlockDiscovery('paper_glide');
          }
        }
      }
    }

    // Bend tall grass dramatically
    for (const patch of this.world.grassPatches) {
      if (this.mouseWorldX + 120 < patch.x || this.mouseWorldX - 120 > patch.x + patch.w || this.mouseWorldY + 120 < patch.y || this.mouseWorldY - 120 > patch.y + patch.h) continue;
      for (const blade of patch.blades) {
        const bx = patch.x + blade.rx - this.player.x;
        const by = patch.y + blade.ry - this.player.y;
        const d = Math.hypot(bx, by);
        if (d < 210 && (bx * nx + by * ny) / (d || 1) > 0.6) {
          blade.vbX += nx * 160 * dt;
          blade.vbY += ny * 160 * dt;
        }
      }
    }
  }

  private render() {
    const sx = (Math.random() - 0.5) * 2 * this.shakeMag;
    const sy = (Math.random() - 0.5) * 2 * this.shakeMag;
    renderGame(this.ctx, window.innerWidth, window.innerHeight, {
      world: this.world,
      player: this.player,
      particles: this.particles,
      ripples: this.ripples,
      soot: this.soot,
      tireMarks: this.tireMarks,
      signs: this.signs,
      bolts: this.bolts,
      puddles: this.puddles,
      camX: this.camX,
      camY: this.camY,
      zoom: this.zoom,
      shakeX: sx,
      shakeY: sy,
      time: this.time,
      weather: this.weather,
      timeOfDay: this.timeOfDay,
      activeTool: this.activeTool,
      mouseWorldX: this.mouseWorldX,
      mouseWorldY: this.mouseWorldY,
      ropeAnchor: this.ropeAnchor,
      hoverEntityId: this.hoverEntityId,
      stormFlash: this.stormFlash,
      isTitleScreen: this.phase === 'TITLE_MENU',
      nearNpcId: this.nearNpc?.id ?? null,
      badges: this.badges,
      defeatedTrainers: Array.from(this.defeatedTrainers),
    });
  }

  private emitSnapshot() {
    let promptHint: string | null = null;
    if (this.activeTool === 'rope' && this.ropeAnchor) {
      promptHint = 'Click an object to link rope · Right-click to cancel';
    } else if (this.activeTool === 'hand' && this.player.heldEntityId !== null) {
      promptHint = 'Hold & release click to throw · R to toss';
    }

    const nearNpcInfo = this.nearNpc
      ? {
          id: this.nearNpc.id,
          name: this.nearNpc.name,
          actionLabel:
            this.nearNpc.role === 'gym_leader' || this.nearNpc.role === 'rival'
              ? 'Battle'
              : this.nearNpc.role === 'nurse'
                ? 'Heal'
                : this.nearNpc.role === 'mart'
                  ? 'Shop'
                  : 'Talk',
        }
      : null;

    this.onSnapshot({
      phase: this.phase,
      zoneName: getZoneName(this.player.x, this.player.y),
      activeTool: this.activeTool,
      spawnKind: this.spawnKind,
      weather: this.weather,
      timeOfDay: this.timeOfDay,
      muted: soundFX.isMuted(),
      onBike: this.player.onBike,
      caughtCount: this.caughtList.length,
      caughtList: [...this.caughtList],
      discoveredIds: Array.from(this.discoveredIds),
      totalDiscoveries: DISCOVERIES.length,
      latestDiscovery: this.latestDiscovery,
      activeObjectsCount: this.world.entities.length,
      windStrength: Math.round(this.windMag),
      fpsTip: '',
      promptHint,
      ropePending: this.ropeAnchor !== null,
      coins: this.coins,
      badges: [...this.badges],
      party: this.party.map((m) => ({ ...m, moves: m.moves.map((mv) => ({ ...mv })) })),
      bag: { ...this.bag },
      nearNpc: nearNpcInfo,
      battle: this.battle
        ? {
            ...this.battle,
            enemyTeam: this.battle.enemyTeam.map((e) => ({ ...e })),
          }
        : null,
      dialogue: this.dialogue ? { ...this.dialogue } : null,
      playerX: Math.round(this.player.x),
      playerY: Math.round(this.player.y),
    });
  }
}
