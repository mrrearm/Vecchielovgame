import { DifficultyConfig, DifficultyMode, LevelConfig } from './types';
import morningPortraitUrl from '../assets/images/farmyard_morning_portrait_1795911511205.jpg';
import sunsetPortraitUrl from '../assets/images/farmyard_sunset_portrait_1795911511830.jpg';

// Tall 9:16 portrait logical stage for maximum visual presence
export const LOGICAL_WIDTH = 720;
export const LOGICAL_HEIGHT = 1280;

// Playable corridor cleanly bounded inside the painted wooden barn side posts
export const PLAY_MIN_X = 116;
export const PLAY_MAX_X = 604;
export const GROUND_Y = 1192;

// Aligned directly under the painted wooden barn crossbeam in the 9:16 artwork
export const BEAM_HOOK_Y = 172;
export const BASKET_ROW_Y = 244;

// 4 large, well-spaced hanging wicker baskets
export const OVERHEAD_BASKET_POSITIONS = [148, 289, 431, 572];

export const BACKDROP_PATHS = {
  morning: morningPortraitUrl,
  sunset: sunsetPortraitUrl,
} as const;

export const DIFFICULTIES: Record<DifficultyMode, DifficultyConfig> = {
  solo_bombe: {
    id: 'solo_bombe',
    label: 'Solo Bombe',
    shortDesc: 'Solo le bombe tolgono vite',
    speedScale: 0.92,
    brokenEggsPerLife: null,
    bombBonusChance: 0,
    startingLives: 3,
  },
  classica: {
    id: 'classica',
    label: 'Classica',
    shortDesc: 'Bombe -1 vita · 4 uova rotte -1 vita',
    speedScale: 1.0,
    brokenEggsPerLife: 4,
    bombBonusChance: 0.02,
    startingLives: 3,
  },
  esperto: {
    id: 'esperto',
    label: 'Esperto',
    shortDesc: 'Ritmo rapido · 2 uova rotte -1 vita',
    speedScale: 1.16,
    brokenEggsPerLife: 2,
    bombBonusChance: 0.05,
    startingLives: 3,
  },
};

const LEVEL_TITLES = [
  "Alba sull'Aia",
  'Risveglio del Pollaio',
  'Mattina Vivace',
  'Sole sul Fienile',
  'Tramonto Dorato',
  'Frenesia del Raccolto',
  'Vento della Sera',
  'Pioggia di Gusci',
  'Corsa al Fienile',
  'Leggenda della Fattoria',
];

export function getLevelConfig(
  level: number,
  difficulty: DifficultyMode
): LevelConfig {
  const diff = DIFFICULTIES[difficulty];
  const idx = Math.max(0, level - 1);

  const title =
    idx < LEVEL_TITLES.length
      ? LEVEL_TITLES[idx]
      : `Sfida Infinita ${level - LEVEL_TITLES.length}`;

  // Clear, perceptible acceleration on every level
  const baseMultiplier = 1 + idx * 0.16;
  const speedMultiplier = Number((baseMultiplier * diff.speedScale).toFixed(2));

  // Calibrated for the taller 9:16 vertical fall distance
  const fallSpeedMin = (275 + idx * 46) * diff.speedScale;
  const fallSpeedMax = (365 + idx * 58) * diff.speedScale;

  // Spawn interval tightens steadily as levels progress
  const rawInterval = (1120 * Math.pow(0.89, idx)) / diff.speedScale;
  const spawnIntervalMs = Math.max(360, Math.round(rawInterval));

  // Target eggs grow gradually per level
  const targetEggs = Math.min(40, 10 + idx * 3);

  // Bombs appear from Level 1 and increase steadily
  const bombChance = Math.min(
    0.37,
    0.18 + idx * 0.024 + diff.bombBonusChance
  );

  const goldenChance = Math.min(0.16, 0.1 + idx * 0.007);

  // Chance of two baskets dropping closely together on higher levels
  const doubleDropChance =
    level < 2 ? 0 : Math.min(0.42, (level - 1) * 0.065);

  let backdrop: LevelConfig['backdrop'] = 'morning';
  if (level >= 4 && level <= 6) {
    backdrop = 'sunset';
  } else if (level >= 7) {
    backdrop = level % 3 === 0 ? 'twilight' : 'sunset';
  }

  return {
    level,
    title,
    targetEggs,
    fallSpeedMin,
    fallSpeedMax,
    spawnIntervalMs,
    bombChance,
    goldenChance,
    doubleDropChance,
    speedMultiplier,
    backdrop,
  };
}
