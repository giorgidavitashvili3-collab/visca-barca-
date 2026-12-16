import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { AssetLoadError } from '../game/assets';

interface LoadingOverlayProps {
  progress: number; // 0..100
  stageLabel: string;
  errors: AssetLoadError[];
  onDismissErrors: () => void;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  progress,
  stageLabel,
  errors,
  onDismissErrors,
}) => {
  const pct = Math.min(100, Math.max(0, Math.round(progress)));
  const hasErrors = errors.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060c1b]/95 pointer-events-auto">
      <div className="w-full max-w-md bg-[#09142c] border border-white/15 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="flex h-1.5 w-full rounded-full overflow-hidden mb-6">
          <div className="flex-1 bg-[#004D98]" />
          <div className="flex-1 bg-[#A50044]" />
          <div className="w-14 bg-[#EDBB00]" />
        </div>

        <div className="text-center mb-6">
          <p className="text-xs font-medium text-[#EDBB00] mb-1">
            Preparing 3D Stadium &amp; Physics
          </p>
          <h1 className="font-display text-4xl font-extrabold text-white tracking-tight leading-none">
            GScoresG 3D
          </h1>
          <p className="text-sm text-slate-300 mt-1.5">Ultimate Penalty Challenge</p>
        </div>

        {!hasErrors ? (
          <div>
            <div className="flex items-center justify-between text-xs text-slate-300 mb-2 tabular-nums">
              <span className="truncate pr-2">{stageLabel}</span>
              <span className="font-mono-num font-bold text-[#EDBB00] shrink-0">{pct}%</span>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-800/90 overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#004D98] via-[#A50044] to-[#EDBB00] transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="bg-[#1a0c18] border border-[#A50044]/60 rounded-xl p-4 space-y-3">
            <div className="flex items-start gap-2.5 text-rose-300">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-white">Model Load Issue</div>
                <div className="mt-1 space-y-1.5">
                  {errors.map((err) => (
                    <div key={err.fileName} className="text-xs text-rose-200 break-words">
                      <span className="font-mono-num font-semibold text-[#EDBB00]">
                        {err.fileName}
                      </span>
                      : {err.message}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismissErrors}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#004D98] hover:bg-[#005bb5] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Continue with Built-In 3D Models
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
