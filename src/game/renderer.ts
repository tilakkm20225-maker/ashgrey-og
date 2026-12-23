import {
  Campfire,
  FloatingSign,
  LightningBolt,
  NpcEntity,
  Particle,
  PhysicsEntity,
  PlayerState,
  Puddle,
  Ripple,
  SootDecal,
  StaticRect,
  TimeOfDay,
  TireMark,
  ToolId,
  WeatherMode,
  WorldTree,
} from './types';
import { WORLD_H, WORLD_W, WorldData } from './worldGen';

export interface RenderContextState {
  world: WorldData;
  player: PlayerState;
  particles: Particle[];
  ripples: Ripple[];
  soot: SootDecal[];
  tireMarks: TireMark[];
  signs: FloatingSign[];
  bolts: LightningBolt[];
  puddles: Puddle[];
  camX: number;
  camY: number;
  zoom: number;
  shakeX: number;
  shakeY: number;
  time: number;
  weather: WeatherMode;
  timeOfDay: TimeOfDay;
  activeTool: ToolId;
  mouseWorldX: number;
  mouseWorldY: number;
  ropeAnchor: { id: number | null; x: number; y: number } | null;
  hoverEntityId: number | null;
  stormFlash: number;
  isTitleScreen: boolean;
  nearNpcId: string | null;
  badges: ('boulder' | 'cascade' | 'thunder')[];
  defeatedTrainers: string[];
}

let grassPatternCanvas: HTMLCanvasElement | null = null;
function getGrassTilePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!grassPatternCanvas) {
    grassPatternCanvas = document.createElement('canvas');
    grassPatternCanvas.width = 128;
    grassPatternCanvas.height = 128;
    const g = grassPatternCanvas.getContext('2d');
    if (g) {
      g.fillStyle = '#6EA558';
      g.fillRect(0, 0, 128, 128);
      // Subtle warm sunlit meadow tufts & variation
      const tufts = [
        [14, 18], [52, 12], [96, 26], [30, 56], [76, 48],
        [112, 68], [22, 96], [64, 88], [102, 110], [42, 118],
      ];
      tufts.forEach(([tx, ty], i) => {
        g.fillStyle = i % 2 === 0 ? '#659B50' : '#79AF61';
        g.beginPath();
        g.ellipse(tx, ty, 14, 9, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#588B44';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(tx - 3, ty + 2);
        g.lineTo(tx - 5, ty - 4);
        g.moveTo(tx + 2, ty + 3);
        g.lineTo(tx + 4, ty - 3);
        g.stroke();
      });
      // Tiny wildflowers
      g.fillStyle = '#F8F3DA';
      g.fillRect(88, 72, 2.5, 2.5);
      g.fillRect(18, 66, 2.5, 2.5);
      g.fillStyle = '#F5D46B';
      g.fillRect(89, 73, 1.2, 1.2);
      g.fillStyle = '#E8A59B';
      g.fillRect(58, 28, 2.5, 2.5);
    }
  }
  return ctx.createPattern(grassPatternCanvas, 'repeat');
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  rc: RenderContextState
) {
  const { world, player, time, weather, timeOfDay } = rc;

  ctx.save();
  // Soft forest margin fill beyond world edges
  ctx.fillStyle = '#2F5935';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.translate(viewW / 2 + rc.shakeX, viewH / 2 + rc.shakeY);
  ctx.scale(rc.zoom, rc.zoom);
  ctx.translate(-rc.camX, -rc.camY);

  // 1. Base meadow grass
  const pat = getGrassTilePattern(ctx);
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  } else {
    ctx.fillStyle = '#6EA558';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  // Subtle world boundary hedge border
  ctx.strokeStyle = '#3C6D3D';
  ctx.lineWidth = 28;
  ctx.strokeRect(0, 0, WORLD_W, WORLD_H);

  // 2. Paths, cobblestone plazas, sand aprons & lab deck
  for (const p of world.paths) {
    ctx.save();
    if (p.kind === 'cobble') {
      ctx.fillStyle = '#D5CEBC';
      roundRect(ctx, p.x, p.y, p.w, p.h, 14);
      ctx.fill();
      ctx.strokeStyle = '#B8AF9B';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Stone grid joints
      ctx.strokeStyle = 'rgba(130,120,102,0.32)';
      ctx.lineWidth = 1.2;
      for (let sy = p.y + 18; sy < p.y + p.h - 4; sy += 22) {
        ctx.beginPath();
        ctx.moveTo(p.x + 6, sy);
        ctx.lineTo(p.x + p.w - 6, sy);
        ctx.stroke();
      }
      for (let sx = p.x + 22; sx < p.x + p.w - 4; sx += 28) {
        ctx.beginPath();
        ctx.moveTo(sx, p.y + 4);
        ctx.lineTo(sx, p.y + p.h - 4);
        ctx.stroke();
      }
    } else if (p.kind === 'dirt') {
      ctx.fillStyle = '#C9A87B';
      roundRect(ctx, p.x, p.y, p.w, p.h, 18);
      ctx.fill();
      ctx.strokeStyle = '#A8895E';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(232,208,169,0.35)';
      roundRect(ctx, p.x + 8, p.y + 8, p.w - 16, p.h - 16, 12);
      ctx.fill();
    } else if (p.kind === 'sand') {
      ctx.fillStyle = '#DFC896';
      roundRect(ctx, p.x, p.y, p.w, p.h, 58);
      ctx.fill();
      ctx.strokeStyle = '#C6AE7A';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (p.kind === 'deck') {
      ctx.fillStyle = '#B88B5D';
      roundRect(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#7E5A38';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(92,62,34,0.32)';
      ctx.lineWidth = 1.4;
      for (let px = p.x + 18; px < p.x + p.w; px += 20) {
        ctx.beginPath();
        ctx.moveTo(px, p.y + 2);
        ctx.lineTo(px, p.y + p.h - 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 3. Water zones (pond & creeks with animated caustics + shore foam)
  for (const wz of world.waterZones) {
    ctx.save();
    const r = wz.kind === 'pond' ? 38 : 18;
    // Deep bank rim
    ctx.fillStyle = '#2B7994';
    roundRect(ctx, wz.x - 4, wz.y - 4, wz.w + 8, wz.h + 8, r + 4);
    ctx.fill();
    // Main crystal water
    const waterGrad = ctx.createLinearGradient(wz.x, wz.y, wz.x, wz.y + wz.h);
    waterGrad.addColorStop(0, wz.electrified > 0 ? '#57C9E8' : '#3DA4C4');
    waterGrad.addColorStop(1, wz.electrified > 0 ? '#3FAED6' : '#2E87AB');
    ctx.fillStyle = waterGrad;
    roundRect(ctx, wz.x, wz.y, wz.w, wz.h, r);
    ctx.fill();

    // Clip animated wave shimmers
    ctx.save();
    roundRect(ctx, wz.x, wz.y, wz.w, wz.h, r);
    ctx.clip();

    // Shoreline foam pulse
    ctx.strokeStyle = 'rgba(224,248,255,0.42)';
    ctx.lineWidth = 6 + Math.sin(time * 2.2) * 2;
    roundRect(ctx, wz.x + 6, wz.y + 6, wz.w - 12, wz.h - 12, Math.max(8, r - 6));
    ctx.stroke();

    // Drifting sunlit wave highlights
    ctx.strokeStyle = wz.electrified > 0 ? 'rgba(255,238,115,0.7)' : 'rgba(218,247,255,0.34)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    const spacing = 46;
    for (let wy = wz.y + 22; wy < wz.y + wz.h - 14; wy += spacing) {
      const shift = ((time * (wz.flowX * 0.65 + 14)) % 80);
      for (let wx = wz.x - 60 + shift; wx < wz.x + wz.w + 40; wx += 80) {
        const yOff = Math.sin(time * 2.4 + wx * 0.04) * 3;
        ctx.beginPath();
        ctx.moveTo(wx, wy + yOff);
        ctx.lineTo(wx + 24, wy + yOff);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.restore();
  }

  // 4. Rain/Hose puddles
  for (const pd of rc.puddles) {
    ctx.save();
    ctx.fillStyle = pd.electrified > 0 ? 'rgba(130,235,255,0.75)' : 'rgba(84,166,204,0.52)';
    ctx.beginPath();
    ctx.ellipse(pd.x, pd.y, pd.radius, pd.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pd.electrified > 0 ? 'rgba(255,232,102,0.85)' : 'rgba(210,242,255,0.48)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // 5. Water ripples
  for (const rp of rc.ripples) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, rp.alpha);
    ctx.strokeStyle = rp.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Tire marks & soot decals
  ctx.lineCap = 'round';
  for (const tm of rc.tireMarks) {
    ctx.strokeStyle = `rgba(92,74,52,${tm.alpha.toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tm.x1, tm.y1);
    ctx.lineTo(tm.x2, tm.y2);
    ctx.stroke();
  }
  for (const st of rc.soot) {
    const grad = ctx.createRadialGradient(st.x, st.y, 4, st.x, st.y, st.radius);
    grad.addColorStop(0, `rgba(38,34,30,${st.alpha})`);
    grad.addColorStop(1, 'rgba(38,34,30,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Bridges & fishing pier
  for (const b of world.bridges) {
    ctx.save();
    // Shadow over water
    ctx.fillStyle = 'rgba(18,48,62,0.28)';
    roundRect(ctx, b.x + 5, b.y + 7, b.w, b.h, 4);
    ctx.fill();
    // Planks
    ctx.fillStyle = '#B88454';
    roundRect(ctx, b.x, b.y, b.w, b.h, 4);
    ctx.fill();
    ctx.strokeStyle = '#6E4C2B';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(92,60,32,0.45)';
    ctx.lineWidth = 1.6;
    if (b.horizontal) {
      for (let x = b.x + 14; x < b.x + b.w - 4; x += 14) {
        ctx.beginPath(); ctx.moveTo(x, b.y + 2); ctx.lineTo(x, b.y + b.h - 2); ctx.stroke();
      }
      // Side rails
      ctx.fillStyle = '#8F6238';
      ctx.fillRect(b.x, b.y - 3, b.w, 6);
      ctx.fillRect(b.x, b.y + b.h - 3, b.w, 6);
    } else {
      for (let y = b.y + 14; y < b.y + b.h - 4; y += 14) {
        ctx.beginPath(); ctx.moveTo(b.x + 2, y); ctx.lineTo(b.x + b.w - 2, y); ctx.stroke();
      }
      ctx.fillStyle = '#8F6238';
      ctx.fillRect(b.x - 3, b.y, 6, b.h);
      ctx.fillRect(b.x + b.w - 3, b.y, 6, b.h);
    }
    ctx.restore();
  }

  // 8. Swaying tall grass patches
  for (const patch of world.grassPatches) {
    ctx.save();
    ctx.fillStyle = 'rgba(66,118,52,0.34)';
    roundRect(ctx, patch.x, patch.y, patch.w, patch.h, 12);
    ctx.fill();
    for (const blade of patch.blades) {
      const bx = patch.x + blade.rx;
      const by = patch.y + blade.ry;
      const burnt = blade.burn;
      ctx.strokeStyle = burnt > 0.5 ? '#594D43' : burnt > 0 ? '#A66C32' : blade.shade > 0 ? '#4B9642' : '#3C8138';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      const h = blade.h * (1 - burnt * 0.45);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + blade.bendX * 0.5, by - h * 0.5, bx + blade.bendX, by - h + blade.bendY * 0.3);
      ctx.stroke();
      // Twin side blade
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx + 3, by + 1);
      ctx.quadraticCurveTo(bx + 3 + blade.bendX * 0.4, by - h * 0.4, bx + 5 + blade.bendX * 0.9, by - h * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 9. Campfires
  for (const cf of world.campfires) {
    drawCampfire(ctx, cf, time);
  }

  // 10. Rope / spring tethers
  for (const r of world.ropes) {
    let ax = r.ax;
    let ay = r.ay;
    if (r.aId === -1) {
      ax = player.x;
      ay = player.y - 6;
    } else if (r.aId !== null) {
      const a = world.entities.find(e => e.id === r.aId);
      if (!a) continue;
      ax = a.x; ay = a.y - a.z - 6;
    }
    const b = world.entities.find(e => e.id === r.bId);
    if (!b) continue;
    const bx = b.x;
    const by = b.y - b.z - 6;
    const dist = Math.hypot(bx - ax, by - ay);
    const slack = Math.max(0, (r.restLength - dist) * 0.32);

    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(ax, ay + 6);
    ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 8 + slack, bx, by + 6);
    ctx.stroke();

    ctx.strokeStyle = dist > r.restLength * 1.12 ? '#E8B36D' : r.color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + slack, bx, by);
    ctx.stroke();
    ctx.restore();
  }

  // Pending rope tool preview line
  if (rc.activeTool === 'rope' && rc.ropeAnchor) {
    ctx.save();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(rc.ropeAnchor.x, rc.ropeAnchor.y);
    ctx.lineTo(rc.mouseWorldX, rc.mouseWorldY);
    ctx.stroke();
    ctx.restore();
  }

  // 11. Depth-sorted draw list (statics, trees, entities, player!)
  type DrawItem = { sortY: number; draw: () => void };
  const drawList: DrawItem[] = [];

  for (const st of world.statics) {
    drawList.push({
      sortY: st.y + st.h,
      draw: () => drawStatic(ctx, st, timeOfDay),
    });
  }

  for (const npc of world.npcs) {
    drawList.push({
      sortY: npc.y + 4,
      draw: () =>
        drawNpc(
          ctx,
          npc,
          time,
          rc.nearNpcId === npc.id && !rc.isTitleScreen,
          npc.badgeId ? rc.badges.includes(npc.badgeId) : rc.defeatedTrainers.includes(npc.id)
        ),
    });
  }

  for (const tr of world.trees) {
    drawList.push({
      sortY: tr.y + tr.trunkRadius * 0.6,
      draw: () => drawTree(ctx, tr, time, weather),
    });
  }

  for (const e of world.entities) {
    if (e.remove) continue;
    drawList.push({
      sortY: e.y + (e.kind === 'trampoline' ? -40 : e.radius * 0.2),
      draw: () => drawEntity(ctx, e, time, rc.hoverEntityId === e.id && rc.activeTool === 'hand'),
    });
  }

  drawList.push({
    sortY: player.y + 4,
    draw: () => drawPlayer(ctx, player, time),
  });

  drawList.sort((a, b) => a.sortY - b.sortY);
  for (const item of drawList) item.draw();

  // 12. Aim trajectory preview when throwing Capture Sphere or charging Hand throw
  if (!rc.isTitleScreen && (rc.activeTool === 'ball' || (rc.activeTool === 'hand' && player.chargingThrow && player.heldEntityId !== null))) {
    const dx = rc.mouseWorldX - player.x;
    const dy = rc.mouseWorldY - player.y;
    const dist = Math.min(280, Math.hypot(dx, dy));
    if (dist > 14) {
      const nx = dx / (Math.hypot(dx, dy) || 1);
      const ny = dy / (Math.hypot(dx, dy) || 1);
      const power = rc.activeTool === 'hand' ? 0.55 + player.throwCharge * 0.85 : 1.0;
      const targetDist = Math.min(340, dist * power);
      ctx.save();
      for (let i = 1; i <= 7; i++) {
        const t = i / 8;
        const px = player.x + nx * targetDist * t;
        const py = player.y + ny * targetDist * t - Math.sin(t * Math.PI) * 52 * power;
        ctx.fillStyle = rc.activeTool === 'ball' ? 'rgba(255,255,255,0.75)' : 'rgba(253,224,71,0.8)';
        ctx.beginPath();
        ctx.arc(px, py, 3.2 - t * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(player.x + nx * targetDist, player.y + ny * targetDist, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 13. Lightning bolts
  for (const b of rc.bolts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
    ctx.strokeStyle = b.color;
    ctx.lineWidth = b.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    b.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1, b.width * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  // 14. Particles
  for (const p of rc.particles) {
    if (!p.active) continue;
    const lifeRatio = Math.max(0, p.life / p.maxLife);
    const py = p.y - p.z;
    ctx.save();
    ctx.globalAlpha = p.alpha * (p.kind === 'smoke' || p.kind === 'steam' ? lifeRatio * 0.8 : lifeRatio);
    ctx.translate(p.x, py);
    ctx.rotate(p.angle);
    if (p.kind === 'star') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * p.size * 1.3, Math.sin(a) * p.size * 1.3);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * p.size * 0.4, Math.sin(a + Math.PI / 4) * p.size * 0.4);
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'splinter' || p.kind === 'shard') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size, -p.size * 0.35, p.size * 2, p.size * 0.7);
    } else if (p.kind === 'leaf') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      const sz = (p.kind === 'smoke' || p.kind === 'steam') ? p.size * (1.6 - lifeRatio * 0.6) : p.size * (0.4 + lifeRatio * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 15. Soft drifting cloud shadows
  for (const c of world.clouds) {
    ctx.save();
    ctx.fillStyle = `rgba(18,34,26,${c.alpha})`;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.rx, c.ry, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 16. Floating signs ("Toasted!", "Caught!", "Skip x2!")
  for (const sg of rc.signs) {
    const a = Math.min(1, (sg.life / sg.maxLife) * 1.6);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '700 13px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(20,24,20,0.85)';
    ctx.strokeText(sg.text, sg.x, sg.y - sg.z);
    ctx.fillStyle = sg.color;
    ctx.fillText(sg.text, sg.x, sg.y - sg.z);
    ctx.restore();
  }

  ctx.restore();

  // 17. Screen-space rain streaks
  if (weather === 'rainy' || weather === 'stormy') {
    ctx.save();
    const count = weather === 'stormy' ? 120 : 75;
    ctx.strokeStyle = weather === 'stormy' ? 'rgba(200,228,245,0.48)' : 'rgba(215,240,255,0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const rx = ((i * 197.3 + time * 420) % (viewW + 200)) - 100;
      const ry = ((i * 113.7 + time * 760) % (viewH + 100)) - 50;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - (weather === 'stormy' ? 12 : 6), ry + 22);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 18. Time of day atmospheric color wash
  if (timeOfDay === 'morning') {
    ctx.fillStyle = 'rgba(255,232,195,0.08)';
    ctx.fillRect(0, 0, viewW, viewH);
  } else if (timeOfDay === 'sunset') {
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    g.addColorStop(0, 'rgba(232,110,64,0.22)');
    g.addColorStop(1, 'rgba(130,68,94,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
  } else if (timeOfDay === 'night') {
    ctx.fillStyle = 'rgba(16,28,52,0.48)';
    ctx.fillRect(0, 0, viewW, viewH);
    // Warm radial campfire glow overlay in screen space
    for (const cf of world.campfires) {
      if (cf.intensity <= 0.05) continue;
      const sx = (cf.x - rc.camX) * rc.zoom + viewW / 2 + rc.shakeX;
      const sy = (cf.y - rc.camY) * rc.zoom + viewH / 2 + rc.shakeY;
      const rad = (170 + Math.sin(time * 9 + cf.emberPhase) * 14) * rc.zoom;
      const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, rad);
      glow.addColorStop(0, `rgba(255,180,82,${0.32 * cf.intensity})`);
      glow.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gentle fireflies in night mode
    ctx.fillStyle = 'rgba(255,244,150,0.85)';
    for (let i = 0; i < 18; i++) {
      const fx = ((i * 230 + Math.sin(time * 0.7 + i) * 65) % viewW + viewW) % viewW;
      const fy = ((i * 150 + Math.cos(time * 0.55 + i * 1.4) * 55) % viewH + viewH) % viewH;
      const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.5 + i * 2.1));
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Storm lightning flash
  if (rc.stormFlash > 0) {
    ctx.fillStyle = `rgba(235,245,255,${rc.stormFlash * 0.55})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

function drawStatic(ctx: CanvasRenderingContext2D, st: StaticRect, timeOfDay: TimeOfDay) {
  ctx.save();
  if (st.kind === 'building' || st.kind === 'lab') {
    const h = st.height ?? 48;
    // Ground contact shadow
    ctx.fillStyle = 'rgba(20,34,20,0.28)';
    roundRect(ctx, st.x + 8, st.y + 10, st.w, st.h, 8);
    ctx.fill();
    // Front wall
    ctx.fillStyle = st.wallColor ?? '#F0E9D8';
    ctx.fillRect(st.x, st.y + st.h - 46, st.w, 46);
    ctx.strokeStyle = '#6D6555';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(st.x, st.y + st.h - 46, st.w, 46);

    // Door
    const dw = st.kind === 'lab' ? 46 : 30;
    const dx = st.x + st.w / 2 - dw / 2;
    ctx.fillStyle = st.kind === 'lab' ? '#6D8C85' : '#855736';
    roundRect(ctx, dx, st.y + st.h - 32, dw, 32, 3);
    ctx.fill();
    ctx.strokeStyle = '#4A3828';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Windows (warmly lit at sunset/night!)
    const lit = timeOfDay === 'night' || timeOfDay === 'sunset';
    const winPositions = st.kind === 'lab'
      ? [st.x + 32, st.x + 84, st.x + st.w - 114, st.x + st.w - 62]
      : [st.x + 26, st.x + st.w - 58];
    winPositions.forEach(wx => {
      ctx.fillStyle = lit ? '#FFD875' : '#8BC4DA';
      ctx.fillRect(wx, st.y + st.h - 30, 30, 18);
      ctx.strokeStyle = '#5B5347';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx, st.y + st.h - 30, 30, 18);
      ctx.beginPath();
      ctx.moveTo(wx + 15, st.y + st.h - 30);
      ctx.lineTo(wx + 15, st.y + st.h - 12);
      ctx.stroke();
    });

    // Roof overhang
    const roofH = st.h - 42 + h * 0.25;
    const roofY = st.y - h * 0.25;
    ctx.fillStyle = st.roofColor ?? '#C84B3A';
    roundRect(ctx, st.x - 8, roofY, st.w + 16, roofH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,24,20,0.45)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Shingle highlight stripes
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    for (let ry = roofY + 18; ry < roofY + roofH - 8; ry += 18) {
      ctx.beginPath();
      ctx.moveTo(st.x + 2, ry);
      ctx.lineTo(st.x + st.w - 2, ry);
      ctx.stroke();
    }

    // Small roof crest/label
    if (st.label) {
      ctx.font = '700 11px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText(st.label, st.x + st.w / 2, roofY + roofH / 2 + 4);
    }
  } else if (st.kind === 'gym' || st.kind === 'center' || st.kind === 'mart') {
    const h = st.height ?? 48;
    // Ground contact shadow
    ctx.fillStyle = 'rgba(20,34,20,0.28)';
    roundRect(ctx, st.x + 8, st.y + 10, st.w, st.h, 10);
    ctx.fill();
    // Front facade
    ctx.fillStyle = st.wallColor ?? '#F6F4EF';
    ctx.fillRect(st.x, st.y + st.h - 42, st.w, 42);
    ctx.strokeStyle = '#4B554D';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(st.x, st.y + st.h - 42, st.w, 42);

    // Wide sliding doors
    const dw = st.kind === 'gym' ? 48 : 34;
    const dx = st.x + st.w / 2 - dw / 2;
    ctx.fillStyle = st.kind === 'center' ? '#8BD0E0' : st.kind === 'mart' ? '#9EC5E8' : '#3C484D';
    roundRect(ctx, dx, st.y + st.h - 32, dw, 32, 3);
    ctx.fill();
    ctx.strokeStyle = '#2B3538';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dx + dw / 2, st.y + st.h - 32);
    ctx.lineTo(dx + dw / 2, st.y + st.h);
    ctx.stroke();

    // Windows
    const lit = timeOfDay === 'night' || timeOfDay === 'sunset';
    if (st.w >= 110) {
      [st.x + 16, st.x + st.w - 42].forEach((wx) => {
        ctx.fillStyle = lit ? '#FFD875' : '#A0D4E8';
        ctx.fillRect(wx, st.y + st.h - 28, 26, 16);
        ctx.strokeStyle = '#4B554D';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(wx, st.y + st.h - 28, 26, 16);
      });
    }

    // Roof
    const roofH = st.h - 38 + h * 0.28;
    const roofY = st.y - h * 0.28;
    ctx.fillStyle = st.roofColor ?? '#3B85BA';
    roundRect(ctx, st.x - 8, roofY, st.w + 16, roofH, st.kind === 'center' ? 22 : 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(25,28,25,0.48)';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Center emblem / Mart stripe / Gym crest
    const cx = st.x + st.w / 2;
    const cy = roofY + roofH * 0.44;
    if (st.kind === 'center') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#D93B30';
      ctx.fillRect(cx - 3.5, cy - 9, 7, 18);
      ctx.fillRect(cx - 9, cy - 3.5, 18, 7);
    } else if (st.kind === 'mart') {
      ctx.fillStyle = '#F5F7FA';
      ctx.fillRect(st.x - 6, roofY + roofH - 18, st.w + 12, 8);
      ctx.fillStyle = '#E0483E';
      ctx.fillRect(st.x - 6, roofY + roofH - 12, st.w + 12, 4);
    } else if (st.kind === 'gym') {
      // Gym badge crest on roof
      ctx.fillStyle = st.accentColor ?? '#FFE478';
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(25,28,25,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#1E2420';
      if (st.badgeIcon === 'rock') {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 9);
        ctx.lineTo(cx + 9, cy);
        ctx.lineTo(cx, cy + 9);
        ctx.lineTo(cx - 9, cy);
        ctx.closePath();
        ctx.fill();
      } else if (st.badgeIcon === 'water') {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 10);
        ctx.quadraticCurveTo(cx + 9, cy + 2, cx, cy + 10);
        ctx.quadraticCurveTo(cx - 9, cy + 2, cx, cy - 10);
        ctx.fill();
      } else if (st.badgeIcon === 'electric') {
        ctx.beginPath();
        ctx.moveTo(cx + 2, cy - 10);
        ctx.lineTo(cx - 6, cy + 1);
        ctx.lineTo(cx, cy + 1);
        ctx.lineTo(cx - 2, cy + 10);
        ctx.lineTo(cx + 7, cy - 2);
        ctx.lineTo(cx + 1, cy - 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    if (st.label) {
      ctx.font = '800 11px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(st.label, cx, roofY + roofH - 8);
    }
  } else if (st.kind === 'fence') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(st.x + 3, st.y + 4, st.w, st.h);
    ctx.fillStyle = '#F2EDE1';
    ctx.strokeStyle = '#9E9683';
    ctx.lineWidth = 1.8;
    roundRect(ctx, st.x, st.y, st.w, st.h, 3);
    ctx.fill();
    ctx.stroke();
    // Picket posts
    if (st.w > st.h) {
      for (let px = st.x + 6; px < st.x + st.w; px += 22) {
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(px - 3, st.y - 4, 6, st.h + 4);
        ctx.strokeRect(px - 3, st.y - 4, 6, st.h + 4);
      }
    } else {
      for (let py = st.y + 6; py < st.y + st.h; py += 22) {
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(st.x - 2, py - 3, st.w + 4, 6);
        ctx.strokeRect(st.x - 2, py - 3, st.w + 4, 6);
      }
    }
  } else if (st.kind === 'mailbox') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(st.x + 10, st.y + 22, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8F6A46';
    ctx.fillRect(st.x + 7, st.y + 8, 6, 15);
    ctx.fillStyle = '#3B6E9C';
    roundRect(ctx, st.x, st.y - 6, 20, 15, 5);
    ctx.fill();
    ctx.strokeStyle = '#244666';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (st.kind === 'sign') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(st.x + 12, st.y + 22, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7E5A38';
    ctx.fillRect(st.x + 9, st.y + 4, 6, 19);
    ctx.fillStyle = '#D4B07A';
    roundRect(ctx, st.x - 4, st.y - 10, 32, 18, 3);
    ctx.fill();
    ctx.strokeStyle = '#6E4C2B';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (st.kind === 'post') {
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath(); ctx.ellipse(st.x + 9, st.y + 16, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9C6D3F';
    roundRect(ctx, st.x + 2, st.y - 10, 14, 26, 4);
    ctx.fill();
    ctx.strokeStyle = '#5C3C20';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Brass ring
    ctx.strokeStyle = '#E6C15C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(st.x + 9, st.y - 3, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCampfire(ctx: CanvasRenderingContext2D, cf: Campfire, time: number) {
  ctx.save();
  // Stone ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#8E887E' : '#736E66';
    ctx.beginPath();
    ctx.ellipse(cf.x + Math.cos(a) * 19, cf.y + Math.sin(a) * 15, 7, 5.5, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crossed logs
  ctx.strokeStyle = '#634022';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cf.x - 13, cf.y - 5); ctx.lineTo(cf.x + 13, cf.y + 6);
  ctx.moveTo(cf.x + 12, cf.y - 6); ctx.lineTo(cf.x - 12, cf.y + 6);
  ctx.stroke();

  if (cf.intensity > 0.05) {
    const flicker = Math.sin(time * 12 + cf.emberPhase) * 3;
    // Soft ground warmth
    const grad = ctx.createRadialGradient(cf.x, cf.y, 4, cf.x, cf.y, 68 * cf.intensity);
    grad.addColorStop(0, 'rgba(255,168,54,0.38)');
    grad.addColorStop(1, 'rgba(255,120,24,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cf.x, cf.y, 68 * cf.intensity, 0, Math.PI * 2);
    ctx.fill();

    // Flame tongues
    const s = 0.6 + cf.intensity * 0.6;
    ctx.fillStyle = '#F26B24';
    ctx.beginPath();
    ctx.moveTo(cf.x - 11 * s, cf.y + 2);
    ctx.quadraticCurveTo(cf.x - 6 * s, cf.y - (22 + flicker) * s, cf.x + flicker * 0.4, cf.y - (28 + flicker) * s);
    ctx.quadraticCurveTo(cf.x + 10 * s, cf.y - (18 - flicker) * s, cf.x + 11 * s, cf.y + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.moveTo(cf.x - 6 * s, cf.y + 2);
    ctx.quadraticCurveTo(cf.x, cf.y - (16 + flicker * 0.6) * s, cf.x + 6 * s, cf.y + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawTree(ctx: CanvasRenderingContext2D, tr: WorldTree, time: number, weather: WeatherMode) {
  ctx.save();
  const windAmp = weather === 'windy' || weather === 'stormy' ? 5.5 : 1.8;
  const sway = Math.sin(time * (weather === 'windy' ? 3.5 : 1.4) + tr.swayOffset) * windAmp;
  const shakeX = Math.sin(time * 38) * tr.shake * 7;

  // Canopy shadow
  ctx.fillStyle = 'rgba(24,42,24,0.22)';
  ctx.beginPath();
  ctx.ellipse(tr.x + 12, tr.y + 10, tr.canopyRadius * 0.92, tr.canopyRadius * 0.66, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#7C5332';
  roundRect(ctx, tr.x - tr.trunkRadius * 0.72, tr.y - 18, tr.trunkRadius * 1.44, 28, 5);
  ctx.fill();
  ctx.strokeStyle = '#4F331D';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Layered lush canopy
  const cx = tr.x + sway + shakeX;
  const cy = tr.y - 36;
  ctx.fillStyle = tr.tint;
  ctx.beginPath();
  ctx.arc(cx, cy, tr.canopyRadius * 0.78, 0, Math.PI * 2);
  ctx.arc(cx - tr.canopyRadius * 0.42, cy + 8, tr.canopyRadius * 0.56, 0, Math.PI * 2);
  ctx.arc(cx + tr.canopyRadius * 0.42, cy + 8, tr.canopyRadius * 0.56, 0, Math.PI * 2);
  ctx.fill();

  // Sunlit top highlight cluster
  ctx.fillStyle = 'rgba(154,218,118,0.42)';
  ctx.beginPath();
  ctx.arc(cx - 6, cy - 10, tr.canopyRadius * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Hanging Oran/Sitrus berries!
  if (tr.hasBerries && tr.berryCount > 0) {
    const col = tr.berryKind === 'oran_berry' ? '#3B82D6' : '#F2B830';
    const spots = [[-16, -6], [14, -10], [2, 10], [-6, -20]];
    for (let i = 0; i < Math.min(tr.berryCount, spots.length); i++) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx + spots[i][0], cy + spots[i][1], 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(cx + spots[i][0] - 1.5, cy + spots[i][1] - 1.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: PlayerState, time: number) {
  ctx.save();
  // Ground shadow
  const shadowScale = Math.max(0.45, 1 - p.z * 0.008);
  ctx.fillStyle = 'rgba(18,28,18,0.32)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 4, (p.onBike ? 20 : 14) * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(p.x, p.y - p.z);
  ctx.scale(p.squashX, p.squashY);

  const flip = p.facingX < -0.15 ? -1 : 1;
  const bob = Math.abs(Math.sin(p.walkPhase)) * (p.onBike ? 1.5 : 3);

  // Bike frame when riding!
  if (p.onBike) {
    ctx.save();
    ctx.rotate(Math.atan2(p.facingY, p.facingX) * 0.25);
    // Wheels
    ctx.fillStyle = '#2B2F33';
    ctx.beginPath();
    ctx.ellipse(-11 * flip, 2, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(12 * flip, 2, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Red frame
    ctx.strokeStyle = '#DC3B32';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-11 * flip, 0);
    ctx.lineTo(0, -6);
    ctx.lineTo(10 * flip, -2);
    ctx.lineTo(12 * flip, -12);
    ctx.stroke();
    // Handlebar
    ctx.strokeStyle = '#D1D5DB';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(8 * flip, -13);
    ctx.lineTo(16 * flip, -13);
    ctx.stroke();
    ctx.restore();
  }

  // Legs
  const stride = Math.sin(p.walkPhase) * 4;
  ctx.fillStyle = '#335B8C';
  if (!p.onBike) {
    ctx.fillRect(-6, -6 + stride * 0.5, 5, 9);
    ctx.fillRect(1, -6 - stride * 0.5, 5, 9);
  }
  // Shoes
  ctx.fillStyle = '#2C2F36';
  ctx.fillRect(-7, 2 + (p.onBike ? 0 : stride * 0.4), 6, 4);
  ctx.fillRect(1, 2 - (p.onBike ? 0 : stride * 0.4), 6, 4);

  // Jacket (iconic crisp cobalt blue vest with white collar!)
  ctx.fillStyle = '#2F65A6';
  roundRect(ctx, -10, -21 - bob, 20, 17, 5);
  ctx.fill();
  ctx.fillStyle = '#F7F5F0';
  ctx.fillRect(-5, -21 - bob, 10, 4);

  // Backpack
  ctx.fillStyle = '#3F8256';
  roundRect(ctx, -11 * flip - 3, -19 - bob, 7, 13, 3);
  ctx.fill();

  // Head
  ctx.fillStyle = '#F2C6A0';
  ctx.beginPath();
  ctx.arc(0, -27 - bob, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#202426';
  ctx.fillRect(2 * flip - 1, -28 - bob, 2.2, 3);
  ctx.fillRect(-4 * flip - 1, -28 - bob, 2.2, 3);

  // Iconic Red Cap with white front panel & brim!
  ctx.fillStyle = '#D93B30';
  ctx.beginPath();
  ctx.arc(0, -30 - bob, 10, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, -31 - bob, 6, Math.PI * 1.15, Math.PI * 1.85);
  ctx.fill();
  // Brim
  ctx.fillStyle = '#C53027';
  ctx.beginPath();
  ctx.ellipse(4 * flip, -29 - bob, 9, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Water waist ripple if standing in creek/pond
  if (p.inWater) {
    ctx.strokeStyle = 'rgba(225,248,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 1, 14 + Math.sin(time * 6) * 2, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEntity(ctx: CanvasRenderingContext2D, e: PhysicsEntity, time: number, highlighted: boolean) {
  ctx.save();
  // Shadow shrinks & fades with altitude z
  const shScale = Math.max(0.32, 1 - e.z * 0.006);
  ctx.fillStyle = `rgba(18,30,18,${0.28 * shScale})`;
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + 4, e.radius * 0.96 * shScale, e.radius * 0.48 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Water ring when floating
  if (e.inWater) {
    ctx.strokeStyle = 'rgba(225,248,255,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 2, e.radius + 3 + Math.sin(time * 5 + e.id) * 1.5, e.radius * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(e.x, e.y - e.z);
  ctx.scale(e.squashX, e.squashY);

  if (highlighted) {
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -e.height * 0.25, e.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  const r = e.radius;
  const shouldRotate = e.kind !== 'crate' && e.kind !== 'ceramic_pot' && e.kind !== 'metal_bucket' && e.kind !== 'trampoline' && e.material !== 'creature' && e.kind !== 'plushie';
  if (shouldRotate) {
    ctx.rotate(e.angle);
  }

  switch (e.kind) {
    case 'crate': {
      ctx.fillStyle = e.charred > 0.4 ? '#5D4837' : '#C48A4E';
      roundRect(ctx, -r, -r, r * 2, r * 2, 4);
      ctx.fill();
      ctx.strokeStyle = '#6B4625';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r + 4, -r + 4); ctx.lineTo(r - 4, r - 4);
      ctx.moveTo(r - 4, -r + 4); ctx.lineTo(-r + 4, r - 4);
      ctx.stroke();
      break;
    }
    case 'barrel': {
      ctx.fillStyle = e.charred > 0.4 ? '#4F3C2E' : '#A86E3C';
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4B321C';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = '#3E464F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.96, r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'boulder': {
      ctx.fillStyle = '#8B8E8A';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#A8ABA6';
      ctx.beginPath();
      ctx.arc(-r * 0.25, -r * 0.25, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#525652';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'rubber_ball': {
      ctx.fillStyle = '#E0483E';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#922922'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'soccer_ball': {
      ctx.fillStyle = '#F7F7F5';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#25292E';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'ceramic_pot': {
      ctx.fillStyle = '#C96D4B';
      ctx.beginPath();
      ctx.ellipse(0, -2, r * 0.92, r * 0.86, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7D3E28'; ctx.lineWidth = 2; ctx.stroke();
      // Rim
      ctx.fillStyle = '#4B3427';
      ctx.beginPath();
      ctx.ellipse(0, -8, r * 0.56, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'glass_bottle': {
      ctx.fillStyle = 'rgba(170,232,245,0.85)';
      roundRect(ctx, -r * 0.65, -r * 0.9, r * 1.3, r * 1.8, 4);
      ctx.fill();
      ctx.strokeStyle = '#5CA8BA'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#C98F5B';
      ctx.fillRect(-3.5, -r * 1.15, 7, 5);
      break;
    }
    case 'oran_berry': {
      ctx.fillStyle = e.isCooked ? '#C88D3B' : '#3E84D6';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5AA34A';
      ctx.beginPath(); ctx.ellipse(0, -r + 1, 4, 2.5, -0.3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'sitrus_berry': {
      ctx.fillStyle = e.isCooked ? '#D97B29' : '#F2C13A';
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.95, r * 1.05, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5AA34A';
      ctx.beginPath(); ctx.ellipse(0, -r + 1, 4.5, 2.5, 0.3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'paper_plane': {
      ctx.fillStyle = '#FAFAF6';
      ctx.beginPath();
      ctx.moveTo(r * 1.35, 0);
      ctx.lineTo(-r, -r * 0.85);
      ctx.lineTo(-r * 0.55, 0);
      ctx.lineTo(-r, r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8B949E'; ctx.lineWidth = 1.4; ctx.stroke();
      break;
    }
    case 'metal_bucket': {
      ctx.fillStyle = '#9BA5B0';
      roundRect(ctx, -r * 0.85, -r * 0.85, r * 1.7, r * 1.65, 4);
      ctx.fill();
      ctx.strokeStyle = '#4B5563'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = e.isWet > 0.2 ? '#4AA8D1' : '#586370';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.72, r * 0.78, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'log': {
      ctx.fillStyle = e.charred > 0.4 ? '#4B3A2D' : '#8C5C36';
      roundRect(ctx, -r * 1.3, -r * 0.6, r * 2.6, r * 1.2, 6);
      ctx.fill();
      ctx.strokeStyle = '#4E311B'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#D9B68B';
      ctx.beginPath(); ctx.ellipse(r * 1.15, 0, 4, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'tire': {
      ctx.strokeStyle = '#2B2F33';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#474D54';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'plushie': {
      ctx.fillStyle = '#E8A4A8';
      ctx.beginPath(); ctx.arc(0, -2, r * 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-6, -11, 5, 0, Math.PI * 2); ctx.arc(6, -11, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#242424';
      ctx.fillRect(-4, -4, 2, 2.5); ctx.fillRect(2, -4, 2, 2.5);
      break;
    }
    case 'trampoline': {
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E6A12E';
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.74, r * 0.56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 2; ctx.stroke();
      break;
    }
    case 'firecracker': {
      ctx.fillStyle = '#C9362C';
      roundRect(ctx, -r * 0.68, -r * 0.9, r * 1.36, r * 1.8, 3);
      ctx.fill();
      ctx.fillStyle = '#F8D46B';
      ctx.fillRect(-r * 0.68, -2, r * 1.36, 4);
      ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -r * 0.9); ctx.lineTo(4, -r * 1.3); ctx.stroke();
      break;
    }
    case 'capture_sphere': {
      // Top red half
      ctx.fillStyle = e.sphereState === 'caught' ? '#E69F2C' : '#DC382D';
      ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 0); ctx.closePath(); ctx.fill();
      // Bottom white half
      ctx.fillStyle = '#F8F8F5';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI); ctx.closePath(); ctx.fill();
      // Band & button
      ctx.strokeStyle = '#202426'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(0, 0, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#202426'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    default: {
      // Creatures (companion, bird, sprout_bug, shell_turtle, ember_lizard, pond_frog)
      drawCreature(ctx, e, time);
      break;
    }
  }

  // Hit flash / wet sheen / electric spark overlays
  if (e.hitFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, e.hitFlash * 4)})`;
    ctx.beginPath(); ctx.arc(0, 0, r + 1, 0, Math.PI * 2); ctx.fill();
  }
  if (e.isElectrified > 0) {
    ctx.strokeStyle = Math.random() < 0.5 ? '#FFE866' : '#8CF0FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, Math.random() * Math.PI, Math.random() * Math.PI + 2.2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCreature(ctx: CanvasRenderingContext2D, e: PhysicsEntity, time: number) {
  const r = e.radius;
  const f = Math.cos(e.facing ?? 0) < 0 ? -1 : 1;
  const bob = Math.abs(Math.sin((e.animPhase ?? 0) + time * 1.5)) * 2.2;
  ctx.translate(0, -bob);

  if (e.kind === 'companion') {
    // Lightning tail
    ctx.strokeStyle = '#E5B217';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-8 * f, 2); ctx.lineTo(-16 * f, -3); ctx.lineTo(-12 * f, -8); ctx.lineTo(-20 * f, -14);
    ctx.stroke();
    // Ears
    ctx.fillStyle = '#F5C52C';
    ctx.beginPath(); ctx.ellipse(-6, -15, 4, 10, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -15, 4, 10, 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2B2B2B';
    ctx.beginPath(); ctx.arc(-9, -22, 3, 0, Math.PI * 2); ctx.arc(9, -22, 3, 0, Math.PI * 2); ctx.fill();
    // Body
    ctx.fillStyle = '#F5C52C';
    ctx.beginPath(); ctx.ellipse(0, -2, r * 0.92, r * 0.96, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9C7A12'; ctx.lineWidth = 1.6; ctx.stroke();
    // Cheeks
    ctx.fillStyle = '#D94330';
    ctx.beginPath(); ctx.arc(-6.5, -2, 3.2, 0, Math.PI * 2); ctx.arc(6.5, -2, 3.2, 0, Math.PI * 2); ctx.fill();
    // Eyes
    ctx.fillStyle = '#1E2022';
    ctx.beginPath(); ctx.arc(-4, -7, 2.1, 0, Math.PI * 2); ctx.arc(4, -7, 2.1, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'bird') {
    const wing = Math.sin(time * 18) * 5;
    ctx.fillStyle = '#B57A4B';
    ctx.beginPath(); ctx.ellipse(0, -2, r, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F3DFC1';
    ctx.beginPath(); ctx.ellipse(2 * f, 1, r * 0.6, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8F5D37';
    ctx.beginPath(); ctx.ellipse(-5 * f, -3 + wing * 0.3, 6, 4, -0.4 * f, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F2C13A';
    ctx.beginPath(); ctx.moveTo(9 * f, -4); ctx.lineTo(15 * f, -2); ctx.lineTo(9 * f, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1E2022';
    ctx.beginPath(); ctx.arc(5 * f, -5, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'shell_turtle') {
    ctx.fillStyle = '#C48A47';
    ctx.beginPath(); ctx.ellipse(0, -2, r * 0.95, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#734C22'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#4A9BB8';
    ctx.beginPath(); ctx.arc(r * 0.78 * f, -4, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1E2022';
    ctx.beginPath(); ctx.arc((r * 0.78 + 2.5) * f, -5.5, 1.5, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'ember_lizard') {
    ctx.fillStyle = '#E57A39';
    ctx.beginPath(); ctx.ellipse(0, -3, r * 0.88, r * 0.95, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F8D486';
    ctx.beginPath(); ctx.ellipse(2 * f, 0, r * 0.5, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    // Glowing tail flame
    ctx.fillStyle = '#FFD452';
    ctx.beginPath(); ctx.arc(-13 * f, -3 + Math.sin(time * 12) * 1.5, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1E2022';
    ctx.beginPath(); ctx.arc(4 * f, -6, 1.9, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'pond_frog') {
    ctx.fillStyle = '#3A8FA6';
    ctx.beginPath(); ctx.ellipse(0, -1, r * 0.95, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F4F1E1';
    ctx.beginPath(); ctx.ellipse(2 * f, 2, r * 0.6, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-3.5, -7, 3, 0, Math.PI * 2); ctx.arc(3.5, -7, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1E2022';
    ctx.beginPath(); ctx.arc(-3.5, -7, 1.5, 0, Math.PI * 2); ctx.arc(3.5, -7, 1.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Sprout bug
    ctx.fillStyle = '#56AB56';
    ctx.beginPath(); ctx.ellipse(0, -2, r * 0.85, r * 0.88, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#D96459';
    ctx.beginPath(); ctx.arc(0, -r - 3, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1E2022';
    ctx.beginPath(); ctx.arc(-3.5, -4, 1.7, 0, Math.PI * 2); ctx.arc(3.5, -4, 1.7, 0, Math.PI * 2); ctx.fill();
  }

  // Mood bubble
  if (e.mood && e.mood !== 'none') {
    ctx.font = '800 13px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    const txt = e.mood === 'startled' ? '!' : e.mood === 'happy' ? '♪' : '?';
    const col = e.mood === 'startled' ? '#EF4444' : e.mood === 'happy' ? '#F59E0B' : '#3B82F6';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.strokeText(txt, 0, -r - 14);
    ctx.fillStyle = col;
    ctx.fillText(txt, 0, -r - 14);
  }
}

function drawNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcEntity,
  time: number,
  isNear: boolean,
  defeatedOrBadged: boolean
) {
  ctx.save();
  const bob = Math.sin(time * 2.8 + npc.x) * 1.1;

  // Ground shadow
  ctx.fillStyle = 'rgba(18,28,18,0.3)';
  ctx.beginPath();
  ctx.ellipse(npc.x, npc.y + 4, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isNear) {
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(npc.x, npc.y + 4, 18, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(npc.x, npc.y);

  // Legs
  ctx.fillStyle = '#364152';
  ctx.fillRect(-5, -6, 4.5, 9);
  ctx.fillRect(1, -6, 4.5, 9);

  // Torso
  ctx.fillStyle = npc.shirtColor;
  roundRect(ctx, -10, -21 - bob, 20, 17, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(25,28,25,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Head
  ctx.fillStyle = '#F2C6A0';
  ctx.beginPath();
  ctx.arc(0, -27 - bob, 9.2, 0, Math.PI * 2);
  ctx.fill();

  // Hair / Hat
  ctx.fillStyle = npc.hatColor ?? npc.hairColor;
  ctx.beginPath();
  ctx.arc(0, -30 - bob, 9.5, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#1E2226';
  ctx.fillRect(-3.8, -28 - bob, 2, 2.8);
  ctx.fillRect(2, -28 - bob, 2, 2.8);

  // Overhead name tag
  ctx.font = '700 10.5px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  const labelY = isNear ? -58 : -48;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(20,26,22,0.85)';
  ctx.strokeText(npc.name, 0, labelY);
  ctx.fillStyle = '#FFFDF5';
  ctx.fillText(npc.name, 0, labelY);

  // Exclamation marker for challengers not yet beaten
  if ((npc.role === 'gym_leader' || npc.role === 'rival') && !defeatedOrBadged) {
    const bounce = Math.sin(time * 6) * 2;
    ctx.fillStyle = npc.role === 'gym_leader' ? '#F5C52C' : '#E0483E';
    ctx.beginPath();
    ctx.arc(0, labelY - 15 + bounce, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E2420';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#1E2420';
    ctx.font = '800 11px "DM Sans", sans-serif';
    ctx.fillText('!', 0, labelY - 11 + bounce);
  }

  // Contextual "E · Talk / Battle" hint
  if (isNear) {
    const act = npc.role === 'gym_leader' || npc.role === 'rival' ? 'E · Battle' : npc.role === 'nurse' ? 'E · Heal' : npc.role === 'mart' ? 'E · Shop' : 'E · Talk';
    ctx.font = '700 10px "DM Sans", sans-serif';
    ctx.fillStyle = '#1E2A22';
    roundRect(ctx, -28, -48, 56, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#FFE478';
    ctx.fillText(act, 0, -37.5);
  }

  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}
