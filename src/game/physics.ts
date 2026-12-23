import { soundFX } from './audio';
import {
  BridgeZone,
  CreatureCatchData,
  FloatingSign,
  LightningBolt,
  Particle,
  PhysicsEntity,
  PlayerState,
  Puddle,
  Ripple,
  SootDecal,
  TireMark,
  WaterZone,
  WeatherMode,
} from './types';
import { createEntity, WORLD_H, WORLD_W, WorldData } from './worldGen';

export interface SimEffects {
  particles: Particle[];
  ripples: Ripple[];
  soot: SootDecal[];
  tireMarks: TireMark[];
  signs: FloatingSign[];
  bolts: LightningBolt[];
  puddles: Puddle[];
  addShake: (amount: number) => void;
  addHitstop: (ms: number) => void;
  unlockDiscovery: (id: string) => void;
  onCreatureCaught: (data: CreatureCatchData) => void;
}

export const GRAVITY = 980;
const MAX_PARTICLES = 460;
const MAX_RIPPLES = 100;
const MAX_SOOT = 70;
const MAX_TIREMARKS = 180;

export function createParticlePool(): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    pool.push({
      active: false,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      size: 3, life: 0, maxLife: 1,
      color: '#ffffff', alpha: 1,
      gravity: 0, drag: 1,
      kind: 'dust', angle: 0, omega: 0,
    });
  }
  return pool;
}

export function spawnParticle(pool: Particle[], p: Partial<Particle> & { x: number; y: number; kind: Particle['kind'] }) {
  for (let i = 0; i < pool.length; i++) {
    const slot = pool[i];
    if (!slot.active) {
      slot.active = true;
      slot.x = p.x;
      slot.y = p.y;
      slot.z = p.z ?? 0;
      slot.vx = p.vx ?? 0;
      slot.vy = p.vy ?? 0;
      slot.vz = p.vz ?? 0;
      slot.size = p.size ?? 4;
      slot.life = p.maxLife ?? 0.6;
      slot.maxLife = p.maxLife ?? 0.6;
      slot.color = p.color ?? '#ffffff';
      slot.alpha = p.alpha ?? 1;
      slot.gravity = p.gravity ?? 0;
      slot.drag = p.drag ?? 1.5;
      slot.kind = p.kind;
      slot.angle = p.angle ?? Math.random() * Math.PI * 2;
      slot.omega = p.omega ?? (Math.random() - 0.5) * 6;
      slot.splashOnGround = p.splashOnGround ?? false;
      return;
    }
  }
}

export function addRipple(ripples: Ripple[], x: number, y: number, maxR = 28, color = '#E6F7FF') {
  if (ripples.length >= MAX_RIPPLES) ripples.shift();
  ripples.push({ x, y, r: 4, maxR, alpha: 0.72, color });
}

export function addSoot(soot: SootDecal[], x: number, y: number, radius: number) {
  if (soot.length >= MAX_SOOT) soot.shift();
  soot.push({ x, y, radius, alpha: 0.65 });
}

export function addTireMark(marks: TireMark[], x1: number, y1: number, x2: number, y2: number, alpha = 0.28) {
  if (marks.length >= MAX_TIREMARKS) marks.shift();
  marks.push({ x1, y1, x2, y2, alpha });
}

export function addFloatingSign(signs: FloatingSign[], x: number, y: number, z: number, text: string, color = '#FFFFFF') {
  signs.push({ x, y, z, text, color, life: 0.95, maxLife: 0.95 });
}

export function addBolt(bolts: LightningBolt[], x1: number, y1: number, x2: number, y2: number, color = '#FFE45E', width = 3) {
  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
  const segs = 6;
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const jitter = (1 - Math.abs(t - 0.5) * 1.4) * 26;
    pts.push({
      x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
      y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter,
    });
  }
  pts.push({ x: x2, y: y2 });
  bolts.push({ points: pts, life: 0.18, maxLife: 0.18, color, width });
}

export function isOnBridge(x: number, y: number, bridges: BridgeZone[]): boolean {
  for (const b of bridges) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return true;
  }
  return false;
}

export function getWaterZoneAt(x: number, y: number, waterZones: WaterZone[], bridges: BridgeZone[]): WaterZone | null {
  if (isOnBridge(x, y, bridges)) return null;
  for (const w of waterZones) {
    if (x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h) return w;
  }
  return null;
}

export function getSurfaceAt(x: number, y: number, world: WorldData): PlayerState['surface'] {
  if (isOnBridge(x, y, world.bridges)) return 'wood';
  if (getWaterZoneAt(x, y, world.waterZones, world.bridges)) return 'water';
  for (const p of world.paths) {
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
      if (p.kind === 'cobble') return 'cobble';
      if (p.kind === 'deck') return 'wood';
      if (p.kind === 'sand') return 'sand';
      return 'dirt';
    }
  }
  return 'grass';
}

export function getZoneName(x: number, y: number): string {
  if (x < 710 && y < 1060) return 'Pallet Hamlet';
  if (x >= 710 && x < 1340 && y >= 620) return 'Orchard Pond';
  if (x < 1340 && y < 620) return 'Berry Orchard';
  return 'Route 1 Meadow';
}

export function addOrGrowPuddle(puddles: Puddle[], x: number, y: number, amount = 10, maxR = 46) {
  for (const pd of puddles) {
    const d = Math.hypot(pd.x - x, pd.y - y);
    if (d < pd.targetRadius + 16) {
      pd.targetRadius = Math.min(maxR, pd.targetRadius + amount * 0.55);
      pd.life = Math.max(pd.life, 28);
      return;
    }
  }
  if (puddles.length < 36) {
    puddles.push({
      id: Math.random(),
      x,
      y,
      radius: Math.max(8, amount * 0.8),
      targetRadius: Math.min(maxR, Math.max(14, amount * 1.4)),
      life: 28,
      electrified: 0,
    });
  }
}

export function triggerElectricPulse(
  x: number,
  y: number,
  radius: number,
  world: WorldData,
  fx: SimEffects,
  sourceId?: number
) {
  soundFX.playSpark();
  fx.addShake(3.5);

  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 80 + Math.random() * 190;
    spawnParticle(fx.particles, {
      x, y, z: 12,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      vz: 40 + Math.random() * 90,
      size: 3 + Math.random() * 3,
      maxLife: 0.25 + Math.random() * 0.2,
      color: i % 2 === 0 ? '#FFE866' : '#8CEEFF',
      gravity: 120,
      kind: 'spark',
    });
  }

  let hitWater = false;

  // Electrify water zones
  for (const wz of world.waterZones) {
    const cx = Math.max(wz.x, Math.min(wz.x + wz.w, x));
    const cy = Math.max(wz.y, Math.min(wz.y + wz.h, y));
    if (Math.hypot(x - cx, y - cy) <= radius + 16) {
      wz.electrified = Math.max(wz.electrified, 1.35);
      hitWater = true;
      for (let i = 0; i < 4; i++) {
        const bx = wz.x + Math.random() * wz.w;
        const by = wz.y + Math.random() * wz.h;
        addBolt(fx.bolts, cx, cy, bx, by, '#8CF0FF', 2.5);
        addRipple(fx.ripples, bx, by, 34, '#FFE866');
      }
    }
  }

  // Electrify puddles
  for (const pd of fx.puddles) {
    if (Math.hypot(x - pd.x, y - pd.y) <= pd.radius + radius) {
      pd.electrified = Math.max(pd.electrified, 1.45);
      hitWater = true;
      addBolt(fx.bolts, x, y, pd.x, pd.y, '#9EF4FF', 2.5);
      addRipple(fx.ripples, pd.x, pd.y, pd.radius + 14, '#FFE866');
    }
  }

  if (hitWater) {
    fx.unlockDiscovery('electrify_water');
  }

  // Affect entities
  for (const e of world.entities) {
    if (e.id === sourceId || e.remove) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d <= radius + e.radius) {
      if (e.conductivity > 0.35 || e.isWet > 0.25 || e.inWater) {
        e.isElectrified = 1.1;
        e.hitFlash = 0.2;
        addBolt(fx.bolts, x, y, e.x, e.y, '#FFE866', 2.5);
      }
      if (e.flammability > 0.65 && e.isWet < 0.25) {
        e.temperature = Math.max(e.temperature, 118);
      }
      if (e.kind === 'firecracker' && !e.fuseTimer) {
        e.fuseTimer = 0.45;
      }
      if (e.material === 'creature' && e.kind !== 'companion') {
        const nx = (e.x - x) / (d || 1);
        const ny = (e.y - y) / (d || 1);
        e.vx += nx * 165;
        e.vy += ny * 165;
        e.vz = Math.max(e.vz, 170);
        e.aiState = 'flee';
        e.aiTimer = 2.4;
        e.mood = 'startled';
        e.moodTimer = 1.2;
      }
    }
  }

  // Ignite dry grass if hit directly
  for (const patch of world.grassPatches) {
    if (x + radius < patch.x || x - radius > patch.x + patch.w || y + radius < patch.y || y - radius > patch.y + patch.h) continue;
    for (const blade of patch.blades) {
      const bx = patch.x + blade.rx;
      const by = patch.y + blade.ry;
      if (Math.hypot(bx - x, by - y) < radius * 0.65 && blade.burn === 0) {
        blade.burn = 0.15;
      }
    }
  }
}

export function triggerExplosion(x: number, y: number, world: WorldData, fx: SimEffects) {
  soundFX.playExplosion();
  fx.addShake(11);
  fx.addHitstop(55);
  addSoot(fx.soot, x, y, 52);
  fx.unlockDiscovery('chain_fire');

  for (let i = 0; i < 28; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 80 + Math.random() * 260;
    spawnParticle(fx.particles, {
      x, y, z: 10,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      vz: 120 + Math.random() * 240,
      size: 6 + Math.random() * 9,
      maxLife: 0.45 + Math.random() * 0.35,
      color: i % 3 === 0 ? '#FFE175' : i % 3 === 1 ? '#F06A2F' : '#5E5047',
      gravity: i % 3 === 2 ? -60 : 280,
      drag: 1.8,
      kind: i % 3 === 2 ? 'smoke' : 'flame',
    });
  }

  const blastR = 148;
  for (const e of world.entities) {
    if (e.remove) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    const d = Math.hypot(dx, dy);
    if (d < blastR) {
      const f = (1 - d / blastR);
      const nx = d > 1 ? dx / d : Math.cos(Math.random() * Math.PI * 2);
      const ny = d > 1 ? dy / d : Math.sin(Math.random() * Math.PI * 2);
      const impulse = 540 * f / Math.max(0.55, Math.sqrt(e.mass));
      e.vx += nx * impulse;
      e.vy += ny * impulse;
      e.vz += (240 + Math.random() * 140) * f;
      e.omega += (Math.random() - 0.5) * 14 * f;
      e.hitFlash = 0.25;
      if (e.flammability > 0.3 && e.isWet < 0.4) {
        e.temperature = Math.max(e.temperature, 130);
      }
      if (e.fragility > 0 && impulse * e.mass > e.fragility * 0.8) {
        e.broken = true;
      }
      if (e.kind === 'firecracker' && !e.fuseTimer && d > 8) {
        e.fuseTimer = 0.25 + Math.random() * 0.35;
      }
    }
  }

  // Shake nearby trees to drop berries!
  for (const tr of world.trees) {
    if (Math.hypot(tr.x - x, tr.y - y) < blastR + tr.canopyRadius) {
      shakeTree(tr, world, fx);
    }
  }
}

export function shakeTree(tree: WorldData['trees'][number], world: WorldData, fx: SimEffects) {
  tree.shake = Math.min(1.0, tree.shake + 0.7);
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * Math.PI * 2;
    spawnParticle(fx.particles, {
      x: tree.x + (Math.random() - 0.5) * tree.canopyRadius * 1.1,
      y: tree.y + (Math.random() - 0.5) * tree.canopyRadius * 0.7,
      z: 52 + Math.random() * 20,
      vx: Math.cos(a) * 40,
      vy: Math.sin(a) * 30,
      vz: 15,
      size: 5 + Math.random() * 3,
      maxLife: 1.1 + Math.random() * 0.6,
      color: i % 2 === 0 ? '#5FA652' : '#7BC265',
      gravity: 75,
      drag: 1.1,
      kind: 'leaf',
    });
  }
  if (tree.hasBerries && tree.berryCount > 0) {
    tree.berryCount -= 1;
    const dropA = Math.random() * Math.PI * 2;
    const dist = tree.trunkRadius + 24 + Math.random() * 26;
    const b = createEntity(
      tree.berryKind,
      tree.x + Math.cos(dropA) * dist,
      tree.y + Math.sin(dropA) * dist,
      46,
      { vx: Math.cos(dropA) * 55, vy: Math.sin(dropA) * 55, vz: 60 }
    );
    world.entities.push(b);
    soundFX.playImpact('organic', 140);
    fx.unlockDiscovery('shake_tree');
  }
}

function shatterEntity(e: PhysicsEntity, world: WorldData, fx: SimEffects) {
  e.remove = true;
  soundFX.playShatter(e.material);
  fx.addShake(e.material === 'wood' ? 4.5 : 3.0);
  fx.addHitstop(28);
  fx.unlockDiscovery('shatter_prop');

  const count = e.material === 'wood' ? 10 : 12;
  const col =
    e.material === 'wood' ? '#B9844E'
    : e.material === 'ceramic' ? '#C96D4B'
    : '#C8EEF7';

  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 70 + Math.random() * 145;
    spawnParticle(fx.particles, {
      x: e.x, y: e.y, z: e.z + 8,
      vx: e.vx * 0.35 + Math.cos(a) * sp,
      vy: e.vy * 0.35 + Math.sin(a) * sp,
      vz: 90 + Math.random() * 160,
      size: 4 + Math.random() * 4,
      maxLife: 0.65 + Math.random() * 0.4,
      color: i % 3 === 0 && e.material === 'wood' ? '#7E542B' : col,
      gravity: 560,
      drag: 0.9,
      kind: e.material === 'wood' ? 'splinter' : 'shard',
    });
  }

  // Sometimes spill a berry out of a wooden crate!
  if (e.kind === 'crate' && Math.random() < 0.45) {
    const b = createEntity(Math.random() < 0.65 ? 'oran_berry' : 'sitrus_berry', e.x, e.y, 14, {
      vx: (Math.random() - 0.5) * 90,
      vy: (Math.random() - 0.5) * 90,
      vz: 145,
    });
    world.entities.push(b);
  }
}

export function stepSimulation(
  dt: number,
  world: WorldData,
  player: PlayerState,
  windX: number,
  windY: number,
  weather: WeatherMode,
  fx: SimEffects
) {
  const windMag = Math.hypot(windX, windY);

  // Weather rain drops & puddles
  if (weather === 'rainy' || weather === 'stormy') {
    if (Math.random() < (weather === 'stormy' ? 0.55 : 0.35)) {
      const px = Math.random() * WORLD_W;
      const py = Math.random() * WORLD_H;
      if (getWaterZoneAt(px, py, world.waterZones, world.bridges)) {
        addRipple(fx.ripples, px, py, 16, '#D9F2FF');
      } else if (Math.random() < 0.35) {
        addOrGrowPuddle(fx.puddles, px, py, 6, 48);
      }
    }
  }

  // Decay puddles slowly in dry weather
  for (let i = fx.puddles.length - 1; i >= 0; i--) {
    const pd = fx.puddles[i];
    if (pd.electrified > 0) pd.electrified = Math.max(0, pd.electrified - dt);
    if (weather === 'rainy' || weather === 'stormy') {
      pd.radius += (pd.targetRadius - pd.radius) * Math.min(1, dt * 1.4);
      pd.life = Math.min(35, pd.life + dt * 0.5);
    } else {
      pd.life -= dt;
      pd.radius += (Math.min(pd.targetRadius, Math.max(0, pd.life * 2.2)) - pd.radius) * Math.min(1, dt * 1.8);
      if (pd.life <= 0 || pd.radius < 2) {
        fx.puddles.splice(i, 1);
      }
    }
  }

  // Decay water electrification
  for (const wz of world.waterZones) {
    if (wz.electrified > 0) {
      wz.electrified = Math.max(0, wz.electrified - dt);
      if (Math.random() < 0.25) {
        addRipple(fx.ripples, wz.x + Math.random() * wz.w, wz.y + Math.random() * wz.h, 24, '#FFE866');
      }
    }
  }

  // Update campfires
  let burningCount = 0;
  for (const cf of world.campfires) {
    cf.emberPhase += dt * 4.2;
    if (weather === 'rainy' || weather === 'stormy') {
      if (cf.intensity > 0) {
        cf.intensity = Math.max(0, cf.intensity - dt * 0.06);
        if (Math.random() < 0.16) {
          spawnParticle(fx.particles, {
            x: cf.x + (Math.random() - 0.5) * 16,
            y: cf.y + (Math.random() - 0.5) * 12,
            z: 18,
            vx: windX * 0.4,
            vy: windY * 0.4 - 16,
            vz: 48,
            size: 9 + Math.random() * 6,
            maxLife: 0.9,
            color: '#E5EEF2',
            alpha: 0.48,
            gravity: -18,
            drag: 1.0,
            kind: 'steam',
          });
        }
      }
    }
    if (cf.intensity > 0.05) {
      if (Math.random() < 0.35 * cf.intensity) {
        spawnParticle(fx.particles, {
          x: cf.x + (Math.random() - 0.5) * 14,
          y: cf.y + (Math.random() - 0.5) * 10,
          z: 14,
          vx: windX * 0.5 + (Math.random() - 0.5) * 18,
          vy: windY * 0.5 - 12,
          vz: 55 + Math.random() * 65,
          size: 2.5 + Math.random() * 2.5,
          maxLife: 0.6 + Math.random() * 0.4,
          color: Math.random() < 0.5 ? '#FFD452' : '#F26B29',
          gravity: -15,
          drag: 1.2,
          kind: 'spark',
        });
      }
      if (Math.random() < 0.18 * cf.intensity) {
        spawnParticle(fx.particles, {
          x: cf.x + (Math.random() - 0.5) * 10,
          y: cf.y,
          z: 24,
          vx: windX * 0.8 + (Math.random() - 0.5) * 12,
          vy: windY * 0.8 - 14,
          vz: 36 + Math.random() * 20,
          size: 10 + Math.random() * 8,
          maxLife: 1.3 + Math.random() * 0.6,
          color: '#5C544F',
          alpha: 0.32,
          gravity: -8,
          drag: 0.7,
          kind: 'smoke',
        });
      }
      // Radiate heat to nearby objects
      for (const e of world.entities) {
        const d = Math.hypot(e.x - cf.x, e.y - cf.y);
        if (d < 92) {
          const heat = (1 - d / 92) * 85 * cf.intensity * dt;
          e.temperature = Math.min(200, e.temperature + heat);
          if (e.isWet > 0) {
            e.isWet = Math.max(0, e.isWet - dt * 0.35);
          }
          if ((e.kind === 'oran_berry' || e.kind === 'sitrus_berry') && !e.isCooked && d < 66) {
            e.charred = Math.min(1, e.charred + dt * 0.36);
            if (e.charred >= 0.45) {
              e.isCooked = true;
              fx.unlockDiscovery('cook_berry');
              addFloatingSign(fx.signs, e.x, e.y, 26, 'Toasted!', '#F8C957');
              for (let k = 0; k < 6; k++) {
                spawnParticle(fx.particles, {
                  x: e.x, y: e.y, z: 10,
                  vx: (Math.random() - 0.5) * 40,
                  vy: (Math.random() - 0.5) * 40,
                  vz: 50 + Math.random() * 35,
                  size: 3.5, maxLife: 0.6, color: '#FFE074', kind: 'star',
                });
              }
            }
          }
        }
      }
    }
  }

  // Update trees sway/shake
  for (const tr of world.trees) {
    tr.shake = Math.max(0, tr.shake - dt * 2.4);
  }

  // Update tall grass blades (spring-damper bending from wind, player, and entities)
  for (const patch of world.grassPatches) {
    for (const blade of patch.blades) {
      const bx = patch.x + blade.rx;
      const by = patch.y + blade.ry;

      // Ambient wind force
      let targetX = windX * 0.045 + Math.sin(performance.now() * 0.0022 + blade.phase) * (2.2 + windMag * 0.025);
      let targetY = windY * 0.03;

      // Player push
      const dp = Math.hypot(player.x - bx, player.y - by);
      if (dp < 28 && player.z < 18) {
        const push = (1 - dp / 28) * 14;
        targetX += ((bx - player.x) / (dp || 1)) * push;
        targetY += ((by - player.y) / (dp || 1)) * push;
      }

      // Spring towards target bend
      blade.vbX += (targetX - blade.bendX) * 58 * dt;
      blade.vbY += (targetY - blade.bendY) * 58 * dt;
      blade.vbX *= Math.max(0, 1 - 9 * dt);
      blade.vbY *= Math.max(0, 1 - 9 * dt);
      blade.bendX += blade.vbX * dt;
      blade.bendY += blade.vbY * dt;

      // Burning grass propagation
      if (blade.burn > 0) {
        if (weather === 'rainy' || weather === 'stormy') {
          blade.burn = Math.max(0, blade.burn - dt * 0.8);
        } else if (blade.burn < 1) {
          blade.burn = Math.min(1, blade.burn + dt * 0.25);
          if (Math.random() < 0.06) {
            spawnParticle(fx.particles, {
              x: bx, y: by, z: 8,
              vx: windX * 0.4, vy: windY * 0.4 - 6, vz: 32,
              size: 4 + Math.random() * 4, maxLife: 0.35, color: '#F58529', kind: 'flame',
            });
          }
          if (blade.burn > 0.35 && Math.random() < 0.03) {
            for (const other of patch.blades) {
              if (other.burn === 0 && Math.hypot(other.rx - blade.rx, other.ry - blade.ry) < 24) {
                other.burn = 0.1;
                break;
              }
            }
          }
        }
      }
    }
  }

  // Update creatures AI
  for (const e of world.entities) {
    if (e.remove || e.heldByPlayer) continue;
    if (e.material === 'creature') {
      updateCreatureAI(e, dt, world, player, fx);
    }
    if (e.kind === 'capture_sphere') {
      updateCaptureSphere(e, dt, world, fx);
    }
  }

  // Solve Spring Rope Tethers (Hooke's law)
  for (let i = world.ropes.length - 1; i >= 0; i--) {
    const r = world.ropes[i];
    const b = world.entities.find(e => e.id === r.bId && !e.remove);
    if (!b) {
      world.ropes.splice(i, 1);
      continue;
    }
    let ax = r.ax;
    let ay = r.ay;
    let a: PhysicsEntity | undefined;
    if (r.aId === -1) {
      // Attached to Player / Bike!
      ax = player.x;
      ay = player.y;
      if (player.onBike && Math.hypot(player.vx, player.vy) > 95) {
        fx.unlockDiscovery('bike_tow');
      }
    } else if (r.aId !== null) {
      a = world.entities.find(e => e.id === r.aId && !e.remove);
      if (!a) {
        world.ropes.splice(i, 1);
        continue;
      }
      ax = a.x;
      ay = a.y;
    }

    const dx = b.x - ax;
    const dy = b.y - ay;
    const dist = Math.hypot(dx, dy);
    if (dist > r.restLength && dist > 0.01) {
      const stretch = dist - r.restLength;
      const nx = dx / dist;
      const ny = dy / dist;
      const force = stretch * r.stiffness;
      const bInvM = b.heldByPlayer ? 0.15 : 1 / Math.max(0.4, b.mass);
      b.vx -= nx * force * bInvM * dt * 2.5;
      b.vy -= ny * force * bInvM * dt * 2.5;

      // Damping along rope axis
      if (a) {
        const aInvM = a.heldByPlayer ? 0.15 : 1 / Math.max(0.4, a.mass);
        a.vx += nx * force * aInvM * dt * 2.5;
        a.vy += ny * force * aInvM * dt * 2.5;
      } else if (r.aId === -1) {
        player.vx += nx * force * 0.25 * dt;
        player.vy += ny * force * 0.25 * dt;
      }
    }
  }

  // Integrate physics bodies (2 substeps for solid collision response)
  const substeps = 2;
  const subDt = dt / substeps;
  for (let s = 0; s < substeps; s++) {
    for (const e of world.entities) {
      if (e.remove) continue;
      e.age = (e.age ?? 0) + subDt;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - subDt);
      if (e.isElectrified > 0) e.isElectrified = Math.max(0, e.isElectrified - subDt);
      if (e.moodTimer && e.moodTimer > 0) {
        e.moodTimer -= subDt;
        if (e.moodTimer <= 0) e.mood = 'none';
      }
      // Recover squash-stretch smoothly
      e.squashX += (1 - e.squashX) * Math.min(1, subDt * 12);
      e.squashY += (1 - e.squashY) * Math.min(1, subDt * 12);

      if (e.heldByPlayer || e.isStatic) continue;

      // Paper airplane glides dramatically in wind!
      if (e.kind === 'paper_plane') {
        const airSpeed = Math.hypot(e.vx, e.vy);
        if (e.z > 2 || windMag > 45 || airSpeed > 130) {
          e.vz -= GRAVITY * 0.14 * subDt;
          e.vx += windX * 2.1 * subDt;
          e.vy += windY * 2.1 * subDt;
          if (airSpeed > 40) {
            e.angle = Math.atan2(e.vy, e.vx);
          }
          if (windMag > 90 && e.z > 12) {
            fx.unlockDiscovery('paper_glide');
          }
        } else {
          e.vz -= GRAVITY * 0.4 * subDt;
        }
      } else {
        e.vz -= GRAVITY * subDt;
      }

      // Wind push scaled inversely by mass
      const windFactor = e.kind === 'paper_plane' ? 2.4 : e.z > 6 ? 1.0 : 0.45;
      e.vx += (windX * windFactor * 0.85 / Math.max(0.25, e.mass)) * subDt;
      e.vy += (windY * windFactor * 0.85 / Math.max(0.25, e.mass)) * subDt;

      // Check water zone
      const wz = getWaterZoneAt(e.x, e.y, world.waterZones, world.bridges);
      const wasInWater = e.inWater;
      e.inWater = wz !== null && e.z <= 8;

      if (e.inWater && wz) {
        if (!wasInWater && e.vz < -110) {
          // Stone/ball skipping physics!
          const horizSpeed = Math.hypot(e.vx, e.vy);
          if ((e.material === 'rubber' || e.material === 'sphere' || e.kind === 'paper_plane') && horizSpeed > 195 && e.skipCount < 4) {
            e.z = 2;
            e.vz = Math.abs(e.vz) * 0.62;
            e.vx *= 0.84;
            e.vy *= 0.84;
            e.skipCount += 1;
            addRipple(fx.ripples, e.x, e.y, 28, '#FFFFFF');
            soundFX.playSplash(0.35);
            if (e.skipCount >= 2) {
              fx.unlockDiscovery('skip_water');
              addFloatingSign(fx.signs, e.x, e.y, 22, `Skip ×${e.skipCount}!`, '#B8F2FF');
            }
            continue;
          } else {
            soundFX.playSplash(Math.min(1, Math.abs(e.vz) / 360));
            addRipple(fx.ripples, e.x, e.y, 32 + e.radius, '#E6FAFF');
            for (let k = 0; k < 7; k++) {
              const a = Math.random() * Math.PI * 2;
              spawnParticle(fx.particles, {
                x: e.x, y: e.y, z: 4,
                vx: Math.cos(a) * (40 + Math.random() * 85),
                vy: Math.sin(a) * (40 + Math.random() * 85),
                vz: 90 + Math.random() * 140,
                size: 3.5 + Math.random() * 3,
                maxLife: 0.45, color: '#C2F0FF', gravity: 480, kind: 'water',
              });
            }
          }
        }
        e.isWet = Math.min(1, e.isWet + subDt * 2.5);
        if (e.burnTimer > 0) {
          e.burnTimer = 0;
          soundFX.playSteam();
          fx.unlockDiscovery('steam_cloud');
          for (let k = 0; k < 5; k++) {
            spawnParticle(fx.particles, {
              x: e.x, y: e.y, z: 10,
              vx: windX * 0.4 + (Math.random() - 0.5) * 20,
              vy: windY * 0.4 - 12,
              vz: 45 + Math.random() * 30,
              size: 10, maxLife: 0.85, color: '#ECF6FA', alpha: 0.6, gravity: -20, kind: 'steam',
            });
          }
        }
        // Water current push & drag
        e.vx += wz.flowX * 2.2 * subDt;
        e.vy += wz.flowY * 2.2 * subDt;
        const wDrag = Math.max(0, 1 - 3.6 * subDt);
        e.vx *= wDrag;
        e.vy *= wDrag;
        // Buoyancy bobbing
        if (e.buoyancy >= 1) {
          e.z = Math.max(-2, e.z);
          if (e.z < 1) {
            e.vz += (2.5 - e.z) * 18 * e.buoyancy * subDt;
            e.vz *= Math.max(0, 1 - 5.5 * subDt);
          }
        }
        // Periodic ripples when moving
        if (Math.hypot(e.vx, e.vy) > 18 && (e.lastRippleTime ?? 0) <= 0) {
          addRipple(fx.ripples, e.x, e.y, e.radius + 14, '#D6F5FF');
          e.lastRippleTime = 0.35;
        }
        if ((e.lastRippleTime ?? 0) > 0) e.lastRippleTime = (e.lastRippleTime ?? 0) - subDt;
        if (wz.electrified > 0 && e.conductivity >= 0.05) {
          e.isElectrified = Math.max(e.isElectrified, 0.3);
        }
      }

      // Position integration
      e.x += e.vx * subDt;
      e.y += e.vy * subDt;
      e.z += e.vz * subDt;
      e.angle += e.omega * subDt;

      // Ground bounce
      if (e.z < 0) {
        const impactVz = -e.vz;
        e.z = 0;
        if (impactVz > 75) {
          e.vz = impactVz * e.restitution;
          e.squashX = 1.18;
          e.squashY = 0.82;
          if (!e.inWater) {
            soundFX.playImpact(e.material, impactVz);
            if (e.fragility > 0 && impactVz * e.mass > e.fragility * 1.15) {
              e.broken = true;
            }
          }
          if (e.kind === 'capture_sphere' && e.sphereState === 'thrown' && Math.hypot(e.vx, e.vy) < 40) {
            e.sphereState = 'idle';
          }
        } else {
          e.vz = 0;
          if (e.skipCount > 0) e.skipCount = 0;
        }
      }

      // Ground / air friction & drag
      if (e.z <= 0.5 && !e.inWater) {
        const wetSlip = e.isWet > 0.3 ? 0.65 : 1.0;
        const fric = Math.max(0, 1 - (e.friction * 4.2 * wetSlip) * subDt);
        e.vx *= fric;
        e.vy *= fric;
        e.omega *= Math.max(0, 1 - 4.8 * subDt);
        if (Math.hypot(e.vx, e.vy) > 15 && e.material !== 'creature' && e.kind !== 'crate' && e.kind !== 'ceramic_pot' && e.kind !== 'metal_bucket' && e.kind !== 'trampoline' && e.kind !== 'firecracker') {
          e.omega = (e.vx * 0.03) + e.omega * 0.85;
        }
      } else if (!e.inWater) {
        const airDrag = Math.max(0, 1 - e.drag * 0.45 * subDt);
        e.vx *= airDrag;
        e.vy *= airDrag;
        e.omega *= Math.max(0, 1 - 0.8 * subDt);
      }

      // World boundary bounce
      const margin = e.radius + 22;
      if (e.x < margin) { e.x = margin; e.vx = Math.abs(e.vx) * e.restitution; }
      if (e.x > WORLD_W - margin) { e.x = WORLD_W - margin; e.vx = -Math.abs(e.vx) * e.restitution; }
      if (e.y < margin) { e.y = margin; e.vy = Math.abs(e.vy) * e.restitution; }
      if (e.y > WORLD_H - margin) { e.y = WORLD_H - margin; e.vy = -Math.abs(e.vy) * e.restitution; }

      // Static rectangles (buildings, fences, signs, posts)
      for (const st of world.statics) {
        if (!st.solid) continue;
        const cx = Math.max(st.x, Math.min(st.x + st.w, e.x));
        const cy = Math.max(st.y, Math.min(st.y + st.h, e.y));
        const dx = e.x - cx;
        const dy = e.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < e.radius) {
          const nx = dist > 0.01 ? dx / dist : 0;
          const ny = dist > 0.01 ? dy / dist : 1;
          const overlap = e.radius - dist;
          e.x += nx * overlap;
          e.y += ny * overlap;
          const vn = e.vx * nx + e.vy * ny;
          if (vn < 0) {
            const imp = -vn * e.mass;
            e.vx -= (1 + e.restitution) * vn * nx;
            e.vy -= (1 + e.restitution) * vn * ny;
            if (Math.abs(vn) > 75) {
              soundFX.playImpact(e.material, Math.abs(vn));
              e.squashX = 0.85;
              e.squashY = 1.15;
            }
            if (e.fragility > 0 && imp > e.fragility) {
              e.broken = true;
            }
          }
        }
      }

      // Tree trunk collisions + berry shaking!
      for (const tr of world.trees) {
        const dx = e.x - tr.x;
        const dy = e.y - tr.y;
        const dist = Math.hypot(dx, dy);
        const minDist = e.radius + tr.trunkRadius;
        if (dist < minDist) {
          const nx = dist > 0.01 ? dx / dist : 1;
          const ny = dist > 0.01 ? dy / dist : 0;
          e.x += nx * (minDist - dist);
          e.y += ny * (minDist - dist);
          const vn = e.vx * nx + e.vy * ny;
          if (vn < 0) {
            e.vx -= (1 + e.restitution) * vn * nx;
            e.vy -= (1 + e.restitution) * vn * ny;
            if (Math.abs(vn) > 120) {
              shakeTree(tr, world, fx);
              soundFX.playImpact('wood', Math.abs(vn));
            }
          }
        }
      }
    }

    // Entity vs Entity collisions
    const ents = world.entities;
    for (let i = 0; i < ents.length; i++) {
      const a = ents[i];
      if (a.remove) continue;
      for (let j = i + 1; j < ents.length; j++) {
        const b = ents[j];
        if (b.remove) continue;
        // Skip if wildly separated in altitude
        if (Math.abs(a.z - b.z) > Math.max(a.height, b.height) + 8) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq >= minDist * minDist) continue;

        // Special case: Capture Sphere hitting a wild creature!
        if (
          (a.kind === 'capture_sphere' && a.sphereState === 'thrown' && b.material === 'creature' && b.kind !== 'companion') ||
          (b.kind === 'capture_sphere' && b.sphereState === 'thrown' && a.material === 'creature' && a.kind !== 'companion')
        ) {
          const sphere = a.kind === 'capture_sphere' ? a : b;
          const target = a.kind === 'capture_sphere' ? b : a;
          startCatchSequence(sphere, target, fx);
          continue;
        }

        // Special case: Trampoline spring pad launches anything landing on it!
        if (a.kind === 'trampoline' && b.z < 14 && b.vz <= 20) {
          b.vz = 340 + Math.random() * 60;
          b.z = Math.max(b.z, 4);
          a.squashX = 1.28; a.squashY = 0.72;
          soundFX.playImpact('rubber', 320);
          continue;
        }
        if (b.kind === 'trampoline' && a.z < 14 && a.vz <= 20) {
          a.vz = 340 + Math.random() * 60;
          a.z = Math.max(a.z, 4);
          b.squashX = 1.28; b.squashY = 0.72;
          soundFX.playImpact('rubber', 320);
          continue;
        }

        const dist = Math.sqrt(distSq) || 0.01;
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;

        const invA = a.heldByPlayer || a.isStatic ? 0 : 1 / Math.max(0.2, a.mass);
        const invB = b.heldByPlayer || b.isStatic ? 0 : 1 / Math.max(0.2, b.mass);
        const invSum = invA + invB;
        if (invSum === 0) continue;

        a.x -= nx * overlap * (invA / invSum);
        a.y -= ny * overlap * (invA / invSum);
        b.x += nx * overlap * (invB / invSum);
        b.y += ny * overlap * (invB / invSum);

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;
        if (velAlongNormal > 0) continue;

        const eRest = Math.max(a.restitution, b.restitution);
        const jImp = -(1 + eRest) * velAlongNormal / invSum;

        a.vx -= jImp * invA * nx;
        a.vy -= jImp * invA * ny;
        b.vx += jImp * invB * nx;
        b.vy += jImp * invB * ny;

        // Heat / fire transfer on contact
        if (a.burnTimer > 0 && b.flammability > 0.3 && b.isWet < 0.3) b.temperature = Math.max(b.temperature, 110);
        if (b.burnTimer > 0 && a.flammability > 0.3 && a.isWet < 0.3) a.temperature = Math.max(a.temperature, 110);
        // Electricity transfer on contact
        if (a.isElectrified > 0 && b.conductivity > 0.4) b.isElectrified = Math.max(b.isElectrified, 0.4);
        if (b.isElectrified > 0 && a.conductivity > 0.4) a.isElectrified = Math.max(a.isElectrified, 0.4);

        const relSpeed = Math.abs(velAlongNormal);
        if (relSpeed > 75 && s === 0) {
          soundFX.playImpact(a.mass >= b.mass ? a.material : b.material, relSpeed);
          a.squashX = 1.09; a.squashY = 0.91;
          b.squashX = 0.91; b.squashY = 1.09;
          if (relSpeed > 260) {
            fx.addShake(Math.min(6, relSpeed * 0.012));
          }
          if (a.fragility > 0 && jImp > a.fragility) a.broken = true;
          if (b.fragility > 0 && jImp > b.fragility) b.broken = true;
        }
      }
    }
  }

  // Player collisions with entities (kicking balls, pushing crates, bike ramming!)
  for (const e of world.entities) {
    if (e.remove || e.heldByPlayer) continue;
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const pRad = player.onBike ? 17 : 13;
    const minDist = e.radius + pRad;
    const dist = Math.hypot(dx, dy);

    // Trampoline launches player too!
    if (e.kind === 'trampoline' && dist < e.radius + 6 && player.z <= 8 && player.vz <= 10) {
      player.vz = 360;
      player.z = 4;
      e.squashX = 1.3; e.squashY = 0.7;
      soundFX.playImpact('rubber', 320);
      continue;
    }

    if (dist < minDist && player.z < e.height + 6 && e.z < 24) {
      const nx = dist > 0.01 ? dx / dist : 1;
      const ny = dist > 0.01 ? dy / dist : 0;
      const overlap = minDist - dist;
      const pushSpeed = Math.hypot(player.vx, player.vy);

      e.x += nx * overlap * 0.85;
      e.y += ny * overlap * 0.85;
      player.x -= nx * overlap * 0.15;
      player.y -= ny * overlap * 0.15;

      const kickMult = player.onBike ? 1.85 : 1.1;
      const impulse = Math.max(70, pushSpeed * kickMult) / Math.max(0.5, Math.sqrt(e.mass));
      e.vx += nx * impulse;
      e.vy += ny * impulse;
      if (player.onBike && pushSpeed > 180) {
        e.vz = Math.max(e.vz, 120);
        fx.addShake(4);
        if (e.fragility > 0 && pushSpeed * 1.4 > e.fragility) {
          e.broken = true;
        }
      }
      if (pushSpeed > 65) {
        soundFX.playImpact(e.material, pushSpeed);
      }
    }
  }

  // Handle fire, burn timers, firecracker fuses, and shattering
  for (let i = world.entities.length - 1; i >= 0; i--) {
    const e = world.entities[i];
    if (e.broken && !e.remove) {
      shatterEntity(e, world, fx);
    }
    if (e.remove) {
      world.entities.splice(i, 1);
      continue;
    }

    // Wetness dries gradually
    if (weather === 'rainy' || weather === 'stormy') {
      e.isWet = Math.min(1, e.isWet + dt * 0.35);
      e.temperature = Math.max(18, e.temperature - dt * 22);
    } else if (!e.inWater && e.isWet > 0) {
      e.isWet = Math.max(0, e.isWet - dt * 0.08);
    }

    // Firecracker fuse
    if (e.kind === 'firecracker' && (e.fuseTimer ?? 0) > 0) {
      e.fuseTimer = (e.fuseTimer ?? 0) - dt;
      if (Math.random() < 0.7) {
        spawnParticle(fx.particles, {
          x: e.x, y: e.y, z: e.z + 14,
          vx: (Math.random() - 0.5) * 60,
          vy: (Math.random() - 0.5) * 60,
          vz: 80 + Math.random() * 60,
          size: 3, maxLife: 0.25, color: '#FFE066', kind: 'spark',
        });
      }
      if ((e.fuseTimer ?? 0) <= 0) {
        e.remove = true;
        triggerExplosion(e.x, e.y, world, fx);
        world.entities.splice(i, 1);
        continue;
      }
    }

    // Ignition logic
    if (e.flammability > 0 && e.temperature >= 100 && e.burnTimer <= 0 && e.isWet < 0.35) {
      if (e.kind === 'firecracker') {
        e.fuseTimer = 0.85;
      } else {
        e.burnTimer = 8.5 + Math.random() * 4;
      }
    }

    if (e.burnTimer > 0) {
      burningCount++;
      if (weather === 'rainy' || weather === 'stormy') {
        e.burnTimer -= dt * 2.5;
        if (Math.random() < 0.3) {
          spawnParticle(fx.particles, {
            x: e.x, y: e.y, z: e.z + 14,
            vx: windX * 0.4, vy: windY * 0.4 - 10, vz: 44,
            size: 8, maxLife: 0.7, color: '#E8F2F7', alpha: 0.5, gravity: -15, kind: 'steam',
          });
        }
      } else {
        e.burnTimer -= dt;
        e.charred = Math.min(1, e.charred + dt * 0.14);
        if (Math.random() < 0.45) {
          spawnParticle(fx.particles, {
            x: e.x + (Math.random() - 0.5) * e.radius,
            y: e.y + (Math.random() - 0.5) * e.radius * 0.7,
            z: e.z + 10,
            vx: windX * 0.55 + (Math.random() - 0.5) * 18,
            vy: windY * 0.55 - 8,
            vz: 45 + Math.random() * 45,
            size: 5 + Math.random() * 5,
            maxLife: 0.35 + Math.random() * 0.2,
            color: Math.random() < 0.5 ? '#FFD452' : '#EF6A2B',
            gravity: -25, kind: 'flame',
          });
        }
        // Spread fire to nearby flammables
        if (Math.random() < 0.08) {
          for (const o of world.entities) {
            if (o.id !== e.id && o.flammability > 0.3 && o.isWet < 0.3 && Math.hypot(o.x - e.x, o.y - e.y) < 58) {
              o.temperature = Math.min(180, o.temperature + 18);
            }
          }
        }
      }
      if (e.burnTimer <= 0 && e.kind === 'paper_plane') {
        addSoot(fx.soot, e.x, e.y, 14);
        world.entities.splice(i, 1);
      }
    } else if (e.temperature > 20 && e.kind !== 'ember_lizard') {
      e.temperature = Math.max(20, e.temperature - dt * 6);
    }
  }

  if (burningCount >= 3) {
    fx.unlockDiscovery('chain_fire');
  }

  // Update particles
  for (let i = 0; i < fx.particles.length; i++) {
    const p = fx.particles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.vz -= p.gravity * dt;
    if (p.kind === 'leaf' || p.kind === 'smoke' || p.kind === 'steam') {
      p.vx += windX * 0.8 * dt;
      p.vy += windY * 0.8 * dt;
    }
    const d = Math.max(0, 1 - p.drag * dt);
    p.vx *= d;
    p.vy *= d;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.angle += p.omega * dt;

    if (p.z < 0) {
      p.z = 0;
      if (p.kind === 'water' && p.splashOnGround) {
        p.active = false;
        if (Math.random() < 0.25) {
          addOrGrowPuddle(fx.puddles, p.x, p.y, 5, 42);
        }
        if (getWaterZoneAt(p.x, p.y, world.waterZones, world.bridges)) {
          addRipple(fx.ripples, p.x, p.y, 14, '#D9F6FF');
        }
      } else if (p.kind === 'shard' || p.kind === 'splinter') {
        p.vz = -p.vz * 0.25;
        p.vx *= 0.6;
        p.vy *= 0.6;
      } else {
        p.vz = 0;
      }
    }
  }

  // Update ripples, signs, bolts, clouds
  for (let i = fx.ripples.length - 1; i >= 0; i--) {
    const r = fx.ripples[i];
    r.r += (r.maxR - r.r) * Math.min(1, dt * 3.8) + dt * 10;
    r.alpha -= dt * 0.85;
    if (r.alpha <= 0 || r.r >= r.maxR) fx.ripples.splice(i, 1);
  }
  for (let i = fx.signs.length - 1; i >= 0; i--) {
    const sg = fx.signs[i];
    sg.life -= dt;
    sg.z += dt * 28;
    if (sg.life <= 0) fx.signs.splice(i, 1);
  }
  for (let i = fx.bolts.length - 1; i >= 0; i--) {
    fx.bolts[i].life -= dt;
    if (fx.bolts[i].life <= 0) fx.bolts.splice(i, 1);
  }
  for (const c of world.clouds) {
    c.x += (c.speed + windX * 0.35) * dt;
    c.y += windY * 0.15 * dt;
    if (c.x - c.rx > WORLD_W + 120) c.x = -c.rx - 100;
    if (c.x + c.rx < -120) c.x = WORLD_W + c.rx + 100;
    if (c.y - c.ry > WORLD_H + 100) c.y = -c.ry - 80;
    if (c.y + c.ry < -100) c.y = WORLD_H + c.ry + 80;
  }
  for (let i = fx.tireMarks.length - 1; i >= 0; i--) {
    fx.tireMarks[i].alpha -= dt * 0.012;
    if (fx.tireMarks[i].alpha <= 0) fx.tireMarks.splice(i, 1);
  }
}

function updateCreatureAI(
  e: PhysicsEntity,
  dt: number,
  world: WorldData,
  player: PlayerState,
  fx: SimEffects
) {
  e.animPhase = (e.animPhase ?? 0) + dt * 5;
  e.aiTimer = (e.aiTimer ?? 0) - dt;

  // Companion spark mouse behavior
  if (e.kind === 'companion') {
    const dp = Math.hypot(player.x - e.x, player.y - e.y);
    // Look for nearby soccer ball to chase playfully!
    let targetX = player.x - player.facingX * 42;
    let targetY = player.y - player.facingY * 42;
    const nearBall = world.entities.find(
      o => (o.kind === 'soccer_ball' || o.kind === 'rubber_ball') && Math.hypot(o.x - e.x, o.y - e.y) < 120 && Math.hypot(o.x - player.x, o.y - player.y) < 220
    );
    if (nearBall && dp < 190 && Math.hypot(nearBall.vx, nearBall.vy) > 25) {
      targetX = nearBall.x;
      targetY = nearBall.y;
      e.mood = 'happy';
      e.moodTimer = 0.8;
    }

    const dx = targetX - e.x;
    const dy = targetY - e.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 28) {
      const sp = player.onBike ? 290 : Math.min(205, 85 + dist * 0.9);
      e.vx += ((dx / dist) * sp - e.vx) * Math.min(1, dt * 6);
      e.vy += ((dy / dist) * sp - e.vy) * Math.min(1, dt * 6);
      e.facing = Math.atan2(dy, dx);
      if (e.z === 0 && Math.sin(e.animPhase * 2) > 0.85) {
        e.vz = 75;
      }
    }
    return;
  }

  // Wild creatures react to player proximity
  const dp = Math.hypot(player.x - e.x, player.y - e.y);
  const scaredDist = player.onBike ? 155 : 88;
  if (dp < scaredDist && e.kind !== 'shell_turtle') {
    e.aiState = 'flee';
    e.aiTimer = 1.6;
    e.mood = 'startled';
    e.moodTimer = 0.9;
  }

  if (e.aiState === 'flee') {
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    const fleeSpeed = e.kind === 'bird' ? 165 : e.kind === 'pond_frog' ? 120 : 105;
    e.vx += ((dx / d) * fleeSpeed - e.vx) * Math.min(1, dt * 5);
    e.vy += ((dy / d) * fleeSpeed - e.vy) * Math.min(1, dt * 5);
    e.facing = Math.atan2(dy, dx);
    if (e.z === 0 && Math.random() < (e.kind === 'bird' ? 0.12 : 0.06)) {
      e.vz = e.kind === 'bird' ? 185 : 135;
    }
    if ((e.aiTimer ?? 0) <= 0 && dp > scaredDist * 1.4) {
      e.aiState = 'wander';
      e.aiTimer = 1.5;
    }
    return;
  }

  // Ember lizard warms near campfire or sparks softly
  if (e.kind === 'ember_lizard' && Math.random() < 0.04) {
    spawnParticle(fx.particles, {
      x: e.x - Math.cos(e.facing ?? 0) * 14,
      y: e.y - Math.sin(e.facing ?? 0) * 14,
      z: 10,
      vx: (Math.random() - 0.5) * 15,
      vy: (Math.random() - 0.5) * 15,
      vz: 38, size: 3.5, maxLife: 0.35, color: '#FFB83F', kind: 'flame',
    });
  }

  if ((e.aiTimer ?? 0) <= 0) {
    e.aiTimer = 1.4 + Math.random() * 2.4;
    if (Math.random() < 0.65) {
      e.facing = Math.random() * Math.PI * 2;
      e.aiState = 'wander';
    } else {
      e.aiState = 'idle';
    }
  }

  if (e.aiState === 'wander' || e.aiState === 'hop') {
    const f = e.facing ?? 0;
    const speed = e.kind === 'shell_turtle' ? 36 : e.kind === 'pond_frog' ? 68 : 60;
    e.vx += (Math.cos(f) * speed - e.vx) * Math.min(1, dt * 3);
    e.vy += (Math.sin(f) * speed - e.vy) * Math.min(1, dt * 3);
    if ((e.kind === 'pond_frog' || e.kind === 'sprout_bug') && e.z === 0 && Math.random() < 0.03) {
      e.vz = 115;
    }
  }
}

function startCatchSequence(sphere: PhysicsEntity, target: PhysicsEntity, fx: SimEffects) {
  sphere.sphereState = 'catching';
  sphere.catchTarget = {
    kind: target.kind,
    name: target.speciesName || 'Critter',
    color: target.speciesColor || '#66AA66',
    accent: target.speciesAccent || '#F5EFE2',
  };
  sphere.catchTimer = 0.72;
  sphere.catchWobbles = 0;
  sphere.catchMaxWobbles = 2 + (Math.random() < 0.65 ? 1 : 0);
  sphere.vx *= 0.15;
  sphere.vy *= 0.15;
  sphere.vz = 145;
  sphere.z = Math.max(sphere.z, 10);
  target.remove = true;

  soundFX.playImpact('sphere', 260);
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2;
    spawnParticle(fx.particles, {
      x: target.x, y: target.y, z: 12,
      vx: Math.cos(a) * (60 + Math.random() * 90),
      vy: Math.sin(a) * (60 + Math.random() * 90),
      vz: 80 + Math.random() * 90,
      size: 4, maxLife: 0.45, color: i % 2 === 0 ? '#FFE670' : '#FFFFFF', kind: 'star',
    });
  }
}

function updateCaptureSphere(s: PhysicsEntity, dt: number, world: WorldData, fx: SimEffects) {
  if (s.sphereState !== 'catching') return;
  s.catchTimer = (s.catchTimer ?? 0) - dt;
  if ((s.catchTimer ?? 0) <= 0) {
    s.catchWobbles = (s.catchWobbles ?? 0) + 1;
    if ((s.catchWobbles ?? 0) <= (s.catchMaxWobbles ?? 3)) {
      soundFX.playWobble();
      s.omega = (s.catchWobbles % 2 === 0 ? 1 : -1) * 9.5;
      s.vz = 75;
      s.catchTimer = 0.62;
    } else {
      // Catch succeeds! (Generous & joyful in a sandbox!)
      const success = Math.random() < 0.88;
      if (success && s.catchTarget) {
        s.sphereState = 'caught';
        soundFX.playCatchSuccess();
        fx.onCreatureCaught(s.catchTarget);
        fx.unlockDiscovery('catch_creature');
        addFloatingSign(fx.signs, s.x, s.y, 26, `Caught ${s.catchTarget.name}!`, '#FFE46B');
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2;
          spawnParticle(fx.particles, {
            x: s.x, y: s.y, z: 14,
            vx: Math.cos(a) * (50 + Math.random() * 110),
            vy: Math.sin(a) * (50 + Math.random() * 110),
            vz: 110 + Math.random() * 100,
            size: 5, maxLife: 0.65, color: i % 2 === 0 ? '#FFE46B' : '#FFF8DC', kind: 'star',
          });
        }
      } else if (s.catchTarget) {
        // Pops back out startled!
        const freed = createEntity(s.catchTarget.kind, s.x, s.y, 12, {
          vx: (Math.random() - 0.5) * 140,
          vy: (Math.random() - 0.5) * 140,
          vz: 185,
          aiState: 'flee',
          aiTimer: 2,
          mood: 'startled',
          moodTimer: 1.1,
        });
        world.entities.push(freed);
        addFloatingSign(fx.signs, s.x, s.y, 24, 'Broke free!', '#FF8F6B');
        s.remove = true;
      }
    }
  }
}
