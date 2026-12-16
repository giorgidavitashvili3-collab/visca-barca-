import React from 'react';
import { BarChart3, BookOpen, Play, Settings } from 'lucide-react';
import { LevelConfig } from '../game/levels';
import { calculateGoalPercentage, CareerStats } from '../game/statistics';

interface StartMenuProps {
  career: CareerStats;
  levelConfig: LevelConfig;
  onStartGame: () => void;
  onOpenStats: () => void;
  onOpenFacts: () => void;
  onOpenSettings: () => void;
}

export const StartMenu: React.FC<StartMenuProps> = ({
  career,
  levelConfig,
  onStartGame,
  onOpenStats,
  onOpenFacts,
  onOpenSettings,
}) => {
  const goalPct = calculateGoalPercentage(career.totalGoals, career.totalShots).toFixed(1);

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-4 sm:p-8 bg-[#050a18]/65 pointer-events-auto">
      <div className="w-full max-w-xl bg-[#09142c]/95 border border-white/15 rounded-2xl p-6 sm:p-9 shadow-2xl">
        {/* Blaugrana top accent bar */}
        <div className="flex h-1.5 w-full rounded-full overflow-hidden mb-7">
          <div className="flex-1 bg-[#004D98]" />
          <div className="flex-1 bg-[#A50044]" />
          <div className="w-16 bg-[#EDBB00]" />
        </div>

        <div className="text-center mb-7">
          <p className="text-xs font-medium tracking-wider text-[#EDBB00] mb-2">
            Blaugrana Night Stadium · Penalty Simulator
          </p>
          <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-white leading-none text-balance">
            GScoresG 3D
          </h1>
          <p className="mt-2.5 text-base sm:text-lg text-slate-300 font-medium">
            Ultimate Penalty Challenge
          </p>
        </div>

        {/* Career Snapshot (clean unboxed metadata with typographic separators) */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-300 border-y border-white/10 py-3 mb-7 tabular-nums">
          <span>
            <strong className="text-white font-semibold">{levelConfig.rankLabel}</strong>{' '}
            {levelConfig.title}
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>
            Career Goals <strong className="text-[#EDBB00] font-mono-num">{career.totalGoals}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>
            Accuracy <strong className="text-white font-mono-num">{goalPct}%</strong>
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>
            Best Streak <strong className="text-white font-mono-num">{career.bestStreak}</strong>
          </span>
        </div>

        {/* Primary CTA + Secondary Menu Actions */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={onStartGame}
            className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#A50044] via-[#8f003b] to-[#004D98] hover:brightness-110 active:scale-[0.99] transition-all text-white font-display text-2xl font-bold tracking-wide flex items-center justify-center gap-3 shadow-lg border border-white/20 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-5 h-5 fill-current" />
            Start Penalty Challenge
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenStats}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#101f40] hover:bg-[#172b57] border border-white/12 text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BarChart3 className="w-4 h-4 text-[#EDBB00]" />
              Statistics
            </button>

            <button
              type="button"
              onClick={onOpenFacts}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#101f40] hover:bg-[#172b57] border border-white/12 text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-[#60A5FA]" />
              Guide &amp; Facts
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#101f40] hover:bg-[#172b57] border border-white/12 text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Settings className="w-4 h-4 text-slate-300" />
              Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
