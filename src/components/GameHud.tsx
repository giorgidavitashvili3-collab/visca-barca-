import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Volume2, VolumeX } from 'lucide-react';
import { EngineSnapshot } from '../game/engine';
import { SHOT_TECHNIQUE_LIST, ShotTechniqueId, UserSettings } from '../game/settings';
import { calculateGoalPercentage } from '../game/statistics';

interface GameHudProps {
  snapshot: EngineSnapshot;
  settings: UserSettings;
  onSelectTechnique: (tech: ShotTechniqueId) => void;
  onChangePower: (power: number) => void;
  onStartCharge: () => void;
  onReleaseCharge: () => void;
  onPause: () => void;
  onToggleSound: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  snapshot,
  settings,
  onSelectTechnique,
  onChangePower,
  onStartCharge,
  onReleaseCharge,
  onPause,
  onToggleSound,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const { gameState, power, isCharging, technique, session, career, levelConfig, lastOutcome } =
    snapshot;

  const isAiming = gameState === 'AIMING';
  const sessionAccuracy = calculateGoalPercentage(session.goals, session.shots).toFixed(0);
  const levelProgress = career.totalGoals - levelConfig.goalsRequiredForLevel;
  const powerPct = Math.round(power * 100);
  const soundMuted = !settings.sfxEnabled && !settings.ambienceEnabled;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Scoreboard Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Left: Broadcast Scoreboard */}
        <div className="pointer-events-auto bg-[#09142c]/92 border border-white/15 rounded-xl px-3.5 py-2.5 shadow-lg flex items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-1.5 h-8 rounded-full bg-gradient-to-b from-[#004D98] to-[#A50044]" />
            <div>
              <div className="font-display text-lg sm:text-xl font-bold tracking-wide text-white leading-none">
                GScoresG 3D
              </div>
              <div className="text-[11px] sm:text-xs text-slate-300 mt-0.5 whitespace-nowrap">
                {levelConfig.rankLabel} · {levelConfig.title}
              </div>
            </div>
          </div>

          <div className="h-7 w-px bg-white/15 hidden sm:block" />

          <div className="flex items-center gap-4 sm:gap-5 tabular-nums">
            <div>
              <div className="text-[11px] text-slate-400">Goals</div>
              <div className="font-mono-num text-lg sm:text-xl font-bold text-[#EDBB00] leading-tight">
                {session.goals}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Shots</div>
              <div className="font-mono-num text-lg sm:text-xl font-bold text-white leading-tight">
                {session.shots}
              </div>
            </div>
            <div className="hidden xs:block sm:block">
              <div className="text-[11px] text-slate-400">Streak</div>
              <div className="font-mono-num text-lg sm:text-xl font-bold text-emerald-400 leading-tight">
                {session.currentStreak}
              </div>
            </div>
            <div className="hidden md:block">
              <div className="text-[11px] text-slate-400">Accuracy</div>
              <div className="font-mono-num text-lg sm:text-xl font-bold text-slate-100 leading-tight">
                {sessionAccuracy}%
              </div>
            </div>
            <div className="hidden lg:block">
              <div className="text-[11px] text-slate-400">Next Level</div>
              <div className="font-mono-num text-sm font-semibold text-slate-200 leading-tight mt-0.5">
                {levelProgress}/10
              </div>
            </div>
          </div>
        </div>

        {/* Right: Audio Quick Toggle + Pause */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundMuted ? 'Unmute Audio' : 'Mute Audio'}
            className="min-h-[42px] min-w-[42px] px-3 rounded-xl bg-[#09142c]/92 hover:bg-[#11234a] border border-white/15 text-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            {soundMuted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-[#EDBB00]" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause Game"
            className="min-h-[42px] px-3.5 rounded-xl bg-[#09142c]/92 hover:bg-[#11234a] border border-white/15 text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pause className="w-4 h-4" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </div>

      {/* Outcome / Level-Up / Achievement Broadcast Banner (Upper Center, non-blocking) */}
      {lastOutcome && gameState === 'OUTCOME' && (
        <div className="mx-auto mt-2 max-w-md w-full text-center pointer-events-none">
          <div
            className={`rounded-xl px-5 py-3.5 border shadow-2xl ${
              lastOutcome.type === 'goal'
                ? 'bg-[#09142c]/95 border-[#EDBB00]/60'
                : 'bg-[#1a0c18]/95 border-[#A50044]/60'
            }`}
          >
            <div
              className={`font-display text-3xl sm:text-4xl font-extrabold tracking-wide leading-none ${
                lastOutcome.type === 'goal' ? 'text-[#EDBB00]' : 'text-rose-400'
              }`}
            >
              {lastOutcome.headline}
            </div>
            <div className="text-xs sm:text-sm text-slate-200 mt-1">{lastOutcome.subtext}</div>

            {lastOutcome.leveledUp && (
              <div className="mt-2 pt-2 border-t border-white/15 text-xs font-semibold text-emerald-300">
                Level Up! Reached Level {lastOutcome.newLevel} · {levelConfig.title}
              </div>
            )}

            {lastOutcome.newAchievements.length > 0 && (
              <div className="mt-1.5 text-xs font-semibold text-[#EDBB00]">
                Achievement Unlocked: {lastOutcome.newAchievements.map((a) => a.title).join(', ')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <div className="mx-auto w-full max-w-[920px] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1.5 px-3 py-1 rounded-t-lg bg-[#09142c]/92 border border-b-0 border-white/15 text-[11px] font-medium text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Show Shot Controls
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Hide Controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full bg-[#09142c]/92 border border-white/15 rounded-2xl p-3 sm:p-3.5 shadow-2xl">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Technique Selector (4 buttons) */}
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2 flex-1">
                {SHOT_TECHNIQUE_LIST.map((t) => {
                  const active = technique === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!isAiming}
                      onClick={() => onSelectTechnique(t.id)}
                      title={t.description}
                      className={`min-h-[42px] px-2 sm:px-3 py-2 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#004D98]/90 border-[#EDBB00] text-white shadow-sm'
                          : 'bg-[#0f1f40] hover:bg-[#162b54] border-white/10 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs sm:text-sm font-semibold truncate">
                          {t.shortName}
                        </span>
                        <span className="text-[10px] font-mono-num text-slate-400 hidden sm:inline">
                          {t.keyHint}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Power Slider + Shoot Button */}
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex-1 md:w-44">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-300 font-medium">Shot Power</span>
                    <span
                      className={`font-mono-num font-bold ${
                        powerPct > 86 ? 'text-rose-400' : 'text-[#EDBB00]'
                      }`}
                    >
                      {powerPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={powerPct}
                    disabled={!isAiming}
                    onChange={(e) => onChangePower(Number(e.target.value) / 100)}
                    aria-label="Shot Power"
                    className="w-full blaugrana-range"
                  />
                </div>

                <button
                  type="button"
                  disabled={!isAiming}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onStartCharge();
                  }}
                  onPointerUp={() => onReleaseCharge()}
                  onPointerLeave={() => {
                    if (isCharging) onReleaseCharge();
                  }}
                  className={`min-h-[46px] px-5 sm:px-7 rounded-xl font-display text-xl sm:text-2xl font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
                    isCharging
                      ? 'bg-[#EDBB00] text-[#070d1d] scale-[0.98]'
                      : 'bg-gradient-to-r from-[#A50044] to-[#004D98] hover:brightness-110 text-white border border-white/20'
                  }`}
                >
                  {isCharging ? 'Release' : 'Shoot'}
                </button>
              </div>
            </div>

            {/* Quiet 1-line helper hint */}
            <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>
                Aim: Move mouse or drag goal · Keys 1–4 switch shot · Click goal, Space, or tap Shoot
              </span>
              <span className="font-mono-num text-slate-300">
                Career: {career.totalGoals}G / {career.totalShots}S ({career.bestStreak} best streak)
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
