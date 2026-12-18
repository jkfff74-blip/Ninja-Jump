import { ActivePowerUps, PlayerEntity, RunnerDefinition, RunnerId } from './types';

export const RUNNERS: RunnerDefinition[] = [
  {
    id: 'volt',
    name: 'Volt',
    tagline: 'Skyline courier with a cobalt dash trail.',
    unlockCoins: 0,
    unlockBestScore: 0,
    bodyColor: '#2563EB',
    accentColor: '#38BDF8',
    visorColor: '#FACC15',
    scarfColor: '#F59E0B',
    trailColor: 'rgba(56, 189, 248, 0.35)',
    crestType: 'visor',
  },
  {
    id: 'ember',
    name: 'Ember',
    tagline: 'Solar parkour specialist forged for speed.',
    unlockCoins: 60,
    unlockBestScore: 600,
    bodyColor: '#DC2626',
    accentColor: '#FB923C',
    visorColor: '#FEF08A',
    scarfColor: '#F97316',
    trailColor: 'rgba(251, 146, 60, 0.38)',
    crestType: 'flame',
  },
  {
    id: 'jade',
    name: 'Jade',
    tagline: 'High-altitude interceptor with twin ribbons.',
    unlockCoins: 160,
    unlockBestScore: 1400,
    bodyColor: '#059669',
    accentColor: '#34D399',
    visorColor: '#E0F2FE',
    scarfColor: '#10B981',
    trailColor: 'rgba(52, 211, 153, 0.36)',
    crestType: 'twin',
  },
  {
    id: 'aurelia',
    name: 'Aurelia',
    tagline: 'Gilded champion of the endless skyway.',
    unlockCoins: 350,
    unlockBestScore: 2800,
    bodyColor: '#1E293B',
    accentColor: '#FBBF24',
    visorColor: '#FDE047',
    scarfColor: '#F59E0B',
    trailColor: 'rgba(251, 191, 36, 0.42)',
    crestType: 'crown',
  },
];

export function getRunnerById(id: RunnerId): RunnerDefinition {
  return RUNNERS.find((r) => r.id === id) ?? RUNNERS[0];
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerEntity,
  groundY: number,
  runner: RunnerDefinition,
  powerUps: ActivePowerUps,
  time: number
): void {
  const centerX = player.x + player.width * 0.5;
  const heightAboveGround = Math.max(0, groundY - player.y);

  // 1. Dynamic Ground Shadow
  const shadowScale = Math.max(0.32, 1 - heightAboveGround / 280);
  const shadowAlpha = Math.max(0.14, 0.46 * shadowScale);
  const shadowWidth = (player.sliding ? 38 : 26) * shadowScale;
  const shadowHeight = 7 * shadowScale;

  ctx.save();
  ctx.fillStyle = `rgba(4, 7, 18, ${shadowAlpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(centerX, groundY + 3, shadowWidth, shadowHeight, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Blink during post-hit grace invulnerability
  if (player.graceTimer > 0 && Math.floor(time * 20) % 2 === 0 && powerUps.invincible <= 0 && powerUps.boost <= 0) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    drawPlayerBody(ctx, player, runner, powerUps, time);
    ctx.restore();
  } else {
    drawPlayerBody(ctx, player, runner, powerUps, time);
  }

  // 2. Active Power-up Auras around player
  const bodyCenterY = player.y - player.height * 0.5;

  if (powerUps.magnet > 0) {
    ctx.save();
    const pulse = (time * 2.4) % 1;
    const r = 34 + pulse * 26;
    ctx.strokeStyle = `rgba(244, 63, 94, ${(1 - pulse) * 0.55})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(centerX, bodyCenterY, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (powerUps.double_coins > 0) {
    ctx.save();
    const spin = time * 4;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -spin * 12;
    ctx.beginPath();
    ctx.arc(centerX, bodyCenterY, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (powerUps.invincible > 0 || powerUps.boost > 0) {
    ctx.save();
    const hue = (time * 240) % 360;
    const grad = ctx.createRadialGradient(centerX, bodyCenterY, 10, centerX, bodyCenterY, 44);
    if (powerUps.boost > 0) {
      grad.addColorStop(0, 'rgba(251, 146, 60, 0.12)');
      grad.addColorStop(0.75, 'rgba(251, 191, 36, 0.32)');
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    } else {
      grad.addColorStop(0, `hsla(${hue}, 95%, 65%, 0.1)`);
      grad.addColorStop(0.75, `hsla(${hue}, 95%, 65%, 0.38)`);
      grad.addColorStop(1, `hsla(${hue}, 95%, 65%, 0)`);
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(centerX, bodyCenterY, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = powerUps.boost > 0 ? 'rgba(253, 224, 71, 0.85)' : `hsla(${hue}, 95%, 70%, 0.85)`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(centerX, bodyCenterY, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (powerUps.shield) {
    ctx.save();
    const shieldPulse = 1 + Math.sin(time * 6) * 0.04;
    const r = 40 * shieldPulse;
    const grad = ctx.createRadialGradient(centerX, bodyCenterY, r * 0.3, centerX, bodyCenterY, r);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
    grad.addColorStop(0.8, 'rgba(56, 189, 248, 0.25)');
    grad.addColorStop(1, 'rgba(125, 211, 252, 0.55)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(centerX, bodyCenterY, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(centerX, bodyCenterY, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPlayerBody(
  ctx: CanvasRenderingContext2D,
  player: PlayerEntity,
  runner: RunnerDefinition,
  powerUps: ActivePowerUps,
  time: number
): void {
  const centerX = player.x + player.width * 0.5;
  const footY = player.y;

  // Draw flowing scarf behind body
  if (player.scarfPoints.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < player.scarfPoints.length - 1; i++) {
      const p0 = player.scarfPoints[i];
      const p1 = player.scarfPoints[i + 1];
      const t = i / (player.scarfPoints.length - 1);
      ctx.strokeStyle = runner.scarfColor;
      ctx.globalAlpha = 0.95 - t * 0.5;
      ctx.lineWidth = Math.max(2, (1 - t * 0.65) * 9);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(centerX, footY);
  ctx.scale(player.squashX, player.squashY);

  // Hit stumble tilt
  if (player.hitTimer > 0) {
    ctx.rotate(-0.32);
  }

  if (player.sliding) {
    drawSlidingPose(ctx, runner);
  } else if (!player.grounded) {
    drawJumpingPose(ctx, player, runner, time);
  } else {
    drawRunningPose(ctx, player, runner);
  }

  // Speed boost nose flare
  if (powerUps.boost > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(4, -player.height * 0.55, 28, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawRunningPose(
  ctx: CanvasRenderingContext2D,
  player: PlayerEntity,
  runner: RunnerDefinition
): void {
  const c = player.runCycle;
  const bob = Math.abs(Math.sin(c)) * -4.5;
  const legA = Math.sin(c) * 0.72;
  const legB = Math.sin(c + Math.PI) * 0.72;
  const armA = Math.sin(c + Math.PI) * 0.65;
  const armB = Math.sin(c) * 0.65;

  // Back leg
  drawLimb(ctx, -3, -24 + bob, legB, 21, runner.bodyColor, runner.accentColor, true);
  // Back arm
  drawArm(ctx, -2, -43 + bob, armB, runner.bodyColor, true);

  // Torso (leaned forward dynamically)
  ctx.save();
  ctx.translate(0, -24 + bob);
  ctx.rotate(0.16);

  // Torso silhouette
  ctx.fillStyle = runner.bodyColor;
  roundRectPath(ctx, -9, -23, 18, 25, 6);
  ctx.fill();

  // Chest stripe
  ctx.fillStyle = runner.accentColor;
  roundRectPath(ctx, -2, -20, 7, 15, 3);
  ctx.fill();

  // Head + Helmet/Visor
  drawHead(ctx, 2, -32, runner);
  ctx.restore();

  // Front leg
  drawLimb(ctx, 1, -24 + bob, legA, 21, runner.bodyColor, runner.accentColor, false);
  // Front arm
  drawArm(ctx, 2, -43 + bob, armA, runner.accentColor, false);
}

function drawJumpingPose(
  ctx: CanvasRenderingContext2D,
  player: PlayerEntity,
  runner: RunnerDefinition,
  time: number
): void {
  const ascending = player.vy < 0;
  const tilt = ascending ? -0.08 : 0.14;
  const tuck = ascending ? 0.5 : 0.25;

  // Back leg tucked
  drawLimb(ctx, -4, -24, -tuck, 20, runner.bodyColor, runner.accentColor, true);
  // Back arm raised
  drawArm(ctx, -2, -44, ascending ? -1.1 : -0.6, runner.bodyColor, true);

  ctx.save();
  ctx.translate(0, -24);
  ctx.rotate(tilt);

  ctx.fillStyle = runner.bodyColor;
  roundRectPath(ctx, -9, -23, 18, 25, 6);
  ctx.fill();

  ctx.fillStyle = runner.accentColor;
  roundRectPath(ctx, -2, -20, 7, 15, 3);
  ctx.fill();

  drawHead(ctx, 2, -32 + Math.sin(time * 8) * 0.5, runner);
  ctx.restore();

  // Front leg forward
  drawLimb(ctx, 2, -24, ascending ? 0.65 : 0.35, 20, runner.bodyColor, runner.accentColor, false);
  // Front arm
  drawArm(ctx, 3, -44, ascending ? -0.9 : 0.4, runner.accentColor, false);
}

function drawSlidingPose(ctx: CanvasRenderingContext2D, runner: RunnerDefinition): void {
  ctx.save();
  // Low aerodynamic slide pose close to ground (footY = 0)
  ctx.translate(-4, -12);
  ctx.rotate(-0.88);

  // Extended leading leg
  ctx.fillStyle = runner.bodyColor;
  roundRectPath(ctx, -5, 4, 11, 26, 5);
  ctx.fill();
  ctx.fillStyle = runner.accentColor;
  roundRectPath(ctx, -5, 24, 14, 7, 3);
  ctx.fill();

  // Torso leaned back
  ctx.fillStyle = runner.bodyColor;
  roundRectPath(ctx, -9, -20, 18, 25, 6);
  ctx.fill();
  ctx.fillStyle = runner.accentColor;
  roundRectPath(ctx, -2, -17, 7, 15, 3);
  ctx.fill();

  // Trailing arm for balance
  ctx.save();
  ctx.translate(-4, -15);
  ctx.rotate(-0.7);
  ctx.fillStyle = runner.accentColor;
  roundRectPath(ctx, -3, 0, 6, 16, 3);
  ctx.fill();
  ctx.restore();

  // Head angled upright to keep eyes forward
  ctx.save();
  ctx.translate(2, -29);
  ctx.rotate(0.75);
  drawHead(ctx, 0, 0, runner);
  ctx.restore();

  ctx.restore();
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  runner: RunnerDefinition
): void {
  ctx.save();
  ctx.translate(x, y);

  // Helmet / Head base
  ctx.fillStyle = runner.bodyColor;
  ctx.beginPath();
  ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
  ctx.fill();

  // Crest detail per runner
  if (runner.crestType === 'flame') {
    ctx.fillStyle = runner.accentColor;
    ctx.beginPath();
    ctx.moveTo(-6, -9);
    ctx.lineTo(-14, -18);
    ctx.lineTo(-1, -12);
    ctx.lineTo(3, -17);
    ctx.lineTo(5, -9);
    ctx.closePath();
    ctx.fill();
  } else if (runner.crestType === 'twin') {
    ctx.fillStyle = runner.accentColor;
    roundRectPath(ctx, -12, -11, 8, 5, 2.5);
    ctx.fill();
    roundRectPath(ctx, -15, -5, 7, 4, 2);
    ctx.fill();
  } else if (runner.crestType === 'crown') {
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.moveTo(-8, -9);
    ctx.lineTo(-7, -17);
    ctx.lineTo(-2, -12);
    ctx.lineTo(2, -18);
    ctx.lineTo(6, -11);
    ctx.lineTo(9, -15);
    ctx.lineTo(8, -8);
    ctx.closePath();
    ctx.fill();
  }

  // Sleek Visor
  ctx.fillStyle = runner.visorColor;
  roundRectPath(ctx, 0, -5, 13, 8, 4);
  ctx.fill();

  // Visor highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  roundRectPath(ctx, 3, -4, 7, 2.5, 1.2);
  ctx.fill();

  ctx.restore();
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  angle: number,
  length: number,
  color: string,
  shoeColor: string,
  isBack: boolean
): void {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(angle);
  if (isBack) {
    ctx.globalAlpha = 0.78;
  }

  // Thigh + shin
  ctx.fillStyle = color;
  roundRectPath(ctx, -4, 0, 8, length, 4);
  ctx.fill();

  // Sneaker
  ctx.fillStyle = shoeColor;
  roundRectPath(ctx, -3, length - 4, 13, 6.5, 3);
  ctx.fill();

  ctx.restore();
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  angle: number,
  color: string,
  isBack: boolean
): void {
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(angle);
  if (isBack) {
    ctx.globalAlpha = 0.75;
  }
  ctx.fillStyle = color;
  roundRectPath(ctx, -3, 0, 6, 17, 3);
  ctx.fill();
  ctx.restore();
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
