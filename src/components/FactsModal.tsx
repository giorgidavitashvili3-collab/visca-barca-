import React, { useState } from 'react';
import { BookOpen, Gamepad2, X } from 'lucide-react';
import { REAL_WORLD_FOOTBALL_FACTS } from '../game/facts';
import { SHOT_TECHNIQUE_LIST } from '../game/settings';
import { calculateGoalPercentage, CareerStats } from '../game/statistics';

interface FactsModalProps {
  career: CareerStats;
  onClose: () => void;
}

export const FactsModal: React.FC<FactsModalProps> = ({ career, onClose }) => {
  const [tab, setTab] = useState<'howto' | 'facts'>('howto');
  const gigiPct = calculateGoalPercentage(career.totalGoals, career.totalShots).toFixed(1);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050a18]/80 pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#09142c] border border-white/15 rounded-2xl p-6 sm:p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-semibold text-[#60A5FA] mb-1">
              Controls &amp; Penalty Analytics
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white leading-none">
              How to Play &amp; Football Facts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Guide and Facts"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#101f40] hover:bg-[#172b57] border border-white/10 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-[#0d1a38] border border-white/10 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => setTab('howto')}
            className={`min-h-[40px] px-3 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'howto'
                ? 'bg-[#004D98] text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            How to Play
          </button>
          <button
            type="button"
            onClick={() => setTab('facts')}
            className={`min-h-[40px] px-3 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'facts'
                ? 'bg-[#A50044] text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Football Facts
          </button>
        </div>

        {tab === 'howto' ? (
          <div className="space-y-6">
            {/* Desktop & Mobile Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-4">
                <h3 className="font-display text-xl font-bold text-white mb-2">
                  Desktop Controls
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300">
                  <li>
                    <strong className="text-white">Mouse / Arrows / WASD:</strong> Position the 3D aiming reticle on the goal.
                  </li>
                  <li>
                    <strong className="text-white">Keys 1–4:</strong> Switch between Normal, Power, Curve, and Precision shots.
                  </li>
                  <li>
                    <strong className="text-white">Left Click:</strong> Shoot immediately toward your aimed target.
                  </li>
                  <li>
                    <strong className="text-white">Hold Spacebar:</strong> Charge shot power, release to strike.
                  </li>
                </ul>
              </div>

              <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-4">
                <h3 className="font-display text-xl font-bold text-white mb-2">
                  Mobile &amp; Touch
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300">
                  <li>
                    <strong className="text-white">Drag on Goal:</strong> Slide your finger across the 3D goal view to aim.
                  </li>
                  <li>
                    <strong className="text-white">Technique Bar:</strong> Tap any of the 4 shot styles in the bottom dock.
                  </li>
                  <li>
                    <strong className="text-white">Power Slider:</strong> Adjust strike force from 15% to 100%.
                  </li>
                  <li>
                    <strong className="text-white">Shoot Button:</strong> Tap to fire or press and hold to charge power.
                  </li>
                </ul>
              </div>
            </div>

            {/* 4 Shooting Techniques */}
            <div>
              <h3 className="font-display text-xl font-bold text-white mb-2.5">
                Four Shooting Techniques
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SHOT_TECHNIQUE_LIST.map((t) => (
                  <div
                    key={t.id}
                    className="bg-[#0e1c3b] border border-white/10 rounded-xl p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-bold text-white">
                        {t.keyHint}. {t.name}
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: t.accentHex }}
                      />
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{t.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Clear Separation Banner: Real-World Pro Data vs Gigi's In-Game Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#0e1c3b] border border-white/12 rounded-xl p-4 tabular-nums">
              <div>
                <div className="text-[11px] font-semibold text-[#EDBB00]">
                  Real-World Pro Data (Opta / UEFA)
                </div>
                <div className="font-mono-num text-2xl font-bold text-white mt-0.5">75.8%</div>
                <div className="text-xs text-slate-400">Pro benchmark penalty conversion</div>
              </div>
              <div className="sm:border-l sm:border-white/10 sm:pl-4">
                <div className="text-[11px] font-semibold text-[#60A5FA]">
                  Gigi&apos;s In-Game Stats (Your Profile)
                </div>
                <div className="font-mono-num text-2xl font-bold text-white mt-0.5">
                  {gigiPct}%
                </div>
                <div className="text-xs text-slate-400">
                  {career.totalGoals} goals from {career.totalShots} attempts
                </div>
              </div>
            </div>

            {/* Verified Facts List */}
            <div className="space-y-3">
              {REAL_WORLD_FOOTBALL_FACTS.map((fact) => (
                <div
                  key={fact.id}
                  className="bg-[#0e1c3b] border border-white/10 rounded-xl p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                    <div>
                      <span className="text-[11px] font-medium text-[#EDBB00]">
                        Real-World Pro Data · {fact.category}
                      </span>
                      <h3 className="font-display text-xl font-bold text-white leading-tight">
                        {fact.headline}
                      </h3>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="font-mono-num text-xl font-bold text-emerald-400">
                        {fact.metricValue}
                      </span>
                      <div className="text-[11px] text-slate-400">{fact.metricLabel}</div>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {fact.explanation}
                  </p>
                  <div className="mt-2 text-[11px] text-slate-400">Source: {fact.source}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
