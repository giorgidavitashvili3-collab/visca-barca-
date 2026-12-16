export interface LevelConfig {
  level: number;
  title: string;
  rankLabel: string;
  goalsRequiredForLevel: number;
  nextLevelGoals: number;
  reactionDelayMs: number; // Delay after kick before keeper commits
  diveSpeed: number; // m/s lateral & vertical dive speed
  reachScale: number; // Multiplier on arm/glove reach
  anticipation: number; // 0..1 reading of aim & curve
  predictionError: number; // meters of estimation error at goal line
  centerCoverageBias: number; // Tendency to hold ground on central shots
}

const LEVEL_TITLES = [
  'Beginner Goalkeeper',
  'Amateur Goalkeeper',
  'Semi-Pro Goalkeeper',
  'Elite Goalkeeper',
  'Professional Goalkeeper',
  'World-Class Keeper',
];

export function getLevelFromGoals(totalGoals: number): number {
  return Math.floor(Math.max(0, totalGoals) / 10) + 1;
}

export function getLevelConfig(totalGoals: number): LevelConfig {
  const level = getLevelFromGoals(totalGoals);
  const idx = level - 1;
  const goalsRequiredForLevel = idx * 10;
  const nextLevelGoals = level * 10;

  // Smooth asymptotic progression for Level 6+ Endless Mastery so it stays fair & winnable
  const difficultyFactor = 1 - Math.exp(-idx * 0.34);

  const title =
    idx < LEVEL_TITLES.length
      ? LEVEL_TITLES[idx]
      : `Endless Mastery Tier ${level - 5}`;

  const rankLabel = `Level ${level}`;

  // Reaction delay drops from ~290ms (Level 1) down to ~115ms (high endless levels)
  const reactionDelayMs = Math.round(290 - difficultyFactor * 175);

  // Dive speed scales from 5.0 m/s up to 8.4 m/s (human athletic limit)
  const diveSpeed = 5.0 + difficultyFactor * 3.4;

  // Reach scale goes from 0.88 to 1.06
  const reachScale = 0.88 + difficultyFactor * 0.18;

  // Anticipation (curve/habit reading) scales from 0.10 to 0.78
  const anticipation = 0.1 + difficultyFactor * 0.68;

  // Prediction error shrinks from 0.62m down to 0.14m
  const predictionError = 0.62 - difficultyFactor * 0.48;

  // Center coverage rises modestly so players are rewarded for corners
  const centerCoverageBias = 0.25 + difficultyFactor * 0.55;

  return {
    level,
    title,
    rankLabel,
    goalsRequiredForLevel,
    nextLevelGoals,
    reactionDelayMs,
    diveSpeed,
    reachScale,
    anticipation,
    predictionError,
    centerCoverageBias,
  };
}
