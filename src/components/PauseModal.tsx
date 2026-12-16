import React from 'react';
import { Flag, Play, RotateCcw, Settings, Home } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestartSession: () => void;
  onEndSession: () => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestartSession,
  onEndSession,
  onOpenSettings,
  onMainMenu,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#050a18]/75 pointer-events-auto">
      <div className="w-full max-w-sm bg-[#09142c] border border-white/15 rounded-2xl p-6 shadow-2xl">
        <h2 className="font-display text-3xl font-bold text-white text-center mb-1">
          Match Paused
        </h2>
        <p className="text-xs text-slate-400 text-center mb-6">
          Penalty shootout suspended · Progress saved automatically
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#A50044] to-[#004D98] hover:brightness-110 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume Match
          </button>

          <button
            type="button"
            onClick={onEndSession}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#101f40] hover:bg-[#172b57] border border-white/12 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Flag className="w-4 h-4 text-[#EDBB00]" />
            End Session &amp; View Results
          </button>

          <button
            type="button"
            onClick={onRestartSession}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#101f40] hover:bg-[#172b57] border border-white/12 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-slate-300" />
            Restart Session
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#101f40] hover:bg-[#172b57] border border-white/12 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-300" />
            Settings
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-transparent hover:bg-white/5 border border-white/10 text-slate-300 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
