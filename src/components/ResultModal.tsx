import React from 'react';
import { Home, RotateCcw, Trophy } from 'lucide-react';
import { LevelConfig } from '../game/levels';
import { calculateGoalPercentage, CareerStats, SessionStats } from '../game/statistics';

interface ResultModalProps {
  session: SessionStats;
  career: CareerStats;
  levelConfig: LevelConfig;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  session,
  career,
  levelConfig,
  onPlayAgain,
  onMainMenu,
}) => {
  const accuracy = calculateGoalPercentage(session.goals, session.shots).toFixed(1);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#050a18]/80 pointer-events-auto">
      <div className="w-full max-w-md bg-[#09142c] border border-white/15 rounded-2xl p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center justify-center gap-2 text-[#EDBB00] mb-1">
          <Trophy className="w-5 h-5" />
          <span className="text-xs font-semibold tracking-wider">Session Summary</span>
        </div>
        <h2 className="font-display text-4xl font-extrabold text-white text-center">
          Full Time Results
        </h2>
        <p className="text-xs text-slate-400 text-center mt-1 mb-6">
          {levelConfig.rankLabel} · {levelConfig.title}
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6 tabular-nums">
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5 text-center">
            <div className="text-xs text-slate-400">Goals Scored</div>
            <div className="font-mono-num text-3xl font-bold text-[#EDBB00] mt-0.5">
              {session.goals}
            </div>
          </div>
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5 text-center">
            <div className="text-xs text-slate-400">Accuracy</div>
            <div className="font-mono-num text-3xl font-bold text-white mt-0.5">{accuracy}%</div>
          </div>
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5 text-center">
            <div className="text-xs text-slate-400">Shots · Saves · Misses</div>
            <div className="font-mono-num text-lg font-bold text-slate-100 mt-1">
              {session.shots} · {session.saves} · {session.misses}
            </div>
          </div>
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5 text-center">
            <div className="text-xs text-slate-400">Session Best Streak</div>
            <div className="font-mono-num text-2xl font-bold text-emerald-400 mt-0.5">
              {session.bestSessionStreak}
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-4 mb-6 flex items-center justify-between text-xs text-slate-300 tabular-nums">
          <span>All-Time Best Session: {career.bestSessionGoals} goals</span>
          <span>Career Streak Record: {career.bestStreak}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#A50044] to-[#004D98] hover:brightness-110 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#101f40] hover:bg-[#172b57] border border-white/12 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
