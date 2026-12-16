export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  target: number;
  metric: 'totalGoals' | 'bestStreak';
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_goal',
    title: 'First Goal',
    description: 'Score your very first penalty kick.',
    target: 1,
    metric: 'totalGoals',
  },
  {
    id: 'hat_trick',
    title: 'Hat-Trick',
    description: 'Score 3 consecutive penalties without missing.',
    target: 3,
    metric: 'bestStreak',
  },
  {
    id: 'perfect_ten',
    title: 'Perfect Ten',
    description: 'Score 10 consecutive penalties in a row.',
    target: 10,
    metric: 'bestStreak',
  },
  {
    id: 'penalty_master',
    title: 'Penalty Master',
    description: 'Reach 50 total career goals.',
    target: 50,
    metric: 'totalGoals',
  },
  {
    id: 'legendary_striker',
    title: 'Legendary Striker',
    description: 'Reach 100 total career goals.',
    target: 100,
    metric: 'totalGoals',
  },
];

export interface CareerStats {
  totalGoals: number;
  totalShots: number;
  totalSaves: number;
  totalMisses: number;
  currentStreak: number;
  bestStreak: number;
  bestSessionGoals: number;
  unlockedAchievements: string[];
  lastUpdatedAt: string | null;
}

export interface SessionStats {
  goals: number;
  shots: number;
  saves: number;
  misses: number;
  currentStreak: number;
  bestSessionStreak: number;
}

export type ShotOutcomeType = 'goal' | 'saved' | 'post' | 'miss';

export const STATS_STORAGE_KEY = 'gscoresg_3d_career_stats_v1';

export const EMPTY_CAREER_STATS: CareerStats = {
  totalGoals: 0,
  totalShots: 0,
  totalSaves: 0,
  totalMisses: 0,
  currentStreak: 0,
  bestStreak: 0,
  bestSessionGoals: 0,
  unlockedAchievements: [],
  lastUpdatedAt: null,
};

export const EMPTY_SESSION_STATS: SessionStats = {
  goals: 0,
  shots: 0,
  saves: 0,
  misses: 0,
  currentStreak: 0,
  bestSessionStreak: 0,
};

export function calculateGoalPercentage(goals: number, shots: number): number {
  if (shots <= 0) return 0;
  return (goals / shots) * 100;
}

export function loadCareerStats(): CareerStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return { ...EMPTY_CAREER_STATS };
    const parsed = JSON.parse(raw) as Partial<CareerStats>;
    return {
      totalGoals: Number(parsed.totalGoals) || 0,
      totalShots: Number(parsed.totalShots) || 0,
      totalSaves: Number(parsed.totalSaves) || 0,
      totalMisses: Number(parsed.totalMisses) || 0,
      currentStreak: Number(parsed.currentStreak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      bestSessionGoals: Number(parsed.bestSessionGoals) || 0,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      lastUpdatedAt: typeof parsed.lastUpdatedAt === 'string' ? parsed.lastUpdatedAt : null,
    };
  } catch {
    return { ...EMPTY_CAREER_STATS };
  }
}

export function saveCareerStats(stats: CareerStats): void {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetCareerStats(): CareerStats {
  const fresh: CareerStats = { ...EMPTY_CAREER_STATS, unlockedAchievements: [] };
  saveCareerStats(fresh);
  return fresh;
}

export function recordShotInStats(
  career: CareerStats,
  session: SessionStats,
  outcome: ShotOutcomeType
): {
  career: CareerStats;
  session: SessionStats;
  newlyUnlocked: AchievementDef[];
} {
  const isGoal = outcome === 'goal';
  const isSave = outcome === 'saved';
  const isMiss = outcome === 'miss' || outcome === 'post';

  const nextSessionStreak = isGoal ? session.currentStreak + 1 : 0;
  const nextSession: SessionStats = {
    goals: session.goals + (isGoal ? 1 : 0),
    shots: session.shots + 1,
    saves: session.saves + (isSave ? 1 : 0),
    misses: session.misses + (isMiss ? 1 : 0),
    currentStreak: nextSessionStreak,
    bestSessionStreak: Math.max(session.bestSessionStreak, nextSessionStreak),
  };

  const nextCareerStreak = isGoal ? career.currentStreak + 1 : 0;
  const nextBestStreak = Math.max(career.bestStreak, nextCareerStreak);
  const nextTotalGoals = career.totalGoals + (isGoal ? 1 : 0);

  const newlyUnlocked: AchievementDef[] = [];
  const nextUnlocked = [...career.unlockedAchievements];

  for (const ach of ACHIEVEMENTS) {
    if (nextUnlocked.includes(ach.id)) continue;
    const value = ach.metric === 'totalGoals' ? nextTotalGoals : nextBestStreak;
    if (value >= ach.target) {
      nextUnlocked.push(ach.id);
      newlyUnlocked.push(ach);
    }
  }

  const nextCareer: CareerStats = {
    totalGoals: nextTotalGoals,
    totalShots: career.totalShots + 1,
    totalSaves: career.totalSaves + (isSave ? 1 : 0),
    totalMisses: career.totalMisses + (isMiss ? 1 : 0),
    currentStreak: nextCareerStreak,
    bestStreak: nextBestStreak,
    bestSessionGoals: Math.max(career.bestSessionGoals, nextSession.goals),
    unlockedAchievements: nextUnlocked,
    lastUpdatedAt: new Date().toISOString(),
  };

  saveCareerStats(nextCareer);
  return { career: nextCareer, session: nextSession, newlyUnlocked };
}
