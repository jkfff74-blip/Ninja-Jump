import { audioEngine } from './audio';
import { renderWorld } from './renderer';
import { getRunnerById } from './runners';
import {
  ActivePowerUps,
  CoinEntity,
  FloatingText,
  GameSettings,
  GameState,
  HudSnapshot,
  ObstacleEntity,
  ObstacleKind,
  Particle,
  PlayerEntity,
  PowerUpEntity,
  PowerUpType,
  RunSummary,
  RunnerId,
} from './types';

const PX_PER_METER = 26;
const GRAVITY = 2320;
const JUMP_VELOCITY = -820;
const BASE_SPEED = 415;
const MAX_EXTRA_SPEED = 510;
const MAX_PARTICLES = 180;

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onRunFinished: (summary: RunSummary) => void;
}

export class CoinRunEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private simTime = 0;

  private width = 1280;
  private height = 720;
  private groundY = 560;

  private gameState: GameState = 'TITLE_MENU';
  private runnerId: RunnerId = 'volt';
  private bestScore = 0;
  private settings: GameSettings = {
    musicEnabled: true,
    sfxEnabled: true,
    musicVolume: 0.45,
    sfxVolume: 0.75,
    screenShake: true,
    touchControls: 'auto',
  };

  // Run state
  private distancePx = 0;
  private distanceMeters = 0;
  private runCoins = 0;
  private coinScore = 0;
  private coinCombo = 0;
  private coinComboTimer = 0;
  private speed = BASE_SPEED;
  private nextSpawnX = 900;
  private powerUpSpawnCooldown = 9;
  private entityIdCounter = 1;

  // Hitstop, shake, flash, dying beat
  private hitstopTimer = 0;
  private dyingTimer = 0;
  private shakeIntensity = 0;
  private flashAlpha = 0;
  private flashColor = '#FFFFFF';
  private dustTimer = 0;

  // Input flags
  private jumpHeld = false;
  private slideHeld = false;

  // Entities
  private player: PlayerEntity;
  private powerUps: ActivePowerUps;
  private obstacles: ObstacleEntity[] = [];
  private coins: CoinEntity[] = [];
  private pickups: PowerUpEntity[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];

  private hudEmitAccum = 0;
  private lastEmittedScore = -1;
  private lastEmittedCoins = -1;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;

    this.player = this.createPlayer();
    this.powerUps = this.createEmptyPowerUps();
    this.resize();
  }

  private createEmptyPowerUps(): ActivePowerUps {
    return {
      shield: false,
      magnet: 0,
      boost: 0,
      double_coins: 0,
      invincible: 0,
    };
  }

  private createPlayer(): PlayerEntity {
    const startX = Math.min(180, Math.max(76, this.width * 0.2));
    const scarfPoints = Array.from({ length: 6 }, (_, i) => ({
      x: startX - i * 8,
      y: this.groundY - 46,
    }));

    return {
      x: startX,
      y: this.groundY,
      vy: 0,
      width: 34,
      height: 58,
      standHeight: 58,
      slideHeight: 30,
      grounded: true,
      sliding: false,
      slideTimer: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      runCycle: 0,
      squashX: 1,
      squashY: 1,
      hitTimer: 0,
      graceTimer: 0,
      scarfPoints,
    };
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width || window.innerWidth));
    const h = Math.max(320, Math.floor(rect?.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = w;
    this.height = h;
    this.groundY = Math.round(h * 0.78);

    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetX = Math.min(180, Math.max(72, w * 0.18));
    if (this.player) {
      const wasGrounded = this.player.grounded;
      this.player.x = targetX;
      if (wasGrounded) {
        this.player.y = this.groundY;
      } else {
        this.player.y = Math.min(this.player.y, this.groundY);
      }
    }
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();

      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    audioEngine.stopMusic();
  }

  public syncMeta(runnerId: RunnerId, bestScore: number, settings: GameSettings): void {
    this.runnerId = runnerId;
    this.bestScore = bestScore;
    this.settings = { ...settings };
    audioEngine.updateSettings(settings);
  }

  public setState(nextState: GameState): void {
    this.gameState = nextState;
    if (nextState === 'PLAYING') {
      audioEngine.startMusic();
    } else if (nextState === 'PAUSED' || nextState === 'GAME_OVER' || nextState === 'TITLE_MENU') {
      audioEngine.stopMusic();
      this.clearHeldInputs();
    }
  }

  public startNewRun(): void {
    this.distancePx = 0;
    this.distanceMeters = 0;
    this.runCoins = 0;
    this.coinScore = 0;
    this.coinCombo = 0;
    this.coinComboTimer = 0;
    this.speed = BASE_SPEED;
    this.hitstopTimer = 0;
    this.dyingTimer = 0;
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.powerUpSpawnCooldown = 7.5;

    this.player = this.createPlayer();
    this.powerUps = this.createEmptyPowerUps();
    this.obstacles = [];
    this.coins = [];
    this.pickups = [];
    this.particles = [];
    this.floatingTexts = [];
    this.clearHeldInputs();

    this.nextSpawnX = this.width + 180;
    // Seed an inviting starter coin trail right ahead
    this.spawnCoinArc(this.width * 0.72, this.groundY - 34, 5, 42, 0);

    this.gameState = 'PLAYING';
    audioEngine.unlock();
    audioEngine.startMusic();
    this.emitHud(true);
  }

  public returnToMenu(): void {
    this.dyingTimer = 0;
    this.hitstopTimer = 0;
    this.obstacles = [];
    this.coins = [];
    this.pickups = [];
    this.particles = [];
    this.floatingTexts = [];
    this.powerUps = this.createEmptyPowerUps();
    this.player = this.createPlayer();
    this.speed = BASE_SPEED * 0.75;
    this.setState('TITLE_MENU');
  }

  public clearHeldInputs(): void {
    this.jumpHeld = false;
    this.slideHeld = false;
  }

  public triggerJumpPress(): void {
    if (this.gameState !== 'PLAYING' || this.dyingTimer > 0) return;
    audioEngine.unlock();
    this.jumpHeld = true;
    this.player.jumpBufferTimer = 0.12;
  }

  public triggerJumpRelease(): void {
    this.jumpHeld = false;
    if (this.gameState === 'PLAYING' && this.player.vy < -280) {
      this.player.vy *= 0.6;
    }
  }

  public triggerSlidePress(): void {
    if (this.gameState !== 'PLAYING' || this.dyingTimer > 0) return;
    audioEngine.unlock();
    this.slideHeld = true;
    if (this.player.grounded) {
      this.beginSlide();
    } else {
      // Fast-fall so pressing down midair snaps cleanly to ground and slides
      this.player.vy = Math.max(this.player.vy, 760);
    }
  }

  public triggerSlideRelease(): void {
    this.slideHeld = false;
  }

  private beginSlide(): void {
    if (!this.player.sliding) {
      this.player.sliding = true;
      this.player.height = this.player.slideHeight;
      this.player.squashX = 1.18;
      this.player.squashY = 0.76;
      audioEngine.playSlide();
      this.spawnDustBurst(this.player.x + 12, this.groundY, 5, '#94A3B8');
    }
    this.player.slideTimer = 0.62;
  }

  private endSlide(): void {
    if (!this.player.sliding) return;
    this.player.sliding = false;
    this.player.height = this.player.standHeight;
    this.player.squashX = 0.92;
    this.player.squashY = 1.1;
  }

  private executeJump(): void {
    this.endSlide();
    this.player.grounded = false;
    this.player.coyoteTimer = 0;
    this.player.jumpBufferTimer = 0;
    this.player.vy = JUMP_VELOCITY;
    this.player.squashX = 0.82;
    this.player.squashY = 1.24;
    audioEngine.playJump();
    this.spawnDustBurst(this.player.x + this.player.width * 0.5, this.groundY, 7, '#CBD5E1');
  }

  private update(dt: number): void {
    this.simTime += dt;

    // Flash & shake decay smoothly even during hitstop/dying
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.8);
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 38);

    if (this.gameState === 'PAUSED' || this.gameState === 'GAME_OVER') {
      return;
    }

    if (this.gameState === 'TITLE_MENU') {
      // Live animated preview world behind title screen
      const menuSpeed = 290;
      this.distancePx += menuSpeed * dt;
      this.player.runCycle += dt * 11.5;
      this.updateScarf(dt, menuSpeed);
      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        this.dustTimer = 0.18;
        this.spawnParticle({
          x: this.player.x + 6,
          y: this.groundY - 2,
          vx: -menuSpeed * 0.45 - Math.random() * 40,
          vy: -18 - Math.random() * 25,
          size: 3 + Math.random() * 2.5,
          color: '#94A3B8',
          alpha: 0.45,
          life: 0.32,
          gravity: 40,
          shape: 'circle',
        });
      }
      this.updateParticles(dt);
      return;
    }

    // Handle dying beat before Game Over modal
    if (this.dyingTimer > 0) {
      this.dyingTimer -= dt;
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      if (this.dyingTimer <= 0) {
        this.finishRun();
      }
      return;
    }

    // Brief hitstop freeze for juicy impact feedback
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // 1. Update Speed & Distance
    const baseRamp = BASE_SPEED + Math.min(MAX_EXTRA_SPEED, this.distanceMeters * 0.36);
    const boostMult = this.powerUps.boost > 0 ? 1.55 : 1.0;
    const targetSpeed = baseRamp * boostMult;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 6);

    this.distancePx += this.speed * dt;
    this.distanceMeters = Math.floor(this.distancePx / PX_PER_METER);

    // 2. Update Power-up Timers & Coin Combo
    if (this.powerUps.magnet > 0) this.powerUps.magnet = Math.max(0, this.powerUps.magnet - dt);
    if (this.powerUps.boost > 0) this.powerUps.boost = Math.max(0, this.powerUps.boost - dt);
    if (this.powerUps.double_coins > 0) {
      this.powerUps.double_coins = Math.max(0, this.powerUps.double_coins - dt);
    }
    if (this.powerUps.invincible > 0) {
      this.powerUps.invincible = Math.max(0, this.powerUps.invincible - dt);
    }
    if (this.player.graceTimer > 0) {
      this.player.graceTimer = Math.max(0, this.player.graceTimer - dt);
    }
    if (this.player.hitTimer > 0) {
      this.player.hitTimer = Math.max(0, this.player.hitTimer - dt);
    }
    if (this.coinComboTimer > 0) {
      this.coinComboTimer -= dt;
      if (this.coinComboTimer <= 0) {
        this.coinCombo = 0;
      }
    }

    // 3. Player Physics & Controls
    this.updatePlayer(dt);

    // 4. Spawning Obstacles, Coins & Power-Ups
    this.nextSpawnX -= this.speed * dt;
    this.powerUpSpawnCooldown -= dt;
    if (this.nextSpawnX <= this.width + 120) {
      this.spawnPattern();
    }

    // 5. Update Entities & Check Collisions
    this.updateCoins(dt);
    this.updatePickups(dt);
    this.updateObstacles(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // 6. Throttled HUD updates (only emit when score/coins change or every ~100ms)
    this.hudEmitAccum += dt;
    const currentScore = this.computeTotalScore();
    if (
      this.hudEmitAccum >= 0.08 ||
      currentScore !== this.lastEmittedScore ||
      this.runCoins !== this.lastEmittedCoins
    ) {
      this.emitHud(false);
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;

    // Recover squash & stretch smoothly
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    if (p.jumpBufferTimer > 0) {
      p.jumpBufferTimer -= dt;
    }

    if (p.grounded) {
      p.coyoteTimer = 0.085;
    } else if (p.coyoteTimer > 0) {
      p.coyoteTimer -= dt;
    }

    // Execute buffered jump if grounded or within coyote window
    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      this.executeJump();
    }

    // Slide handling
    if (p.sliding) {
      p.slideTimer -= dt;
      if (this.slideHeld && p.slideTimer < 0.12) {
        // Allow slight extension while holding down, capped naturally
        p.slideTimer = Math.max(p.slideTimer, 0.05);
      }
      if (!this.slideHeld && p.slideTimer <= 0) {
        this.endSlide();
      } else if (p.slideTimer <= -0.25) {
        this.endSlide();
      }
    } else if (p.grounded && this.slideHeld) {
      this.beginSlide();
    }

    // Vertical integration
    if (!p.grounded) {
      p.vy += GRAVITY * dt;
      p.y += p.vy * dt;

      if (p.y >= this.groundY) {
        p.y = this.groundY;
        p.vy = 0;
        p.grounded = true;
        p.squashX = 1.16;
        p.squashY = 0.84;
        this.spawnDustBurst(p.x + p.width * 0.5, this.groundY, 6, '#94A3B8');

        if (this.slideHeld) {
          this.beginSlide();
        }
      }
    } else {
      p.y = this.groundY;
      p.runCycle += dt * (this.speed / 36);

      // Footstep / slide dust trail
      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        this.dustTimer = p.sliding ? 0.045 : 0.13;
        this.spawnParticle({
          x: p.x + 8,
          y: this.groundY - 2,
          vx: -this.speed * 0.35 - Math.random() * 40,
          vy: -14 - Math.random() * 28,
          size: p.sliding ? 3.5 : 2.8,
          color: p.sliding ? '#FBBF24' : '#94A3B8',
          alpha: p.sliding ? 0.65 : 0.42,
          life: 0.28,
          gravity: 55,
          shape: 'circle',
        });
      }
    }

    // Boost trail particles
    if (this.powerUps.boost > 0 || this.powerUps.invincible > 0) {
      const runner = getRunnerById(this.runnerId);
      this.spawnParticle({
        x: p.x + 4,
        y: p.y - p.height * (0.25 + Math.random() * 0.55),
        vx: -this.speed * 0.45,
        vy: (Math.random() - 0.5) * 35,
        size: 4 + Math.random() * 4,
        color: this.powerUps.boost > 0 ? '#FBBF24' : runner.accentColor,
        alpha: 0.72,
        life: 0.22,
        gravity: 0,
        shape: 'square',
      });
    }

    this.updateScarf(dt, this.speed);
  }

  private updateScarf(dt: number, worldSpeed: number): void {
    const p = this.player;
    const anchorX = p.x + p.width * 0.45;
    const anchorY = p.sliding ? p.y - 22 : p.y - p.height + 14;

    p.scarfPoints[0].x = anchorX;
    p.scarfPoints[0].y = anchorY;

    for (let i = 1; i < p.scarfPoints.length; i++) {
      const prev = p.scarfPoints[i - 1];
      const curr = p.scarfPoints[i];
      const targetX = prev.x - 8;
      const flutter = Math.sin(this.simTime * 16 + i * 1.1) * 2.8;
      const targetY = prev.y + 1.5 + flutter;

      curr.x += (targetX - curr.x - (worldSpeed * dt * 0.04)) * Math.min(1, dt * 18);
      curr.y += (targetY - curr.y) * Math.min(1, dt * 16);
    }
  }

  private spawnPattern(): void {
    const spawnX = Math.max(this.width + 80, this.nextSpawnX);
    const minGap = Math.max(255, this.speed * 0.62);
    const maxGap = minGap + 150;

    // Choose obstacle type based on distance progression
    const pool: ObstacleKind[] = ['crate', 'overhead_laser', 'spike_strip'];
    if (this.distanceMeters >= 90) {
      pool.push('tall_pillar');
    }
    if (this.distanceMeters >= 200) {
      pool.push('hover_bot');
    }
    if (this.distanceMeters >= 340) {
      pool.push('bouncing_orb');
    }

    const kind = pool[Math.floor(Math.random() * pool.length)];
    let patternWidth = 60;

    switch (kind) {
      case 'crate': {
        const w = 44;
        const h = 46;
        this.obstacles.push({
          id: this.entityIdCounter++,
          kind,
          x: spawnX,
          y: this.groundY - h,
          baseY: this.groundY - h,
          width: w,
          height: h,
          vx: 0,
          phase: Math.random() * Math.PI * 2,
          amp: 0,
          freq: 0,
          shattered: false,
          warningShown: false,
        });
        patternWidth = w;
        // Coin arc guiding jump over crate
        this.spawnCoinArc(spawnX + w * 0.5, this.groundY - h - 42, 5, 34, 24);
        break;
      }

      case 'tall_pillar': {
        const w = 42;
        const h = 76;
        this.obstacles.push({
          id: this.entityIdCounter++,
          kind,
          x: spawnX,
          y: this.groundY - h,
          baseY: this.groundY - h,
          width: w,
          height: h,
          vx: 0,
          phase: Math.random() * Math.PI * 2,
          amp: 0,
          freq: 0,
          shattered: false,
          warningShown: false,
        });
        patternWidth = w;
        this.spawnCoinArc(spawnX + w * 0.5, this.groundY - h - 38, 3, 36, 16);
        break;
      }

      case 'overhead_laser': {
        const w = 96;
        const h = 58;
        // Bottom edge sits 40px above ground: standing player (58px) hits it, sliding player (30px) clears cleanly!
        const y = this.groundY - 40 - h;
        this.obstacles.push({
          id: this.entityIdCounter++,
          kind,
          x: spawnX,
          y,
          baseY: y,
          width: w,
          height: h,
          vx: 0,
          phase: Math.random() * Math.PI * 2,
          amp: 0,
          freq: 0,
          shattered: false,
          warningShown: false,
        });
        patternWidth = w;
        // Low line of coins rewarding the slide!
        this.spawnCoinArc(spawnX + w * 0.5, this.groundY - 22, 4, 30, 0);
        break;
      }

      case 'spike_strip': {
        const w = 78;
        const h = 28;
        this.obstacles.push({
          id: this.entityIdCounter++,
          kind,
          x: spawnX,
          y: this.groundY - h,
          baseY: this.groundY - h,
          width: w,
          height: h,
          vx: 0,
          phase: 0,
          amp: 0,
          freq: 0,
          shattered: false,
          warningShown: false,
        });
        patternWidth = w;
        this.spawnCoinArc(spawnX + w * 0.5, this.groundY - 82, 5, 34, 22);
        break;
      }

      case 'hover_bot': {
        const w = 48;
        const h = 38;
        const baseY = this.groundY - 84;
        this.obstacles.push({
          id: this.entityIdCounter++,
          kind,
          x: spawnX,
          y: baseY,
          baseY,
          width: w,
          height: h,
          vx: -65, // Glides briskly toward the player
          phase: Math.random() * Math.PI * 2,
          amp: 30,
          freq: 3.4,
          shattered: false,
          warningShown: false,
        });
        patternWidth = w;
        this.spawnCoinArc(spawnX + 180, this.groundY - 34, 3, 32, 0);
        break;
      }

      case 'bouncing_orb': {
        const w = 38;
        const h = 38;
        const baseY = this.groundY - h;
        this.obstacles.push({
          id: this.entityIdCounter++,
          kind,
          x: spawnX,
          y: baseY,
          baseY,
          width: w,
          height: h,
          vx: -45,
          phase: Math.random() * Math.PI,
          amp: 88,
          freq: 3.2,
          shattered: false,
          warningShown: false,
        });
        patternWidth = w;
        break;
      }
    }

    // Spawn a power-up or bonus coin line in the safe gap after the obstacle
    const gap = minGap + Math.random() * (maxGap - minGap);
    if (this.powerUpSpawnCooldown <= 0) {
      this.powerUpSpawnCooldown = 10 + Math.random() * 6;
      const types: PowerUpType[] = ['shield', 'magnet', 'boost', 'double_coins', 'invincible'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      const pickupX = spawnX + patternWidth + gap * 0.48;
      const pickupY = this.groundY - (Math.random() > 0.45 ? 105 : 44);
      this.pickups.push({
        id: this.entityIdCounter++,
        type: chosen,
        x: pickupX,
        y: pickupY,
        baseY: pickupY,
        radius: 19,
        phase: Math.random() * Math.PI * 2,
        collected: false,
      });
    } else if (Math.random() < 0.55) {
      const bonusX = spawnX + patternWidth + gap * 0.5;
      const bonusY = this.groundY - (Math.random() > 0.5 ? 95 : 32);
      this.spawnCoinArc(bonusX, bonusY, 4, 32, 0);
    }

    this.nextSpawnX = spawnX + patternWidth + gap;
  }

  private spawnCoinArc(
    centerX: number,
    baseY: number,
    count: number,
    spacing: number,
    arcHeight: number
  ): void {
    const half = (count - 1) * 0.5;
    for (let i = 0; i < count; i++) {
      const offset = i - half;
      const norm = half > 0 ? offset / half : 0;
      const y = baseY - arcHeight * (1 - norm * norm);
      this.coins.push({
        id: this.entityIdCounter++,
        x: centerX + offset * spacing,
        y,
        radius: 13,
        phase: i * 0.45,
        collected: false,
        magnetized: false,
        vx: 0,
        vy: 0,
      });
    }
  }

  private updateCoins(dt: number): void {
    const pCenterX = this.player.x + this.player.width * 0.5;
    const pCenterY = this.player.y - this.player.height * 0.5;
    const magnetActive = this.powerUps.magnet > 0;
    const magnetRange = 290;

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      if (c.collected) {
        this.coins.splice(i, 1);
        continue;
      }

      const dx = pCenterX - c.x;
      const dy = pCenterY - c.y;
      const dist = Math.hypot(dx, dy);

      if (magnetActive && dist < magnetRange) {
        c.magnetized = true;
      }

      if (c.magnetized) {
        const pullSpeed = Math.max(this.speed * 1.4, 780);
        const inv = dist > 0.001 ? 1 / dist : 0;
        c.x += dx * inv * pullSpeed * dt;
        c.y += dy * inv * pullSpeed * dt;
      } else {
        c.x -= this.speed * dt;
      }

      // Collect check
      const collectRadius = c.radius + 22;
      if (Math.hypot(pCenterX - c.x, pCenterY - c.y) <= collectRadius) {
        c.collected = true;
        const coinValue = this.powerUps.double_coins > 0 ? 2 : 1;
        this.runCoins += coinValue;
        this.coinScore += coinValue * 10;
        this.coinCombo += 1;
        this.coinComboTimer = 0.75;

        audioEngine.playCoin(this.coinCombo - 1);
        this.spawnBurst(c.x, c.y, 7, '#FACC15', 140);
        this.floatingTexts.push({
          x: c.x,
          y: c.y - 12,
          vy: -55,
          text: `+${coinValue}`,
          color: this.powerUps.double_coins > 0 ? '#FEF08A' : '#FACC15',
          life: 0.55,
          maxLife: 0.55,
          scale: this.powerUps.double_coins > 0 ? 1.15 : 1.0,
        });
        this.coins.splice(i, 1);
        continue;
      }

      if (c.x < -80) {
        this.coins.splice(i, 1);
      }
    }
  }

  private updatePickups(dt: number): void {
    const pCenterX = this.player.x + this.player.width * 0.5;
    const pCenterY = this.player.y - this.player.height * 0.5;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.x -= this.speed * dt;

      const dist = Math.hypot(pCenterX - pk.x, pCenterY - pk.baseY);
      if (dist <= pk.radius + 26) {
        this.activatePowerUp(pk);
        this.pickups.splice(i, 1);
        continue;
      }

      if (pk.x < -80) {
        this.pickups.splice(i, 1);
      }
    }
  }

  private activatePowerUp(pk: PowerUpEntity): void {
    audioEngine.playPowerUp(pk.type);
    this.flashColor = '#FFFFFF';
    this.flashAlpha = 0.16;

    let label = '';
    let color = '#38BDF8';

    switch (pk.type) {
      case 'shield':
        this.powerUps.shield = true;
        label = 'SHIELD READY!';
        color = '#38BDF8';
        break;
      case 'magnet':
        this.powerUps.magnet = 8.5;
        label = 'COIN MAGNET!';
        color = '#F43F5E';
        break;
      case 'boost':
        this.powerUps.boost = 4.5;
        this.shake(6);
        label = 'TURBO BOOST!';
        color = '#FB923C';
        break;
      case 'double_coins':
        this.powerUps.double_coins = 9.0;
        label = '2X COINS!';
        color = '#FACC15';
        break;
      case 'invincible':
        this.powerUps.invincible = 6.5;
        label = 'INVINCIBLE!';
        color = '#C084FC';
        break;
    }

    this.spawnBurst(pk.x, pk.baseY, 14, color, 220);
    this.spawnParticle({
      x: pk.x,
      y: pk.baseY,
      vx: 0,
      vy: 0,
      size: 16,
      color,
      alpha: 0.9,
      life: 0.4,
      gravity: 0,
      shape: 'ring',
    });

    this.floatingTexts.push({
      x: this.player.x + this.player.width * 0.5,
      y: this.player.y - this.player.height - 20,
      vy: -48,
      text: label,
      color,
      life: 0.95,
      maxLife: 0.95,
      scale: 1.2,
    });

    this.emitHud(true);
  }

  private updateObstacles(dt: number): void {
    // Forgiving player hitbox
    const px = this.player.x + 7;
    const py = this.player.y - this.player.height + 5;
    const pw = this.player.width - 14;
    const ph = this.player.height - 8;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= (this.speed - obs.vx) * dt;

      if (obs.kind === 'hover_bot') {
        obs.y = obs.baseY + Math.sin(this.simTime * obs.freq + obs.phase) * obs.amp;
      } else if (obs.kind === 'bouncing_orb') {
        const bounce = Math.abs(Math.sin(this.simTime * obs.freq + obs.phase));
        obs.y = obs.baseY - bounce * obs.amp;
      }

      if (obs.x + obs.width < -100) {
        this.obstacles.splice(i, 1);
        continue;
      }

      if (obs.shattered) continue;

      // Forgiving obstacle inset
      const ox = obs.x + 4;
      const oy = obs.y + 4;
      const ow = obs.width - 8;
      const oh = obs.height - 8;

      const overlaps = px < ox + ow && px + pw > ox && py < oy + oh && py + ph > oy;
      if (overlaps) {
        this.handleObstacleCollision(obs, i);
      }
    }
  }

  private handleObstacleCollision(obs: ObstacleEntity, index: number): void {
    // Boost or Invincibility smashes straight through obstacles!
    if (this.powerUps.invincible > 0 || this.powerUps.boost > 0) {
      obs.shattered = true;
      this.obstacles.splice(index, 1);
      this.coinScore += 25;
      this.hitstopTimer = 0.032;
      this.shake(7);
      audioEngine.playSmash();
      this.spawnShardExplosion(obs.x + obs.width * 0.5, obs.y + obs.height * 0.5, '#FACC15');
      this.floatingTexts.push({
        x: obs.x + obs.width * 0.5,
        y: obs.y,
        vy: -60,
        text: 'SMASH +25',
        color: '#FDE047',
        life: 0.65,
        maxLife: 0.65,
        scale: 1.05,
      });
      return;
    }

    // Ignore collision during post-hit grace period
    if (this.player.graceTimer > 0) {
      return;
    }

    // Shield absorbs the collision!
    if (this.powerUps.shield) {
      this.powerUps.shield = false;
      this.player.graceTimer = 1.25;
      this.player.hitTimer = 0.22;
      this.hitstopTimer = 0.048;
      this.shake(11);
      this.flashColor = '#38BDF8';
      this.flashAlpha = 0.3;

      obs.shattered = true;
      this.obstacles.splice(index, 1);

      audioEngine.playShieldBreak();
      this.spawnShardExplosion(
        this.player.x + this.player.width * 0.5,
        this.player.y - this.player.height * 0.5,
        '#38BDF8'
      );
      this.floatingTexts.push({
        x: this.player.x + this.player.width * 0.5,
        y: this.player.y - this.player.height - 16,
        vy: -50,
        text: 'SHIELD SAVED!',
        color: '#7DD3FC',
        life: 0.9,
        maxLife: 0.9,
        scale: 1.15,
      });
      this.emitHud(true);
      return;
    }

    // Fatal collision -> dramatic impact & Game Over
    this.player.hitTimer = 0.45;
    this.hitstopTimer = 0.06;
    this.dyingTimer = 0.38;
    this.shake(16);
    this.flashColor = '#EF4444';
    this.flashAlpha = 0.38;

    audioEngine.stopMusic();
    audioEngine.playCollision();
    this.spawnShardExplosion(
      this.player.x + this.player.width * 0.5,
      this.player.y - this.player.height * 0.5,
      '#F87171'
    );
  }

  private finishRun(): void {
    this.setState('GAME_OVER');
    const distanceScore = this.distanceMeters;
    const totalScore = this.computeTotalScore();
    this.emitHud(true);

    this.callbacks.onRunFinished({
      score: totalScore,
      distanceMeters: this.distanceMeters,
      distanceScore,
      coinScore: this.coinScore,
      runCoins: this.runCoins,
      isNewBest: totalScore > this.bestScore,
      previousBest: this.bestScore,
      newlyUnlockedRunners: [],
    });
  }

  private computeTotalScore(): number {
    return this.distanceMeters + this.coinScore;
  }

  private shake(amount: number): void {
    if (!this.settings.screenShake) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, amount);
  }

  private spawnDustBurst(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 16,
        y: y - Math.random() * 4,
        vx: -this.speed * 0.25 + (Math.random() - 0.5) * 90,
        vy: -20 - Math.random() * 65,
        size: 3 + Math.random() * 3,
        color,
        alpha: 0.6,
        life: 0.32 + Math.random() * 0.15,
        gravity: 160,
        shape: 'circle',
      });
    }
  }

  private spawnBurst(x: number, y: number, count: number, color: string, speed: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.65);
      this.spawnParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3.5 + Math.random() * 3,
        color,
        alpha: 0.95,
        life: 0.36 + Math.random() * 0.18,
        gravity: 220,
        shape: 'circle',
      });
    }
  }

  private spawnShardExplosion(x: number, y: number, color: string): void {
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 240;
      this.spawnParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 4 + Math.random() * 5,
        color: i % 3 === 0 ? '#FFFFFF' : color,
        alpha: 1,
        life: 0.45 + Math.random() * 0.25,
        gravity: 540,
        shape: 'shard',
      });
    }
  }

  private spawnParticle(opts: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: string;
    alpha: number;
    life: number;
    gravity: number;
    shape: Particle['shape'];
  }): void {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push({
      ...opts,
      maxLife: opts.life,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 10,
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private emitHud(force: boolean): void {
    const score = this.computeTotalScore();
    if (!force && score === this.lastEmittedScore && this.runCoins === this.lastEmittedCoins && this.hudEmitAccum < 0.08) {
      return;
    }
    this.hudEmitAccum = 0;
    this.lastEmittedScore = score;
    this.lastEmittedCoins = this.runCoins;

    this.callbacks.onHudUpdate({
      score,
      distanceMeters: this.distanceMeters,
      runCoins: this.runCoins,
      bestScore: Math.max(this.bestScore, score),
      speedMultiplier: Number((this.speed / BASE_SPEED).toFixed(1)),
      powerUps: { ...this.powerUps },
      coinCombo: this.coinCombo,
    });
  }

  private render(): void {
    const shakeX = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
    const shakeY = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;

    renderWorld(this.ctx, {
      width: this.width,
      height: this.height,
      groundY: this.groundY,
      distancePx: this.distancePx,
      distanceMeters: this.distanceMeters,
      speed: this.speed,
      time: this.simTime,
      shakeX,
      shakeY,
      flashAlpha: this.flashAlpha,
      flashColor: this.flashColor,
      player: this.player,
      runner: getRunnerById(this.runnerId),
      powerUps: this.powerUps,
      obstacles: this.obstacles,
      coins: this.coins,
      pickups: this.pickups,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      isMenuPreview: this.gameState === 'TITLE_MENU',
    });
  }
}
