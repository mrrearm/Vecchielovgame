export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER';

export type DifficultyMode = 'solo_bombe' | 'classica' | 'esperto';

export type FallingItemType =
  | 'egg'
  | 'speckled_egg'
  | 'golden_egg'
  | 'heart_egg'
  | 'bomb';

export type BackdropTheme = 'morning' | 'sunset' | 'twilight';

export interface DifficultyConfig {
  id: DifficultyMode;
  label: string;
  shortDesc: string;
  speedScale: number;
  brokenEggsPerLife: number | null; // null means broken eggs never cost a life
  bombBonusChance: number;
  startingLives: number;
}

export interface LevelConfig {
  level: number;
  title: string;
  targetEggs: number;
  fallSpeedMin: number;
  fallSpeedMax: number;
  spawnIntervalMs: number;
  bombChance: number;
  goldenChance: number;
  doubleDropChance: number;
  speedMultiplier: number;
  backdrop: BackdropTheme;
}

export interface OverheadBasket {
  id: number;
  x: number;
  y: number;
  swayPhase: number;
  telegraphTimer: number; // > 0 means shaking before releasing an item
  telegraphDuration: number;
  pendingType: FallingItemType | null;
  recoil: number; // bounce after dropping
}

export interface FallingItem {
  id: number;
  type: FallingItemType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  rotation: number;
  rotationSpeed: number;
  radius: number;
  fusePhase: number;
  basketId: number;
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
  shape: 'circle' | 'spark' | 'shell' | 'smoke' | 'star';
  rotation: number;
  rotationSpeed: number;
}

export interface GroundSplat {
  x: number;
  y: number;
  alpha: number;
  scale: number;
  kind: 'yolk' | 'scorch';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  strokeColor: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  targetX: number | null;
  facing: 1 | -1;
  runCycle: number;
  basketBounce: number;
  hurtTimer: number;
  happyTimer: number;
  eggsInBasketVisual: number;
  invulnerableTimer: number;
}

export interface LevelSummary {
  level: number;
  levelTitle: string;
  nextLevelTitle: string;
  nextSpeedMultiplier: number;
  eggsCaughtInLevel: number;
  eggsMissedInLevel: number;
  levelBonus: number;
  maxComboInLevel: number;
  perfectLevel: boolean;
}

export interface HudSnapshot {
  state: GameState;
  difficulty: DifficultyMode;
  score: number;
  bestScore: number;
  lives: number;
  maxLives: number;
  level: number;
  levelTitle: string;
  eggsInLevel: number;
  targetEggs: number;
  totalEggsCaught: number;
  combo: number;
  maxCombo: number;
  speedMultiplier: number;
  brokenEggsCounter: number;
  brokenEggsLimit: number | null;
  bombsDodged: number;
  levelSummary: LevelSummary | null;
  deathReason: 'bomb' | 'eggs' | null;
}
