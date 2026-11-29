import {
  BASKET_ROW_Y,
  DIFFICULTIES,
  GROUND_Y,
  LOGICAL_WIDTH,
  OVERHEAD_BASKET_POSITIONS,
  PLAY_MAX_X,
  PLAY_MIN_X,
  getLevelConfig,
} from './levels';
import { RenderContextState } from './renderer';
import { sound } from './sound';
import {
  DifficultyMode,
  FallingItem,
  FallingItemType,
  FloatingText,
  GameState,
  GroundSplat,
  HudSnapshot,
  LevelConfig,
  LevelSummary,
  OverheadBasket,
  Particle,
  PlayerState,
} from './types';

const BEST_SCORE_KEY = 'pioggia_di_uova_best_score_v1';

export class EggCatchEngine {
  private state: GameState = 'TITLE_MENU';
  private difficulty: DifficultyMode = 'classica';
  private level = 1;
  private levelConfig: LevelConfig = getLevelConfig(1, 'classica');

  private score = 0;
  private bestScore = 0;
  private lives = 3;
  private maxLives = 3;

  private eggsInLevel = 0;
  private eggsMissedInLevel = 0;
  private totalEggsCaught = 0;
  private combo = 0;
  private maxCombo = 0;
  private maxComboInLevel = 0;
  private brokenEggsCounter = 0;
  private bombsDodged = 0;
  private levelSummary: LevelSummary | null = null;
  private deathReason: 'bomb' | 'eggs' | null = null;

  private baskets: OverheadBasket[] = [];
  private items: FallingItem[] = [];
  private particles: Particle[] = [];
  private splats: GroundSplat[] = [];
  private floatingTexts: FloatingText[] = [];
  private player: PlayerState;

  private nextItemId = 1;
  private spawnTimerMs = 550;
  private lastBasketId = -1;
  private time = 0;

  private shakeTimer = 0;
  private shakeIntensity = 0;
  private damageFlash = 0;

  private keys = {
    left: false,
    right: false,
  };

  private onHudChange: (snapshot: HudSnapshot) => void;

  constructor(onHudChange: (snapshot: HudSnapshot) => void) {
    this.onHudChange = onHudChange;
    this.bestScore = this.loadBestScore();
    this.player = this.createInitialPlayer();
    this.baskets = this.createInitialBaskets();
  }

  private loadBestScore(): number {
    try {
      const raw = localStorage.getItem(BEST_SCORE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(value: number): void {
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(value));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  private createInitialPlayer(): PlayerState {
    return {
      x: LOGICAL_WIDTH / 2,
      y: GROUND_Y,
      vx: 0,
      targetX: null,
      facing: 1,
      runCycle: 0,
      basketBounce: 0,
      hurtTimer: 0,
      happyTimer: 0,
      eggsInBasketVisual: 0,
      invulnerableTimer: 0,
    };
  }

  private createInitialBaskets(): OverheadBasket[] {
    return OVERHEAD_BASKET_POSITIONS.map((x, idx) => ({
      id: idx,
      x,
      y: BASKET_ROW_Y,
      swayPhase: idx * 1.15,
      telegraphTimer: 0,
      telegraphDuration: 0.32,
      pendingType: null,
      recoil: 0,
    }));
  }

  public getState(): GameState {
    return this.state;
  }

  public setDifficulty(mode: DifficultyMode): void {
    this.difficulty = mode;
    this.levelConfig = getLevelConfig(this.level, this.difficulty);
    this.emitHud();
  }

  public setKey(dir: 'left' | 'right', pressed: boolean): void {
    this.keys[dir] = pressed;
    if (pressed) {
      // Keyboard overrides pointer target immediately
      this.player.targetX = null;
    }
  }

  public setPointerTargetX(logicalX: number | null): void {
    if (logicalX === null) {
      this.player.targetX = null;
      return;
    }
    this.player.targetX = Math.max(PLAY_MIN_X, Math.min(PLAY_MAX_X, logicalX));
  }

  public startNewGame(difficulty?: DifficultyMode): void {
    sound.unlock();
    if (difficulty) {
      this.difficulty = difficulty;
    }
    const diff = DIFFICULTIES[this.difficulty];
    this.level = 1;
    this.levelConfig = getLevelConfig(1, this.difficulty);
    this.score = 0;
    this.lives = diff.startingLives;
    this.maxLives = diff.startingLives;
    this.eggsInLevel = 0;
    this.eggsMissedInLevel = 0;
    this.totalEggsCaught = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.maxComboInLevel = 0;
    this.brokenEggsCounter = 0;
    this.bombsDodged = 0;
    this.levelSummary = null;
    this.deathReason = null;

    this.items = [];
    this.particles = [];
    this.splats = [];
    this.floatingTexts = [];
    this.baskets = this.createInitialBaskets();
    this.player = this.createInitialPlayer();
    this.spawnTimerMs = 450;
    this.lastBasketId = -1;
    this.shakeTimer = 0;
    this.damageFlash = 0;
    this.state = 'PLAYING';
    this.emitHud();
  }

  public startNextLevel(): void {
    if (this.state !== 'LEVEL_COMPLETE') return;
    sound.unlock();
    this.level += 1;
    this.levelConfig = getLevelConfig(this.level, this.difficulty);
    this.eggsInLevel = 0;
    this.eggsMissedInLevel = 0;
    this.maxComboInLevel = 0;
    this.brokenEggsCounter = 0;
    this.levelSummary = null;

    this.items = [];
    this.splats = [];
    this.floatingTexts = [];
    this.baskets = this.createInitialBaskets();
    this.player.eggsInBasketVisual = 0;
    this.player.hurtTimer = 0;
    this.player.happyTimer = 0;
    this.player.invulnerableTimer = 0;
    this.spawnTimerMs = 520;
    this.state = 'PLAYING';
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.keys.left = false;
      this.keys.right = false;
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.emitHud();
    }
  }

  public returnToMenu(): void {
    this.state = 'TITLE_MENU';
    this.items = [];
    this.particles = [];
    this.splats = [];
    this.floatingTexts = [];
    this.levelSummary = null;
    this.baskets = this.createInitialBaskets();
    this.player = this.createInitialPlayer();
    this.emitHud();
  }

  public update(dtSeconds: number): void {
    // Clamp delta to avoid tunneling after tab switches
    const dt = Math.min(0.05, Math.max(0.001, dtSeconds));
    this.time += dt;

    if (this.state === 'PAUSED') {
      return;
    }

    // Even in TITLE_MENU / LEVEL_COMPLETE / GAME_OVER, keep gentle ambient motion
    if (this.state !== 'PLAYING') {
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      if (this.state === 'TITLE_MENU') {
        // Gentle idle walk showcase in background
        const target = LOGICAL_WIDTH / 2 + Math.sin(this.time * 0.65) * 155;
        const dx = target - this.player.x;
        this.player.vx = dx * 2.2;
        this.player.x += this.player.vx * dt;
        this.player.runCycle += Math.abs(this.player.vx) * dt * 0.04;
      }
      return;
    }

    // Decay camera shake & flash
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);
    }

    // 1. Update player movement & animations
    this.updatePlayer(dt);

    // 2. Update spawning & basket telegraphs
    this.updateSpawning(dt);
    this.updateBaskets(dt);

    // 3. Update falling items & collisions
    this.updateItems(dt);

    // 4. Update particles, ground splats & floating popups
    this.updateParticles(dt);
    this.updateSplats(dt);
    this.updateFloatingTexts(dt);
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    const maxSpeed = 680 + Math.min(200, (this.level - 1) * 22);
    const accel = 4600;
    const friction = 3900;

    let moveDir = 0;
    if (this.keys.left) moveDir -= 1;
    if (this.keys.right) moveDir += 1;

    if (moveDir !== 0) {
      p.vx += moveDir * accel * dt;
      if (Math.abs(p.vx) > maxSpeed) {
        p.vx = Math.sign(p.vx) * maxSpeed;
      }
      p.facing = moveDir > 0 ? 1 : -1;
    } else if (p.targetX !== null) {
      const diff = p.targetX - p.x;
      if (Math.abs(diff) > 3) {
        const desiredVx = Math.max(-maxSpeed * 1.25, Math.min(maxSpeed * 1.25, diff * 16));
        p.vx += (desiredVx - p.vx) * Math.min(1, dt * 22);
        p.facing = diff > 0 ? 1 : -1;
      } else {
        p.vx *= 0.65;
      }
    } else {
      // Smooth deceleration
      if (Math.abs(p.vx) <= friction * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * friction * dt;
      }
    }

    p.x += p.vx * dt;
    if (p.x < PLAY_MIN_X) {
      p.x = PLAY_MIN_X;
      p.vx = 0;
    } else if (p.x > PLAY_MAX_X) {
      p.x = PLAY_MAX_X;
      p.vx = 0;
    }

    if (Math.abs(p.vx) > 25) {
      p.runCycle += Math.abs(p.vx) * dt * 0.038;
      // Occasional subtle boot dust puff when running fast
      if (Math.abs(p.vx) > 320 && Math.random() < dt * 11) {
        this.particles.push({
          x: p.x - Math.sign(p.vx) * 26,
          y: GROUND_Y + 4,
          vx: -Math.sign(p.vx) * (28 + Math.random() * 48),
          vy: -24 - Math.random() * 42,
          size: 5.5 + Math.random() * 5,
          color: 'rgba(216, 186, 140, 0.72)',
          alpha: 0.55,
          life: 0.34,
          maxLife: 0.34,
          gravity: 60,
          shape: 'smoke',
          rotation: 0,
          rotationSpeed: 0,
        });
      }
    }

    // Decay animation timers
    if (p.basketBounce > 0) {
      p.basketBounce = Math.max(0, p.basketBounce - dt * 5.2);
    }
    if (p.hurtTimer > 0) {
      p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    }
    if (p.happyTimer > 0) {
      p.happyTimer = Math.max(0, p.happyTimer - dt);
    }
    if (p.invulnerableTimer > 0) {
      p.invulnerableTimer = Math.max(0, p.invulnerableTimer - dt);
    }
  }

  private updateSpawning(dt: number): void {
    this.spawnTimerMs -= dt * 1000;
    if (this.spawnTimerMs > 0) return;

    // Slight intra-level acceleration as player nears target eggs
    const progress = this.eggsInLevel / Math.max(1, this.levelConfig.targetEggs);
    const dynamicFactor = 1 - progress * 0.14;
    const jitter = 0.85 + Math.random() * 0.3;
    this.spawnTimerMs = Math.max(
      300,
      this.levelConfig.spawnIntervalMs * dynamicFactor * jitter
    );

    this.triggerBasketDrop();

    // Higher levels can occasionally drop from a second basket simultaneously
    if (Math.random() < this.levelConfig.doubleDropChance) {
      this.triggerBasketDrop(true);
    }
  }

  private triggerBasketDrop(isSecondary = false): void {
    const freeBaskets = this.baskets.filter((b) => b.telegraphTimer <= 0);
    if (freeBaskets.length === 0) return;

    // Avoid repeating the same basket twice in a row when possible
    let candidates = freeBaskets.filter((b) => b.id !== this.lastBasketId);
    if (candidates.length === 0) candidates = freeBaskets;

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastBasketId = chosen.id;

    // Decide what item drops
    let type: FallingItemType;
    const roll = Math.random();

    // Prevent impossible double-bomb walls right next to each other
    const activeBombs = this.items.filter((i) => i.type === 'bomb').length;
    const bombAllowed = !isSecondary || activeBombs < 2;

    if (bombAllowed && roll < this.levelConfig.bombChance) {
      type = 'bomb';
    } else if (
      this.lives < this.maxLives &&
      this.level >= 2 &&
      Math.random() < 0.055
    ) {
      type = 'heart_egg';
    } else if (roll < this.levelConfig.bombChance + this.levelConfig.goldenChance) {
      type = 'golden_egg';
    } else {
      type = Math.random() < 0.48 ? 'speckled_egg' : 'egg';
    }

    // Telegraph duration tightens slightly with level speed
    const telegraph = Math.max(0.2, 0.36 - (this.level - 1) * 0.015);
    chosen.telegraphDuration = telegraph;
    chosen.telegraphTimer = telegraph;
    chosen.pendingType = type;

    // Tiny straw puff from shaking basket
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: chosen.x + (Math.random() - 0.5) * 44,
        y: chosen.y + 18,
        vx: (Math.random() - 0.5) * 40,
        vy: 15 + Math.random() * 25,
        size: 3 + Math.random() * 2,
        color: '#E5BE62',
        alpha: 0.85,
        life: 0.45,
        maxLife: 0.45,
        gravity: 90,
        shape: 'spark',
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() - 0.5) * 6,
      });
    }
  }

  private updateBaskets(dt: number): void {
    for (const basket of this.baskets) {
      if (basket.recoil > 0) {
        basket.recoil = Math.max(0, basket.recoil - dt * 5);
      }

      if (basket.telegraphTimer > 0) {
        basket.telegraphTimer -= dt;
        if (basket.telegraphTimer <= 0 && basket.pendingType) {
          this.releaseItemFromBasket(basket, basket.pendingType);
          basket.pendingType = null;
          basket.telegraphTimer = 0;
          basket.recoil = 1;
        }
      }
    }
  }

  private releaseItemFromBasket(
    basket: OverheadBasket,
    type: FallingItemType
  ): void {
    const cfg = this.levelConfig;
    const progressBoost =
      1 + (this.eggsInLevel / Math.max(1, cfg.targetEggs)) * 0.12;
    const baseVy =
      (cfg.fallSpeedMin + Math.random() * (cfg.fallSpeedMax - cfg.fallSpeedMin)) *
      progressBoost;

    // Golden eggs fall slightly brisker for exciting chases!
    const speedAdj =
      type === 'golden_egg' ? 1.15 : type === 'bomb' ? 1.04 : 1.0;

    this.items.push({
      id: this.nextItemId++,
      type,
      x: basket.x + (Math.random() - 0.5) * 16,
      y: basket.y + 34,
      vx: (Math.random() - 0.5) * 18,
      vy: baseVy * speedAdj,
      gravity: 195 + (this.level - 1) * 28,
      rotation: (Math.random() - 0.5) * 0.35,
      rotationSpeed: (Math.random() - 0.5) * 1.5,
      radius: type === 'bomb' ? 32 : 29,
      fusePhase: Math.random() * Math.PI * 2,
      basketId: basket.id,
    });
  }

  private updateItems(dt: number): void {
    // Scaled for 1.52x character & wide wicker basket
    const basketCatchY = this.player.y - 102;
    const basketHalfWidth = 84;

    let hudDirty = false;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.vy += item.gravity * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.rotation += item.rotationSpeed * dt;

      // Keep within barn corridor
      if (item.x < PLAY_MIN_X - 18) {
        item.x = PLAY_MIN_X - 18;
        item.vx = Math.abs(item.vx);
      } else if (item.x > PLAY_MAX_X + 18) {
        item.x = PLAY_MAX_X + 18;
        item.vx = -Math.abs(item.vx);
      }

      // Live fuse sparks trailing behind falling bombs (1.52x scale offset)
      if (item.type === 'bomb' && Math.random() < dt * 28) {
        this.particles.push({
          x: item.x + 22,
          y: item.y - 52,
          vx: (Math.random() - 0.5) * 105,
          vy: -48 - Math.random() * 68,
          size: 3.5 + Math.random() * 3,
          color: Math.random() < 0.5 ? '#FEF08A' : '#FB923C',
          alpha: 1,
          life: 0.25 + Math.random() * 0.16,
          maxLife: 0.41,
          gravity: 240,
          shape: 'spark',
          rotation: Math.random() * Math.PI,
          rotationSpeed: 8,
        });
      }

      // Check collision with the vecchietta's wicker basket opening
      const withinX =
        Math.abs(item.x - this.player.x) <=
        basketHalfWidth + (item.type === 'bomb' ? 2 : 14);
      const withinY =
        item.y + item.radius * 0.65 >= basketCatchY - 18 &&
        item.y - item.radius * 0.5 <= basketCatchY + 38;

      if (withinX && withinY) {
        this.items.splice(i, 1);
        this.handleCatch(item);
        hudDirty = true;
        if (this.state !== 'PLAYING') {
          this.emitHud();
          return;
        }
        continue;
      }

      // Check ground impact
      if (item.y + item.radius >= GROUND_Y + 6) {
        this.items.splice(i, 1);
        this.handleGroundHit(item);
        hudDirty = true;
        if (this.state !== 'PLAYING') {
          this.emitHud();
          return;
        }
      }
    }

    if (hudDirty) {
      this.emitHud();
    }
  }

  private handleCatch(item: FallingItem): void {
    const px = this.player.x;
    const py = this.player.y - 118;

    if (item.type === 'bomb') {
      // Catching a bomb costs 1 life!
      this.combo = 0;
      this.player.basketBounce = 1;
      this.player.hurtTimer = 1.15;
      this.player.invulnerableTimer = 1.15;
      this.shakeTimer = 0.38;
      this.shakeIntensity = 13;
      this.damageFlash = 1;
      this.spawnExplosionParticles(item.x, py);
      sound.playBombExplode();

      this.lives = Math.max(0, this.lives - 1);
      this.floatingTexts.push({
        x: px,
        y: py - 34,
        vy: -78,
        text: '-1 VITA!',
        color: '#FCA5A5',
        strokeColor: '#7F1D1D',
        life: 1.05,
        maxLife: 1.05,
        scale: 1.18,
      });

      if (this.lives <= 0) {
        this.triggerGameOver('bomb');
      }
      return;
    }

    // Egg caught!
    this.player.basketBounce = 1;
    this.player.happyTimer = 0.42;
    this.player.eggsInBasketVisual = Math.min(5, this.player.eggsInBasketVisual + 1);

    this.combo += 1;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    if (this.combo > this.maxComboInLevel) this.maxComboInLevel = this.combo;

    const comboMultiplier = 1 + Math.min(4, Math.floor(this.combo / 5));

    if (item.type === 'heart_egg') {
      const gainedLife = this.lives < this.maxLives;
      if (gainedLife) {
        this.lives += 1;
      }
      const pts = 30 * comboMultiplier;
      this.addScore(pts);
      this.eggsInLevel += 1;
      this.totalEggsCaught += 1;
      sound.playHeartCatch();
      this.spawnCatchParticles(item.x, py, '#FB7185', 14);
      this.floatingTexts.push({
        x: px,
        y: py - 24,
        vy: -72,
        text: gainedLife ? '+1 VITA!' : `+${pts}`,
        color: '#FECDD3',
        strokeColor: '#881337',
        life: 1.0,
        maxLife: 1.0,
        scale: 1.15,
      });
    } else if (item.type === 'golden_egg') {
      const pts = 50 * comboMultiplier;
      this.addScore(pts);
      this.eggsInLevel += 2;
      this.totalEggsCaught += 1;
      sound.playGoldenCatch();
      this.spawnCatchParticles(item.x, py, '#FBBF24', 18);
      this.floatingTexts.push({
        x: px,
        y: py - 26,
        vy: -76,
        text: `+${pts} ORO!`,
        color: '#FDE68A',
        strokeColor: '#78350F',
        life: 1.0,
        maxLife: 1.0,
        scale: 1.16,
      });
    } else {
      const pts = 10 * comboMultiplier;
      this.addScore(pts);
      this.eggsInLevel += 1;
      this.totalEggsCaught += 1;
      sound.playCatch(this.combo);
      this.spawnCatchParticles(item.x, py, '#FFF3D6', 9);
      this.floatingTexts.push({
        x: px,
        y: py - 20,
        vy: -64,
        text: comboMultiplier > 1 ? `+${pts} x${comboMultiplier}` : `+${pts}`,
        color: '#FFFBEB',
        strokeColor: '#451A03',
        life: 0.78,
        maxLife: 0.78,
        scale: comboMultiplier > 1 ? 1.06 : 0.96,
      });
    }

    // Check if level target reached!
    if (this.eggsInLevel >= this.levelConfig.targetEggs) {
      this.completeLevel();
    }
  }

  private handleGroundHit(item: FallingItem): void {
    const gx = item.x;
    const gy = GROUND_Y + 6;

    if (item.type === 'bomb') {
      // Bomb safely dodged! Fizzles harmlessly on the grass
      this.bombsDodged += 1;
      sound.playBombFizzle();
      this.splats.push({ x: gx, y: gy, alpha: 0.65, scale: 0.85, kind: 'scorch' });
      for (let i = 0; i < 8; i++) {
        this.particles.push({
          x: gx,
          y: gy - 4,
          vx: (Math.random() - 0.5) * 90,
          vy: -30 - Math.random() * 65,
          size: 6 + Math.random() * 7,
          color: '#78716C',
          alpha: 0.7,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          gravity: -25,
          shape: 'smoke',
          rotation: 0,
          rotationSpeed: 0,
        });
      }
      // Small dodge bonus if boy stayed reasonably close and moved out of the way
      if (Math.abs(gx - this.player.x) < 190) {
        this.addScore(5);
        this.floatingTexts.push({
          x: gx,
          y: gy - 32,
          vy: -45,
          text: '+5 Schivata',
          color: '#E7E5E4',
          strokeColor: '#292524',
          life: 0.75,
          maxLife: 0.75,
          scale: 0.84,
        });
      }
      return;
    }

    // Regular/golden egg shattered on the ground
    sound.playEggBreak();
    this.combo = 0;
    this.eggsMissedInLevel += 1;

    this.splats.push({
      x: gx,
      y: gy,
      alpha: 0.95,
      scale: 0.9 + Math.random() * 0.25,
      kind: 'yolk',
    });
    if (this.splats.length > 10) {
      this.splats.shift();
    }

    // Shell shards + yolk droplets
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: gx,
        y: gy - 4,
        vx: (Math.random() - 0.5) * 180,
        vy: -70 - Math.random() * 120,
        size: 4 + Math.random() * 3.5,
        color: i < 4 ? '#FFF8EB' : '#F59E0B',
        alpha: 1,
        life: 0.5 + Math.random() * 0.2,
        maxLife: 0.7,
        gravity: 480,
        shape: i < 4 ? 'shell' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 12,
      });
    }

    // Check difficulty rule for broken eggs
    const limit = DIFFICULTIES[this.difficulty].brokenEggsPerLife;
    if (limit !== null && item.type !== 'heart_egg') {
      this.brokenEggsCounter += 1;
      if (this.brokenEggsCounter >= limit) {
        this.brokenEggsCounter = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.shakeTimer = 0.22;
        this.shakeIntensity = 7;
        this.damageFlash = 0.65;
        this.floatingTexts.push({
          x: gx,
          y: gy - 36,
          vy: -60,
          text: 'Troppi gusci rotti · -1 Vita',
          color: '#FDE68A',
          strokeColor: '#7C2D12',
          life: 1.15,
          maxLife: 1.15,
          scale: 0.92,
        });
        if (this.lives <= 0) {
          this.triggerGameOver('eggs');
        }
      }
    }
  }

  private completeLevel(): void {
    const perfectLevel = this.eggsMissedInLevel === 0;
    const levelBonus = this.level * 100 + (perfectLevel ? 150 : 0);
    this.addScore(levelBonus);

    const nextCfg = getLevelConfig(this.level + 1, this.difficulty);
    this.levelSummary = {
      level: this.level,
      levelTitle: this.levelConfig.title,
      nextLevelTitle: nextCfg.title,
      nextSpeedMultiplier: nextCfg.speedMultiplier,
      eggsCaughtInLevel: this.eggsInLevel,
      eggsMissedInLevel: this.eggsMissedInLevel,
      levelBonus,
      maxComboInLevel: this.maxComboInLevel,
      perfectLevel,
    };

    // Celebratory star burst
    for (let i = 0; i < 28; i++) {
      this.particles.push({
        x: this.player.x + (Math.random() - 0.5) * 260,
        y: this.player.y - 120 + (Math.random() - 0.5) * 120,
        vx: (Math.random() - 0.5) * 260,
        vy: -140 - Math.random() * 200,
        size: 5 + Math.random() * 5,
        color: i % 2 === 0 ? '#FBBF24' : '#FEF3C7',
        alpha: 1,
        life: 0.9 + Math.random() * 0.45,
        maxLife: 1.35,
        gravity: 340,
        shape: 'star',
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() - 0.5) * 10,
      });
    }

    this.items = [];
    this.state = 'LEVEL_COMPLETE';
    sound.playLevelUp();
    this.emitHud();
  }

  private triggerGameOver(reason: 'bomb' | 'eggs'): void {
    this.deathReason = reason;
    this.state = 'GAME_OVER';
    sound.playGameOver();
    this.emitHud();
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.saveBestScore(this.bestScore);
    }
  }

  private spawnCatchParticles(
    x: number,
    y: number,
    color: string,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI + Math.random() * Math.PI;
      const spd = 70 + Math.random() * 145;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 3.5 + Math.random() * 4,
        color,
        alpha: 1,
        life: 0.42 + Math.random() * 0.25,
        maxLife: 0.67,
        gravity: 360,
        shape: i % 2 === 0 ? 'star' : 'circle',
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() - 0.5) * 9,
      });
    }
  }

  private spawnExplosionParticles(x: number, y: number): void {
    // Fiery core & sparks
    for (let i = 0; i < 26; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 280;
      const palette = ['#FEF08A', '#F97316', '#EF4444', '#292524'];
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 5 + Math.random() * 8,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        gravity: 310,
        shape: i % 3 === 0 ? 'spark' : 'circle',
        rotation: ang,
        rotationSpeed: (Math.random() - 0.5) * 10,
      });
    }

    // Billowing dark smoke puffs
    for (let i = 0; i < 12; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 90;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 70,
        size: 14 + Math.random() * 14,
        color: i % 2 === 0 ? '#44403C' : '#292524',
        alpha: 0.8,
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1.0,
        gravity: -40,
        shape: 'smoke',
        rotation: 0,
        rotationSpeed: 0,
      });
    }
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
      p.rotation += p.rotationSpeed * dt;
      p.alpha = p.life / p.maxLife;
      if (p.shape === 'smoke') {
        p.size += dt * 16;
      }
    }
  }

  private updateSplats(dt: number): void {
    for (let i = this.splats.length - 1; i >= 0; i--) {
      const s = this.splats[i];
      s.alpha -= dt * 0.14;
      if (s.alpha <= 0.02) {
        this.splats.splice(i, 1);
      }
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
      ft.vy *= 0.94;
    }
  }

  public getRenderState(): RenderContextState {
    const shakeMag =
      this.shakeTimer > 0 ? this.shakeIntensity * (this.shakeTimer / 0.38) : 0;
    const shakeX = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeY = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;

    return {
      backdrop: this.levelConfig.backdrop,
      baskets: this.baskets,
      items: this.items,
      player: this.player,
      particles: this.particles,
      splats: this.splats,
      floatingTexts: this.floatingTexts,
      shakeX,
      shakeY,
      damageFlash: this.damageFlash,
      time: this.time,
      showDangerHint: this.level === 1 && this.totalEggsCaught < 3,
    };
  }

  public getHudSnapshot(): HudSnapshot {
    return {
      state: this.state,
      difficulty: this.difficulty,
      score: this.score,
      bestScore: this.bestScore,
      lives: this.lives,
      maxLives: this.maxLives,
      level: this.level,
      levelTitle: this.levelConfig.title,
      eggsInLevel: this.eggsInLevel,
      targetEggs: this.levelConfig.targetEggs,
      totalEggsCaught: this.totalEggsCaught,
      combo: this.combo,
      maxCombo: this.maxCombo,
      speedMultiplier: this.levelConfig.speedMultiplier,
      brokenEggsCounter: this.brokenEggsCounter,
      brokenEggsLimit: DIFFICULTIES[this.difficulty].brokenEggsPerLife,
      bombsDodged: this.bombsDodged,
      levelSummary: this.levelSummary,
      deathReason: this.deathReason,
    };
  }

  private emitHud(): void {
    this.onHudChange(this.getHudSnapshot());
  }
}
