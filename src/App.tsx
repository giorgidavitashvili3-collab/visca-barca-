/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { FactsModal } from './components/FactsModal';
import { GameHud } from './components/GameHud';
import { LoadingOverlay } from './components/LoadingOverlay';
import { PauseModal } from './components/PauseModal';
import { ResultModal } from './components/ResultModal';
import { SettingsModal } from './components/SettingsModal';
import { StartMenu } from './components/StartMenu';
import { StatisticsModal } from './components/StatisticsModal';
import { EngineSnapshot, PenaltyGameEngine } from './game/engine';
import { getLevelConfig } from './game/levels';
import { loadSettings, saveSettings, UserSettings } from './game/settings';
import { EMPTY_SESSION_STATS, loadCareerStats } from './game/statistics';

type OverlayModal = 'none' | 'stats' | 'facts' | 'settings' | 'results';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PenaltyGameEngine | null>(null);

  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [modal, setModal] = useState<OverlayModal>('none');
  const [snapshot, setSnapshot] = useState<EngineSnapshot>(() => {
    const career = loadCareerStats();
    return {
      gameState: 'LOADING',
      loadingProgress: 0,
      loadingStage: 'Initializing 3D stadium...',
      assetErrors: [],
      aimX: 0,
      aimY: 1.25,
      power: 0.72,
      isCharging: false,
      technique: 'normal',
      career,
      session: { ...EMPTY_SESSION_STATS },
      levelConfig: getLevelConfig(career.totalGoals),
      lastOutcome: null,
      contextLost: false,
    };
  });

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new PenaltyGameEngine(container, loadSettings(), (nextSnap) => {
      setSnapshot(nextSnap);
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleUpdateSettings = useCallback((next: UserSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const handleToggleSound = useCallback(() => {
    const anyOn = settings.sfxEnabled || settings.ambienceEnabled;
    const next: UserSettings = {
      ...settings,
      sfxEnabled: !anyOn,
      ambienceEnabled: !anyOn,
    };
    handleUpdateSettings(next);
  }, [settings, handleUpdateSettings]);

  const handleStartGame = useCallback(() => {
    setModal('none');
    engineRef.current?.startNewSession();
  }, []);

  const handleMainMenu = useCallback(() => {
    setModal('none');
    engineRef.current?.returnToMenu();
  }, []);

  const handleEndSession = useCallback(() => {
    setModal('results');
  }, []);

  const isInMatch = snapshot.gameState !== 'MENU' && snapshot.gameState !== 'LOADING';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070d1d]">
      {/* Dedicated WebGL Mount Container (never re-created on React UI updates) */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="GScoresG 3D Stadium Viewport"
      />

      {/* Loading & Model Error Overlay */}
      {(snapshot.gameState === 'LOADING' || snapshot.assetErrors.length > 0) && (
        <LoadingOverlay
          progress={snapshot.loadingProgress}
          stageLabel={snapshot.loadingStage}
          errors={snapshot.assetErrors}
          onDismissErrors={() => engineRef.current?.dismissAssetErrors()}
        />
      )}

      {/* WebGL Context Lost Fallback */}
      {snapshot.contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#070d1d]/95">
          <div className="max-w-sm text-center bg-[#09142c] border border-white/15 rounded-2xl p-6">
            <h2 className="font-display text-2xl font-bold text-white mb-2">
              3D Graphics Context Paused
            </h2>
            <p className="text-sm text-slate-300 mb-4">
              Your browser suspended the WebGL stadium renderer. Reload to restore the pitch.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#004D98] hover:bg-[#005bb5] text-white text-sm font-semibold cursor-pointer"
            >
              Reload Stadium
            </button>
          </div>
        </div>
      )}

      {/* Start Menu */}
      {snapshot.gameState === 'MENU' && modal === 'none' && snapshot.assetErrors.length === 0 && (
        <StartMenu
          career={snapshot.career}
          levelConfig={snapshot.levelConfig}
          onStartGame={handleStartGame}
          onOpenStats={() => setModal('stats')}
          onOpenFacts={() => setModal('facts')}
          onOpenSettings={() => setModal('settings')}
        />
      )}

      {/* Live Match HUD */}
      {isInMatch && modal !== 'results' && (
        <GameHud
          snapshot={snapshot}
          settings={settings}
          onSelectTechnique={(tech) => engineRef.current?.setTechnique(tech)}
          onChangePower={(p) => engineRef.current?.setPower(p)}
          onStartCharge={() => engineRef.current?.startPowerCharge()}
          onReleaseCharge={() => engineRef.current?.releasePowerChargeAndShoot()}
          onPause={() => engineRef.current?.pauseGame()}
          onToggleSound={handleToggleSound}
        />
      )}

      {/* Pause Screen */}
      {snapshot.gameState === 'PAUSED' && modal === 'none' && (
        <PauseModal
          onResume={() => engineRef.current?.resumeGame()}
          onRestartSession={handleStartGame}
          onEndSession={handleEndSession}
          onOpenSettings={() => setModal('settings')}
          onMainMenu={handleMainMenu}
        />
      )}

      {/* Session Results Screen */}
      {modal === 'results' && (
        <ResultModal
          session={snapshot.session}
          career={snapshot.career}
          levelConfig={snapshot.levelConfig}
          onPlayAgain={handleStartGame}
          onMainMenu={handleMainMenu}
        />
      )}

      {/* Statistics & Achievements Modal */}
      {modal === 'stats' && (
        <StatisticsModal
          career={snapshot.career}
          levelConfig={snapshot.levelConfig}
          onClose={() => setModal('none')}
        />
      )}

      {/* How to Play & Real-World Football Facts Modal */}
      {modal === 'facts' && (
        <FactsModal career={snapshot.career} onClose={() => setModal('none')} />
      )}

      {/* Settings Modal */}
      {modal === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResetStats={() => engineRef.current?.resetAllStats()}
          onClose={() => setModal('none')}
        />
      )}
    </div>
  );
}
