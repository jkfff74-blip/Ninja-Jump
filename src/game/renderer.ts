import { drawPlayer, roundRectPath } from './runners';
import {
  ActivePowerUps,
  CoinEntity,
  FloatingText,
  ObstacleEntity,
  Particle,
  PlayerEntity,
  PowerUpEntity,
  PowerUpType,
  RunnerDefinition,
} from './types';

export interface WorldRenderState {
  width: number;
  height: number;
  groundY: number;
  distancePx: number;
  distanceMeters: number;
  speed: number;
  time: number;
  shakeX: number;
  shakeY: number;
  flashAlpha: number;
  flashColor: string;
  player: PlayerEntity;
  runner: RunnerDefinition;
  powerUps: ActivePowerUps;
  obstacles: ObstacleEntity[];
  coins: CoinEntity[];
  pickups: PowerUpEntity[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  isMenuPreview: boolean;
}

interface SkyPalette {
  top: [number, number, number];
  mid: [number, number, number];
  horizon: [number, number, number];
  sunColor: string;
  mountainFar: string;
  cityFar: string;
  cityWindow: string;
  starAlpha: number;
}

const BIOMES: SkyPalette[] = [
  // 0: Golden Dusk Skyway
  {
    top: [14, 21, 56],
    mid: [58, 45, 102],
    horizon: [242, 125, 82],
    sunColor: '#FDE047',
    mountainFar: '#262049',
    cityFar: '#161B38',
    cityWindow: 'rgba(253, 224, 71, 0.55)',
    starAlpha: 0.35,
  },
  // 1: Twilight Metropolis
  {
    top: [9, 13, 38],
    mid: [27, 40, 88],
    horizon: [56, 189, 248],
    sunColor: '#7DD3FC',
    mountainFar: '#142048',
    cityFar: '#0E1736',
    cityWindow: 'rgba(56, 189, 248, 0.6)',
    starAlpha: 0.72,
  },
  // 2: Midnight Starscape
  {
    top: [6, 9, 24],
    mid: [18, 26, 62],
    horizon: [139, 92, 246],
    sunColor: '#E9D5FF',
    mountainFar: '#111636',
    cityFar: '#0A0F28',
    cityWindow: 'rgba(251, 191, 36, 0.65)',
    starAlpha: 0.95,
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

export function renderWorld(ctx: CanvasRenderingContext2D, state: WorldRenderState): void {
  const { width, height, groundY, distancePx, time, shakeX, shakeY } = state;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Smooth biome cycling every 450m
  const biomeCycle = (state.distanceMeters / 450) % BIOMES.length;
  const bIdxA = Math.floor(biomeCycle);
  const bIdxB = (bIdxA + 1) % BIOMES.length;
  const bBlend = smoothstep(Math.max(0, (biomeCycle - bIdxA - 0.65) / 0.35));
  const palA = BIOMES[bIdxA];
  const palB = BIOMES[bIdxB];

  // 1. Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
  skyGrad.addColorStop(0, lerpRgb(palA.top, palB.top, bBlend));
  skyGrad.addColorStop(0.58, lerpRgb(palA.mid, palB.mid, bBlend));
  skyGrad.addColorStop(1, lerpRgb(palA.horizon, palB.horizon, bBlend));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-20, -20, width + 40, groundY + 30);

  // 2. Twinkling Stars
  const starAlpha = lerp(palA.starAlpha, palB.starAlpha, bBlend);
  if (starAlpha > 0.05) {
    drawStars(ctx, width, groundY, distancePx, time, starAlpha);
  }

  // 3. Horizon Sun / Moon Orb
  const orbX = width * 0.74;
  const orbY = groundY * 0.44;
  const orbRadius = Math.min(width, height) * 0.095;
  const sunGlow = ctx.createRadialGradient(orbX, orbY, orbRadius * 0.2, orbX, orbY, orbRadius * 2.3);
  sunGlow.addColorStop(0, palA.sunColor);
  sunGlow.addColorStop(0.45, 'rgba(253, 224, 71, 0.28)');
  sunGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbRadius * 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palA.sunColor;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // 4. Drifting Clouds (0.06x parallax)
  drawClouds(ctx, width, groundY, distancePx * 0.06 + time * 10);

  // 5. Distant Mountain Silhouettes (0.12x parallax)
  drawMountains(ctx, width, groundY, distancePx * 0.12, palA.mountainFar);

  // 6. Far Skyline with Lit Windows (0.28x parallax)
  drawSkyline(ctx, width, groundY, distancePx * 0.28, palA.cityFar, palA.cityWindow);

  // 7. Midground Skyway Light Pylons & Arches (0.55x parallax)
  drawMidgroundPylons(ctx, width, groundY, distancePx * 0.55);

  // 8. Ground Track & Distance Markers (1.0x parallax)
  drawGroundTrack(ctx, width, height, groundY, distancePx, state.speed);

  // 9. Speed Lines when moving fast or boosting
  if (state.speed > 620 || state.powerUps.boost > 0) {
    drawSpeedLines(ctx, width, groundY, time, state.powerUps.boost > 0 ? 1 : (state.speed - 620) / 350);
  }

  // 10. Coins
  for (const coin of state.coins) {
    if (!coin.collected) {
      drawCoin(ctx, coin, time, state.powerUps.double_coins > 0);
    }
  }

  // 11. Power-Up Pickups
  for (const pickup of state.pickups) {
    if (!pickup.collected) {
      drawPowerUpPickup(ctx, pickup, time);
    }
  }

  // 12. Obstacles
  for (const obs of state.obstacles) {
    if (!obs.shattered) {
      drawObstacle(ctx, obs, groundY, time);
    }
  }

  // 13. Player Character
  drawPlayer(ctx, state.player, groundY, state.runner, state.powerUps, time);

  // 14. Particles
  for (const p of state.particles) {
    drawParticle(ctx, p);
  }

  // 15. Floating Score / Pickup Text
  for (const ft of state.floatingTexts) {
    const progress = 1 - ft.life / ft.maxLife;
    const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `800 ${Math.round(16 * ft.scale)}px Outfit, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(8, 12, 29, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // 16. Impact / Power-Up Screen Flash
  if (state.flashAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = state.flashColor;
    ctx.globalAlpha = state.flashAlpha;
    ctx.fillRect(-20, -20, width + 40, height + 40);
    ctx.restore();
  }

  ctx.restore();
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function drawStars(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  distancePx: number,
  time: number,
  alpha: number
): void {
  const count = 42;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 9301 + 49297;
    const baseX = ((seed % 1999) / 1999) * (width + 200);
    const x = ((baseX - distancePx * 0.02) % (width + 100) + width + 100) % (width + 100) - 50;
    const y = (((seed * 7) % 1000) / 1000) * (groundY * 0.56);
    const twinkle = 0.45 + 0.55 * Math.sin(time * (1.8 + (i % 4) * 0.6) + i);
    const r = (i % 3 === 0 ? 1.8 : 1.1);
    ctx.fillStyle = `rgba(248, 250, 252, ${(alpha * twinkle).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawClouds(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  scroll: number
): void {
  const span = width + 360;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
  for (let i = 0; i < 6; i++) {
    const rawX = i * 280 - (scroll % span);
    const x = ((rawX % span) + span) % span - 180;
    const y = groundY * (0.16 + (i % 3) * 0.11);
    const w = 110 + (i % 3) * 35;

    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.arc(x + w * 0.28, y - 10, 28, 0, Math.PI * 2);
    ctx.arc(x + w * 0.6, y - 4, 24, 0, Math.PI * 2);
    ctx.arc(x + w * 0.85, y + 4, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMountains(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  scroll: number,
  color: string
): void {
  const segW = 240;
  const startIdx = Math.floor(scroll / segW) - 1;
  const count = Math.ceil(width / segW) + 3;

  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, groundY);
  for (let i = 0; i <= count; i++) {
    const idx = startIdx + i;
    const x = idx * segW - scroll;
    const h = 75 + ((Math.abs(idx * 37) % 5) * 24);
    ctx.lineTo(x + segW * 0.5, groundY - h);
    ctx.lineTo(x + segW, groundY - h * 0.35);
  }
  ctx.lineTo(width + 60, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSkyline(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  scroll: number,
  buildingColor: string,
  windowColor: string
): void {
  const bWidth = 68;
  const startIdx = Math.floor(scroll / bWidth) - 1;
  const count = Math.ceil(width / bWidth) + 3;

  ctx.save();
  for (let i = 0; i < count; i++) {
    const idx = startIdx + i;
    const x = idx * bWidth - scroll;
    const hash = Math.abs((idx * 131 + 17) % 100);
    if (hash < 12) continue; // occasional open skyline gap

    const h = 58 + (hash % 7) * 22;
    const w = bWidth - 6;
    const topY = groundY - h;

    ctx.fillStyle = buildingColor;
    ctx.fillRect(x, topY, w, h);

    // Spire on tall towers
    if (hash > 76) {
      ctx.fillRect(x + w * 0.45, topY - 18, 4, 18);
    }

    // Lit windows
    ctx.fillStyle = windowColor;
    const cols = 3;
    const rows = Math.floor((h - 14) / 14);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (((idx + r * 3 + c * 7) % 5) !== 0) {
          ctx.fillRect(x + 9 + c * 16, topY + 10 + r * 14, 7, 7);
        }
      }
    }
  }
  ctx.restore();
}

function drawMidgroundPylons(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  scroll: number
): void {
  const spacing = 320;
  const startIdx = Math.floor(scroll / spacing) - 1;
  const count = Math.ceil(width / spacing) + 3;

  ctx.save();
  for (let i = 0; i < count; i++) {
    const idx = startIdx + i;
    const x = idx * spacing - scroll;

    // Sleek street light / transit pylon
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x, groundY - 96, 8, 96);

    // Curved arm
    ctx.fillStyle = '#334155';
    roundRectPath(ctx, x - 6, groundY - 100, 26, 6, 3);
    ctx.fill();

    // Warm/cyan lamp glow
    ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.beginPath();
    ctx.arc(x + 15, groundY - 94, 4, 0, Math.PI * 2);
    ctx.fill();

    const lampGlow = ctx.createRadialGradient(x + 15, groundY - 94, 2, x + 15, groundY - 94, 34);
    lampGlow.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
    lampGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath();
    ctx.arc(x + 15, groundY - 94, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGroundTrack(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  distancePx: number,
  speed: number
): void {
  const groundHeight = height - groundY;

  // Sub-surface base
  const trackGrad = ctx.createLinearGradient(0, groundY, 0, height);
  trackGrad.addColorStop(0, '#1E293B');
  trackGrad.addColorStop(0.25, '#0F172A');
  trackGrad.addColorStop(1, '#060916');
  ctx.fillStyle = trackGrad;
  ctx.fillRect(-20, groundY, width + 40, groundHeight + 20);

  // Top luminous rail edge
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(-20, groundY, width + 40, 3);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.fillRect(-20, groundY + 3, width + 40, 8);

  // Moving chevron dashes on track deck
  const dashStep = 72;
  const offset = distancePx % dashStep;
  ctx.save();
  ctx.fillStyle = speed > 680 ? 'rgba(251, 191, 36, 0.22)' : 'rgba(148, 163, 184, 0.16)';
  for (let x = -offset - dashStep; x < width + dashStep; x += dashStep) {
    ctx.beginPath();
    ctx.moveTo(x, groundY + 24);
    ctx.lineTo(x + 28, groundY + 24);
    ctx.lineTo(x + 18, groundY + 32);
    ctx.lineTo(x - 10, groundY + 32);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Distance milestone markers every 100m (1 meter = 26 px)
  const pxPer100m = 2600;
  const startMilestone = Math.floor(distancePx / pxPer100m);
  for (let m = startMilestone; m <= startMilestone + 2; m++) {
    if (m <= 0) continue;
    const markerX = m * pxPer100m - distancePx + 140;
    if (markerX > -80 && markerX < width + 80) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.fillRect(markerX - 1, groundY + 4, 2, 18);
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94A3B8';
      ctx.textAlign = 'center';
      ctx.fillText(`${m * 100}m`, markerX, groundY + 50);
      ctx.restore();
    }
  }
}

function drawSpeedLines(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  time: number,
  intensity: number
): void {
  const clamped = Math.max(0.1, Math.min(1, intensity));
  ctx.save();
  ctx.strokeStyle = `rgba(224, 242, 254, ${(0.2 * clamped).toFixed(3)})`;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const y = 60 + ((i * 73) % (groundY - 90));
    const speedOffset = (time * 1600 + i * 270) % (width + 240);
    const x = width + 120 - speedOffset;
    const len = 48 + (i % 3) * 32;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoin(
  ctx: CanvasRenderingContext2D,
  coin: CoinEntity,
  time: number,
  isDouble: boolean
): void {
  const spin = Math.abs(Math.cos(time * 5.2 + coin.phase));
  const rx = Math.max(3.5, coin.radius * spin);
  const ry = coin.radius;
  const bob = Math.sin(time * 4 + coin.phase) * 2.5;
  const cy = coin.y + bob;

  ctx.save();

  // Outer aura
  const glow = ctx.createRadialGradient(coin.x, cy, 2, coin.x, cy, coin.radius * 1.9);
  glow.addColorStop(0, isDouble ? 'rgba(253, 224, 71, 0.48)' : 'rgba(250, 204, 21, 0.34)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(coin.x, cy, coin.radius * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Coin rim
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(coin.x + 1.5, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Coin face
  ctx.fillStyle = isDouble ? '#FEF08A' : '#FACC15';
  ctx.beginPath();
  ctx.ellipse(coin.x, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner embossed ring
  if (rx > 6) {
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(coin.x, cy, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Specular glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(coin.x - rx * 0.25, cy - ry * 0.32, rx * 0.22, ry * 0.18, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

const POWERUP_META: Record<
  PowerUpType,
  { color: string; glow: string; label: string }
> = {
  shield: { color: '#38BDF8', glow: 'rgba(56, 189, 248, 0.45)', label: 'S' },
  magnet: { color: '#F43F5E', glow: 'rgba(244, 63, 94, 0.45)', label: 'M' },
  boost: { color: '#FB923C', glow: 'rgba(251, 146, 60, 0.48)', label: 'B' },
  double_coins: { color: '#FACC15', glow: 'rgba(250, 204, 21, 0.45)', label: '2X' },
  invincible: { color: '#A855F7', glow: 'rgba(168, 85, 247, 0.48)', label: '★' },
};

function drawPowerUpPickup(
  ctx: CanvasRenderingContext2D,
  pickup: PowerUpEntity,
  time: number
): void {
  const meta = POWERUP_META[pickup.type];
  const bob = Math.sin(time * 4.5 + pickup.phase) * 5;
  const cy = pickup.baseY + bob;
  const pulse = 1 + Math.sin(time * 7) * 0.08;

  ctx.save();

  // Ambient glow
  const glow = ctx.createRadialGradient(pickup.x, cy, 4, pickup.x, cy, pickup.radius * 2.2);
  glow.addColorStop(0, meta.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(pickup.x, cy, pickup.radius * 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Outer hexagonal/circle orb
  ctx.translate(pickup.x, cy);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, 0, pickup.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = meta.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, pickup.radius - 1.5, 0, Math.PI * 2);
  ctx.fillStyle = meta.glow;
  ctx.fill();
  ctx.stroke();

  // Crisp icon glyph
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${pickup.type === 'double_coins' ? 12 : 14}px Outfit, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(meta.label, 0, 1);

  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: ObstacleEntity,
  groundY: number,
  time: number
): void {
  ctx.save();

  if (obs.kind === 'crate') {
    // Ground hazard barrier with hazard stripes
    ctx.fillStyle = '#1E293B';
    roundRectPath(ctx, obs.x, obs.y, obs.width, obs.height, 6);
    ctx.fill();

    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, obs.x, obs.y, obs.width, obs.height, 6);
    ctx.stroke();

    // Diagonal warning chevrons
    ctx.fillStyle = '#F97316';
    ctx.fillRect(obs.x + 6, obs.y + 8, obs.width - 12, 6);
    ctx.fillRect(obs.x + 6, obs.y + obs.height - 14, obs.width - 12, 6);

    // Glowing top warning beacon
    const blink = 0.65 + 0.35 * Math.sin(time * 9 + obs.phase);
    ctx.fillStyle = `rgba(251, 146, 60, ${blink})`;
    roundRectPath(ctx, obs.x + obs.width * 0.3, obs.y - 4, obs.width * 0.4, 4, 2);
    ctx.fill();
  } else if (obs.kind === 'tall_pillar') {
    // Tall pylon barrier
    const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
    grad.addColorStop(0, '#EF4444');
    grad.addColorStop(0.2, '#334155');
    grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad;
    roundRectPath(ctx, obs.x, obs.y, obs.width, obs.height, 6);
    ctx.fill();

    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 2;
    roundRectPath(ctx, obs.x, obs.y, obs.width, obs.height, 6);
    ctx.stroke();

    // Neon vertical energy core
    ctx.fillStyle = '#FCA5A5';
    roundRectPath(ctx, obs.x + obs.width * 0.5 - 3, obs.y + 10, 6, obs.height - 20, 3);
    ctx.fill();
  } else if (obs.kind === 'overhead_laser') {
    // Suspended overhead gate — player must SLIDE underneath!
    // Support struts extending upward
    ctx.fillStyle = '#334155';
    ctx.fillRect(obs.x + 10, 0, 8, obs.y);
    ctx.fillRect(obs.x + obs.width - 18, 0, 8, obs.y);

    // Main barrier beam
    ctx.fillStyle = '#1E1B4B';
    roundRectPath(ctx, obs.x, obs.y, obs.width, obs.height, 8);
    ctx.fill();

    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, obs.x, obs.y, obs.width, obs.height, 8);
    ctx.stroke();

    // Pulsing laser under-edge
    const pulse = 0.75 + 0.25 * Math.sin(time * 12);
    ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
    roundRectPath(ctx, obs.x + 6, obs.y + obs.height - 10, obs.width - 12, 6, 3);
    ctx.fill();

    // Downward slide-under chevron arrow hint
    ctx.fillStyle = 'rgba(251, 207, 232, 0.9)';
    ctx.font = '800 11px Outfit, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLIDE', obs.x + obs.width * 0.5, obs.y + obs.height * 0.45);
  } else if (obs.kind === 'spike_strip') {
    // Low wide serrated spikes
    const count = Math.max(3, Math.floor(obs.width / 16));
    const spikeW = obs.width / count;
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = '#FDA4AF';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < count; i++) {
      const sx = obs.x + i * spikeW;
      ctx.beginPath();
      ctx.moveTo(sx, obs.y + obs.height);
      ctx.lineTo(sx + spikeW * 0.5, obs.y);
      ctx.lineTo(sx + spikeW, obs.y + obs.height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#475569';
    ctx.fillRect(obs.x, obs.y + obs.height - 5, obs.width, 5);
  } else if (obs.kind === 'hover_bot') {
    // Moving oscillating security drone
    const cx = obs.x + obs.width * 0.5;
    const cy = obs.y + obs.height * 0.5;

    // Ground shadow
    ctx.fillStyle = 'rgba(4, 7, 18, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 2, 18, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Thruster flame
    const flameH = 8 + Math.sin(time * 28) * 3;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + obs.height * 0.38);
    ctx.lineTo(cx, cy + obs.height * 0.38 + flameH);
    ctx.lineTo(cx + 8, cy + obs.height * 0.38);
    ctx.closePath();
    ctx.fill();

    // Drone hull
    ctx.fillStyle = '#0F172A';
    roundRectPath(ctx, obs.x, obs.y, obs.width, obs.height, 12);
    ctx.fill();

    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, obs.x, obs.y, obs.width, obs.height, 12);
    ctx.stroke();

    // Scanning eye
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(cx - 6, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF1F2';
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (obs.kind === 'bouncing_orb') {
    // Bouncing kinetic energy sphere
    const cx = obs.x + obs.width * 0.5;
    const cy = obs.y + obs.height * 0.5;
    const r = obs.width * 0.5;

    // Ground shadow
    const heightRatio = Math.max(0.3, 1 - (groundY - (obs.y + obs.height)) / 180);
    ctx.fillStyle = `rgba(4, 7, 18, ${(0.36 * heightRatio).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 2, r * heightRatio, 4 * heightRatio, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer plasma glow
    const grad = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.35);
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.55, '#F97316');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Core
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.52, time * 5, time * 5 + Math.PI * 1.4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
  const lifeRatio = Math.max(0, p.life / p.maxLife);
  ctx.save();
  ctx.globalAlpha = p.alpha * lifeRatio;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);

  if (p.shape === 'ring') {
    const expand = 1 + (1 - lifeRatio) * 2.4;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.5 * lifeRatio;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * expand, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.shape === 'square' || p.shape === 'shard') {
    ctx.fillStyle = p.color;
    const w = p.shape === 'shard' ? p.size * 1.6 : p.size;
    ctx.fillRect(-w * 0.5, -p.size * 0.5, w, p.size);
  } else {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * (0.4 + 0.6 * lifeRatio), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
