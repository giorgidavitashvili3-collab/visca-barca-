import React from 'react';
import { Award, CheckCircle2, Lock, X } from 'lucide-react';
import { LevelConfig } from '../game/levels';
import {
  ACHIEVEMENTS,
  calculateGoalPercentage,
  CareerStats,
} from '../game/statistics';

interface StatisticsModalProps {
  career: CareerStats;
  levelConfig: LevelConfig;
  onClose: () => void;
}

export const StatisticsModal: React.FC<StatisticsModalProps> = ({
  career,
  levelConfig,
  onClose,
}) => {
  const goalPct = calculateGoalPercentage(career.totalGoals, career.totalShots).toFixed(1);
  const progressIntoLevel = career.totalGoals - levelConfig.goalsRequiredForLevel;
  const progressPct = Math.min(100, Math.max(0, (progressIntoLevel / 10) * 100));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050a18]/80 pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#09142c] border border-white/15 rounded-2xl p-6 sm:p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold text-[#EDBB00] mb-1">
              Gigi&apos;s In-Game Career Profile
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white leading-none">
              Statistics &amp; Achievements
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Statistics"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#101f40] hover:bg-[#172b57] border border-white/10 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Endless Level Progress */}
        <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-4 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <span className="font-display text-xl font-bold text-white">
                {levelConfig.rankLabel} · {levelConfig.title}
              </span>
            </div>
            <span className="font-mono-num text-xs text-slate-300">
              {progressIntoLevel} / 10 goals to Level {levelConfig.level + 1}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#004D98] via-[#A50044] to-[#EDBB00] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Lifetime Totals */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-7 tabular-nums">
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5">
            <div className="text-xs text-slate-400">Total Goals</div>
            <div className="font-mono-num text-2xl font-bold text-[#EDBB00] mt-0.5">
              {career.totalGoals}
            </div>
          </div>
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5">
            <div className="text-xs text-slate-400">Total Attempts</div>
            <div className="font-mono-num text-2xl font-bold text-white mt-0.5">
              {career.totalShots}
            </div>
          </div>
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5">
            <div className="text-xs text-slate-400">Goal Percentage</div>
            <div className="font-mono-num text-2xl font-bold text-emerald-400 mt-0.5">
              {goalPct}%
            </div>
          </div>
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5">
            <div className="text-xs text-slate-400">Best Streak</div>
            <div className="font-mono-num text-2xl font-bold text-white mt-0.5">
              {career.bestStreak}
            </div>
          </div>
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5">
            <div className="text-xs text-slate-400">Keeper Saves</div>
            <div className="font-mono-num text-2xl font-bold text-rose-300 mt-0.5">
              {career.totalSaves}
            </div>
          </div>
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5">
            <div className="text-xs text-slate-400">Best Session Goals</div>
            <div className="font-mono-num text-2xl font-bold text-slate-100 mt-0.5">
              {career.bestSessionGoals}
            </div>
          </div>
        </div>

        {/* Achievements */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-[#EDBB00]" />
            <h3 className="font-display text-xl font-bold text-white">
              Achievements ({career.unlockedAchievements.length} / {ACHIEVEMENTS.length})
            </h3>
          </div>

          <div className="space-y-2.5">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = career.unlockedAchievements.includes(ach.id);
              const currentValue =
                ach.metric === 'totalGoals' ? career.totalGoals : career.bestStreak;
              const pct = Math.min(100, Math.round((currentValue / ach.target) * 100));

              return (
                <div
                  key={ach.id}
                  className={`rounded-xl border p-3.5 flex items-center justify-between gap-4 ${
                    unlocked
                      ? 'bg-[#0e2045] border-[#EDBB00]/50'
                      : 'bg-[#0b1733] border-white/10 opacity-85'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 shrink-0">
                      {unlocked ? (
                        <CheckCircle2 className="w-5 h-5 text-[#EDBB00]" />
                      ) : (
                        <Lock className="w-5 h-5 text-slate-500" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">{ach.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{ach.description}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div
                      className={`font-mono-num text-xs font-bold ${
                        unlocked ? 'text-[#EDBB00]' : 'text-slate-400'
                      }`}
                    >
                      {unlocked ? 'Unlocked' : `${Math.min(currentValue, ach.target)} / ${ach.target}`}
                    </div>
                    {!unlocked && (
                      <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1.5">
                        <div
                          className="h-full bg-[#004D98]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
