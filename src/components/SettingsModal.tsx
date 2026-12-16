import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { UserSettings } from '../game/settings';

interface SettingsModalProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  onResetStats: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onResetStats,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const toggle = (key: 'sfxEnabled' | 'ambienceEnabled' | 'showCurveGuide') => {
    onUpdateSettings({ ...settings, [key]: !settings[key] });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050a18]/80 pointer-events-auto">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#09142c] border border-white/15 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold text-[#EDBB00] mb-1">Preferences</p>
            <h2 className="font-display text-3xl font-extrabold text-white leading-none">
              Game Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#101f40] hover:bg-[#172b57] border border-white/10 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5">
          {/* SFX Toggle & Volume */}
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Sound Effects</div>
                <div className="text-xs text-slate-400">Kick, net swish, glove save &amp; whistle</div>
              </div>
              <button
                type="button"
                onClick={() => toggle('sfxEnabled')}
                className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  settings.sfxEnabled
                    ? 'bg-[#004D98] text-white'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.sfxEnabled ? 'On' : 'Off'}
              </button>
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1 tabular-nums">
                <span>SFX Volume</span>
                <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.sfxVolume * 100)}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) / 100 })
                }
                className="w-full blaugrana-range"
              />
            </div>
          </div>

          {/* Stadium Ambience Toggle & Volume */}
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Stadium Ambience</div>
                <div className="text-xs text-slate-400">Night-match crowd atmosphere</div>
              </div>
              <button
                type="button"
                onClick={() => toggle('ambienceEnabled')}
                className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  settings.ambienceEnabled
                    ? 'bg-[#004D98] text-white'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.ambienceEnabled ? 'On' : 'Off'}
              </button>
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1 tabular-nums">
                <span>Ambience Volume</span>
                <span className="font-mono-num">{Math.round(settings.ambienceVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.ambienceVolume * 100)}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, ambienceVolume: Number(e.target.value) / 100 })
                }
                className="w-full blaugrana-range"
              />
            </div>
          </div>

          {/* Camera Sensitivity & Curve Guide */}
          <div className="bg-[#0e1c3b] border border-white/10 rounded-xl p-4 space-y-4">
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1 tabular-nums">
                <span className="text-sm font-semibold text-white">Camera Sensitivity</span>
                <span className="font-mono-num">{settings.cameraSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={40}
                max={180}
                value={Math.round(settings.cameraSensitivity * 100)}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    cameraSensitivity: Number(e.target.value) / 100,
                  })
                }
                className="w-full blaugrana-range"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div>
                <div className="text-sm font-semibold text-white">Trajectory Curve Guide</div>
                <div className="text-xs text-slate-400">Preview flight &amp; Magnus curve arc</div>
              </div>
              <button
                type="button"
                onClick={() => toggle('showCurveGuide')}
                className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  settings.showCurveGuide
                    ? 'bg-[#004D98] text-white'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.showCurveGuide ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          {/* Reset Saved Stats */}
          <div className="bg-[#190d1b] border border-[#A50044]/40 rounded-xl p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Reset Career Progress</div>
                <div className="text-xs text-slate-400">
                  Clear saved goals, streaks, levels &amp; achievements
                </div>
              </div>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(true);
                    setResetDone(false);
                  }}
                  className="min-h-[38px] px-3.5 rounded-lg bg-[#A50044]/85 hover:bg-[#A50044] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Reset
                </button>
              ) : (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onResetStats();
                      setConfirmReset(false);
                      setResetDone(true);
                    }}
                    className="min-h-[36px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
            {resetDone && (
              <p className="text-xs text-emerald-400 mt-2">
                All career statistics and achievements have been reset.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
