export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type PowerUpType = 'shield' | 'magnet' | 'boost' | 'double_coins' | 'invincible';

export type ObstacleKind =
  | 'crate'
  | 'tall_pillar'
  | 'overhead_laser'
  | 'spike_strip'
  | 'hover_bot'
  | 'bouncing_orb';

export type RunnerId = 'volt' | 'ember' | 'jade' | 'aurelia';

export type TouchControlMode = 'auto' | 'always' | 'off';

export interface GameSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number; // 0 to 1
  sfxVolume: number; // 0 to 1
  screenShake: boolean;
  touchControls: TouchControlMode;
}

export interface SaveData {
  bestScore: number;
  bestDistance: number;
  totalCoins: number;
  totalRuns: number;
  totalDistance: number;
  unlockedRunners: RunnerId[];
  selectedRunner: RunnerId;
  settings: GameSettings;
}

export interface RunnerDefinition {
  id: RunnerId;
  name: string;
  tagline: string;
  unlockCoins: number;
  unlockBestScore: number;
  bodyColor: string;
  accentColor: string;
  visorColor: string;
  scarfColor: string;
  trailColor: string;
  crestType: 'visor' | 'flame' | 'twin' | 'crown';
}

export interface ActivePowerUps {
  shield: boolean;
  magnet: number; // remaining seconds
  boost: number; // remaining seconds
  double_coins: number; // remaining seconds
  invincible: number; // remaining seconds
}

export interface HudSnapshot {
  score: number;
  distanceMeters: number;
  runCoins: number;
  bestScore: number;
  speedMultiplier: number;
  powerUps: ActivePowerUps;
  coinCombo: number;
}

export interface RunSummary {
  score: number;
  distanceMeters: number;
  distanceScore: number;
  coinScore: number;
  runCoins: number;
  isNewBest: boolean;
  previousBest: number;
  newlyUnlockedRunners: RunnerId[];
}

export interface PlayerEntity {
  x: number;
  y: number; // bottom Y relative to world coords (groundY when grounded)
  vy: number;
  width: number;
  height: number;
  standHeight: number;
  slideHeight: number;
  grounded: boolean;
  sliding: boolean;
  slideTimer: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  runCycle: number;
  squashX: number;
  squashY: number;
  hitTimer: number;
  graceTimer: number; // post-shield or post-boost invulnerability
  scarfPoints: Array<{ x: number; y: number }>;
}

export interface ObstacleEntity {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number; // top-left Y
  baseY: number;
  width: number;
  height: number;
  vx: number; // extra horizontal speed relative to world
  phase: number;
  amp: number;
  freq: number;
  shattered: boolean;
  warningShown: boolean;
}

export interface CoinEntity {
  id: number;
  x: number;
  y: number;
  radius: number;
  phase: number;
  collected: boolean;
  magnetized: boolean;
  vx: number;
  vy: number;
}

export interface PowerUpEntity {
  id: number;
  type: PowerUpType;
  x: number;
  y: number;
  baseY: number;
  radius: number;
  phase: number;
  collected: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'square' | 'shard' | 'ring';
  rotation: number;
  vRot: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}
