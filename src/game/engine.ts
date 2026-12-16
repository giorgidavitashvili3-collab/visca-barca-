import * as THREE from 'three';
import { audioManager } from './audio';
import { Football } from './ball';
import { Goalkeeper } from './goalkeeper';
import { getLevelConfig, LevelConfig } from './levels';
import { GigiPlayer } from './player';
import { CameraMode, StadiumScene } from './scene';
import {
  PITCH_CONFIG,
  ShotTechniqueId,
  UserSettings,
} from './settings';
import {
  AssetLoadError,
  DEFAULT_ASSET_MANIFEST,
  loadOptionalModels,
} from './assets';
import {
  AchievementDef,
  CareerStats,
  EMPTY_SESSION_STATS,
  loadCareerStats,
  recordShotInStats,
  resetCareerStats,
  SessionStats,
  ShotOutcomeType,
} from './statistics';

export type GameState = 'LOADING' | 'MENU' | 'AIMING' | 'RUNUP' | 'BALL_IN_FLIGHT' | 'OUTCOME' | 'PAUSED';

export interface OutcomeBanner {
  type: ShotOutcomeType;
  headline: string;
  subtext: string;
  leveledUp: boolean;
  newLevel?: number;
  newAchievements: AchievementDef[];
}

export interface EngineSnapshot {
  gameState: GameState;
  loadingProgress: number; // 0..100
  loadingStage: string;
  assetErrors: AssetLoadError[];
  aimX: number;
  aimY: number;
  power: number; // 0..1
  isCharging: boolean;
  technique: ShotTechniqueId;
  career: CareerStats;
  session: SessionStats;
  levelConfig: LevelConfig;
  lastOutcome: OutcomeBanner | null;
  contextLost: boolean;
}

const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

export class PenaltyGameEngine {
  private stadium: StadiumScene;
  private ball: Football;
  private gigi: GigiPlayer;
  private keeper: Goalkeeper;

  private gameState: GameState = 'LOADING';
  private prePauseState: GameState = 'AIMING';
  private loadingProgress = 12;
  private loadingStage = 'Building Blaugrana stadium & lighting...';
  private assetErrors: AssetLoadError[] = [];

  private aimX = 0.0;
  private aimY = 1.25;
  private power = 0.72;
  private isCharging = false;
  private chargeDirection = 1;
  private technique: ShotTechniqueId = 'normal';

  private settings: UserSettings;
  private career: CareerStats;
  private session: SessionStats = { ...EMPTY_SESSION_STATS };
  private levelConfig: LevelConfig;
  private lastOutcome: OutcomeBanner | null = null;
  private contextLost = false;

  // Timing & run-up state
  private clock = new THREE.Clock();
  private elapsedTime = 0;
  private frameId = 0;
  private disposed = false;

  private runupTimer = 0;
  private ballLaunchedInRunup = false;
  private outcomeTimer = 0;
  private flightTimer = 0;
  private shotResolved = false;
  private hitPostOnThisShot = false;

  // Keyboard movement state
  private keysPressed = new Set<string>();
  private pointerDownPos: { x: number; y: number; time: number } | null = null;
  private isPointerDragging = false;

  private onSnapshot: (snap: EngineSnapshot) => void;

  constructor(
    container: HTMLElement,
    initialSettings: UserSettings,
    onSnapshot: (snap: EngineSnapshot) => void
  ) {
    this.settings = { ...initialSettings };
    this.onSnapshot = onSnapshot;
    audioManager.updateSettings(this.settings);

    this.career = loadCareerStats();
    this.levelConfig = getLevelConfig(this.career.totalGoals);

    this.stadium = new StadiumScene(container, () => {
      this.contextLost = true;
      this.emitSnapshot();
    });

    this.ball = new Football(this.stadium.textures);
    this.ball.addToScene(this.stadium.scene);

    this.gigi = new GigiPlayer(this.stadium.textures);
    this.gigi.addToScene(this.stadium.scene);

    this.keeper = new Goalkeeper(this.stadium.textures);
    this.keeper.addToScene(this.stadium.scene);

    this.bindInputEvents();
    this.emitSnapshot();
    this.startLoop();
    void this.runStartupSequence();
  }

  private async runStartupSequence(): Promise<void> {
    const waitFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

    this.loadingProgress = 35;
    this.loadingStage = 'Calibrating stadium floodlights & shadows...';
    this.emitSnapshot();
    await waitFrame();
    if (this.disposed) return;

    this.loadingProgress = 65;
    this.loadingStage = 'Preparing Gigi, goalkeeper & match ball physics...';
    this.emitSnapshot();

    const loaded = await loadOptionalModels(DEFAULT_ASSET_MANIFEST, (fraction, label) => {
      if (this.disposed) return;
      this.loadingProgress = 65 + fraction * 25;
      this.loadingStage = label;
      this.emitSnapshot();
    });
    if (this.disposed) return;

    loaded.environmentModels.forEach((envGroup) => {
      this.stadium.scene.add(envGroup);
    });

    this.assetErrors = loaded.errors;
    this.loadingProgress = 100;
    this.loadingStage = 'Stadium ready!';

    if (this.assetErrors.length === 0) {
      this.gameState = 'MENU';
    }
    this.emitSnapshot();
  }

  public dismissAssetErrors(): void {
    this.assetErrors = [];
    if (this.gameState === 'LOADING') {
      this.gameState = 'MENU';
    }
    this.emitSnapshot();
  }

  private bindInputEvents(): void {
    const canvas = this.stadium.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private unbindInputEvents(): void {
    const canvas = this.stadium.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }

  private updateAimFromClientXY(clientX: number, clientY: number): void {
    const rect = this.stadium.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    _raycaster.layers.set(1);
    _raycaster.setFromCamera(_ndc, this.stadium.camera);
    const hits = _raycaster.intersectObject(this.stadium.getAimPlane(), false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      this.aimX = THREE.MathUtils.clamp(pt.x, PITCH_CONFIG.aimMinX, PITCH_CONFIG.aimMaxX);
      this.aimY = THREE.MathUtils.clamp(pt.y, PITCH_CONFIG.aimMinY, PITCH_CONFIG.aimMaxY);
    }
  }

  private onPointerDown = (e: PointerEvent): void => {
    audioManager.unlock();
    if (this.gameState !== 'AIMING') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    this.pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
    this.isPointerDragging = false;
    this.updateAimFromClientXY(e.clientX, e.clientY);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.gameState !== 'AIMING') return;

    if (this.pointerDownPos) {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 8) {
        this.isPointerDragging = true;
      }
      this.updateAimFromClientXY(e.clientX, e.clientY);
    } else if (e.pointerType === 'mouse') {
      this.updateAimFromClientXY(e.clientX, e.clientY);
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.pointerDownPos) return;
    const wasDragging = this.isPointerDragging;
    const elapsed = performance.now() - this.pointerDownPos.time;
    this.pointerDownPos = null;
    this.isPointerDragging = false;

    // On desktop mouse, a clean quick click on the goal viewport triggers the shot immediately
    if (
      this.gameState === 'AIMING' &&
      e.pointerType === 'mouse' &&
      e.button === 0 &&
      !wasDragging &&
      elapsed < 320
    ) {
      this.updateAimFromClientXY(e.clientX, e.clientY);
      this.triggerShot();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keysPressed.add(e.code);

    if (e.code === 'Escape') {
      if (this.gameState === 'AIMING' || this.gameState === 'RUNUP' || this.gameState === 'BALL_IN_FLIGHT' || this.gameState === 'OUTCOME') {
        this.pauseGame();
      } else if (this.gameState === 'PAUSED') {
        this.resumeGame();
      }
      return;
    }

    if (this.gameState !== 'AIMING') return;

    if (e.key === '1') this.setTechnique('normal');
    else if (e.key === '2') this.setTechnique('powerful');
    else if (e.key === '3') this.setTechnique('curved');
    else if (e.key === '4') this.setTechnique('precision');
    else if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        audioManager.unlock();
        this.startPowerCharge();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);
    if (e.code === 'Space' && this.isCharging && this.gameState === 'AIMING') {
      e.preventDefault();
      this.releasePowerChargeAndShoot();
    }
  };

  // Public API for React UI
  public startNewSession(): void {
    audioManager.unlock();
    this.session = { ...EMPTY_SESSION_STATS };
    this.lastOutcome = null;
    this.resetForNextPenalty();
    this.gameState = 'AIMING';
    audioManager.playWhistle();
    this.emitSnapshot();
  }

  public pauseGame(): void {
    if (this.gameState === 'MENU' || this.gameState === 'PAUSED') return;
    this.prePauseState = this.gameState;
    this.isCharging = false;
    this.gameState = 'PAUSED';
    this.emitSnapshot();
  }

  public resumeGame(): void {
    if (this.gameState !== 'PAUSED') return;
    this.gameState = this.prePauseState;
    this.clock.getDelta();
    this.emitSnapshot();
  }

  public returnToMenu(): void {
    this.isCharging = false;
    this.resetForNextPenalty();
    this.gameState = 'MENU';
    this.emitSnapshot();
  }

  public setTechnique(tech: ShotTechniqueId): void {
    this.technique = tech;
    this.emitSnapshot();
  }

  public setPower(value: number): void {
    this.power = THREE.MathUtils.clamp(value, 0.15, 1.0);
    this.emitSnapshot();
  }

  public startPowerCharge(): void {
    if (this.gameState !== 'AIMING') return;
    audioManager.unlock();
    this.isCharging = true;
    this.chargeDirection = 1;
    this.emitSnapshot();
  }

  public releasePowerChargeAndShoot(): void {
    if (!this.isCharging) return;
    this.isCharging = false;
    if (this.gameState === 'AIMING') {
      this.triggerShot();
    } else {
      this.emitSnapshot();
    }
  }

  public triggerShot(): void {
    if (this.gameState !== 'AIMING') return;
    audioManager.unlock();
    this.isCharging = false;
    this.gameState = 'RUNUP';
    this.runupTimer = 0;
    this.ballLaunchedInRunup = false;
    this.shotResolved = false;
    this.hitPostOnThisShot = false;
    this.lastOutcome = null;
    this.gigi.setPose('runup');
    this.emitSnapshot();
  }

  public updateSettings(next: UserSettings): void {
    this.settings = { ...next };
    audioManager.updateSettings(this.settings);
    this.emitSnapshot();
  }

  public resetAllStats(): void {
    this.career = resetCareerStats();
    this.session = { ...EMPTY_SESSION_STATS };
    this.levelConfig = getLevelConfig(this.career.totalGoals);
    this.lastOutcome = null;
    this.emitSnapshot();
  }

  private resetForNextPenalty(): void {
    this.ball.reset();
    this.gigi.reset();
    this.keeper.reset();
    this.shotResolved = false;
    this.hitPostOnThisShot = false;
    this.flightTimer = 0;
    this.outcomeTimer = 0;
  }

  private launchBallAndKeeper(): void {
    const prediction = this.ball.launch(this.aimX, this.aimY, this.power, this.technique);
    audioManager.playKick(this.power);

    this.keeper.planSave(
      prediction.predictedCrossX,
      prediction.predictedCrossY,
      this.aimX,
      this.levelConfig
    );
    this.keeper.startReaction();

    this.gameState = 'BALL_IN_FLIGHT';
    this.flightTimer = 0;
    this.emitSnapshot();
  }

  private resolveShot(type: ShotOutcomeType): void {
    if (this.shotResolved) return;
    this.shotResolved = true;

    const prevLevel = this.levelConfig.level;
    const updated = recordShotInStats(this.career, this.session, type);
    this.career = updated.career;
    this.session = updated.session;
    this.levelConfig = getLevelConfig(this.career.totalGoals);
    const leveledUp = this.levelConfig.level > prevLevel;

    let headline = 'GOAL!';
    let subtext = 'Clinical finish into the net!';
    if (type === 'goal') {
      const isTopCorner = Math.abs(this.ball.position.x) > 2.35 && this.ball.position.y > 1.65;
      headline = isTopCorner ? 'TOP BINS GOAL!' : 'GOAL!';
      subtext =
        this.session.currentStreak >= 3
          ? `${this.session.currentStreak} in a row — the stadium erupts!`
          : 'Gigi beats the goalkeeper!';
      this.gigi.setPose('celebrate');
      this.stadium.triggerCrowdExcitement(1.25);
      audioManager.playCrowdCheer();
      if (leveledUp) {
        audioManager.playLevelUp();
      }
    } else if (type === 'saved') {
      headline = 'SAVED!';
      subtext = `${this.levelConfig.title} gets a strong hand to it.`;
      this.gigi.setPose('disappointed');
      audioManager.playCrowdGroan();
    } else if (type === 'post') {
      headline = 'OFF THE WOODWORK!';
      subtext = 'Inches away — rattled the frame!';
      this.gigi.setPose('disappointed');
      audioManager.playCrowdGroan();
    } else {
      headline = 'MISSED!';
      subtext = 'Off target — adjust your aim and power.';
      this.gigi.setPose('disappointed');
      audioManager.playCrowdGroan();
    }

    this.lastOutcome = {
      type,
      headline,
      subtext,
      leveledUp,
      newLevel: leveledUp ? this.levelConfig.level : undefined,
      newAchievements: updated.newlyUnlocked,
    };

    this.gameState = 'OUTCOME';
    this.outcomeTimer = 0;
    this.emitSnapshot();
  }

  private startLoop(): void {
    this.clock.start();

    const tick = () => {
      if (this.disposed) return;

      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);

      if (this.gameState !== 'PAUSED') {
        this.elapsedTime += dt;
        this.updateSimulation(dt);
      }

      this.stadium.render();

      if (this.stadium.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.stadium.isSoftwareGl) {
      this.frameId = requestAnimationFrame(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.stadium.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateSimulation(dt: number): void {
    // Handle keyboard aiming & power charge during AIMING
    if (this.gameState === 'AIMING') {
      const aimSpeed = 3.8;
      if (this.keysPressed.has('ArrowLeft') || this.keysPressed.has('KeyA')) {
        this.aimX = THREE.MathUtils.clamp(this.aimX - aimSpeed * dt, PITCH_CONFIG.aimMinX, PITCH_CONFIG.aimMaxX);
      }
      if (this.keysPressed.has('ArrowRight') || this.keysPressed.has('KeyD')) {
        this.aimX = THREE.MathUtils.clamp(this.aimX + aimSpeed * dt, PITCH_CONFIG.aimMinX, PITCH_CONFIG.aimMaxX);
      }
      if (this.keysPressed.has('ArrowUp') || this.keysPressed.has('KeyW')) {
        this.aimY = THREE.MathUtils.clamp(this.aimY + aimSpeed * 0.75 * dt, PITCH_CONFIG.aimMinY, PITCH_CONFIG.aimMaxY);
      }
      if (this.keysPressed.has('ArrowDown') || this.keysPressed.has('KeyS')) {
        this.aimY = THREE.MathUtils.clamp(this.aimY - aimSpeed * 0.75 * dt, PITCH_CONFIG.aimMinY, PITCH_CONFIG.aimMaxY);
      }

      if (this.isCharging) {
        this.power += this.chargeDirection * 1.15 * dt;
        if (this.power >= 1.0) {
          this.power = 1.0;
          this.chargeDirection = -1;
        } else if (this.power <= 0.2) {
          this.power = 0.2;
          this.chargeDirection = 1;
        }
        this.emitSnapshot();
      }
    }

    // Update Run-up state -> launch ball at foot contact (~0.43s)
    if (this.gameState === 'RUNUP') {
      this.runupTimer += dt;
      if (!this.ballLaunchedInRunup && this.runupTimer >= 0.43) {
        this.ballLaunchedInRunup = true;
        this.launchBallAndKeeper();
      }
    }

    // Update Ball & Collisions during flight / outcome
    if (this.gameState === 'BALL_IN_FLIGHT' || this.gameState === 'OUTCOME') {
      const subSteps = 3;
      const subDt = dt / subSteps;

      for (let s = 0; s < subSteps; s++) {
        const events = this.ball.step(subDt);

        if (events.hitPost) {
          this.hitPostOnThisShot = true;
          audioManager.playPostClang();
        }
        if (events.enteredNet) {
          this.stadium.triggerNetRipple(this.ball.position.x, this.ball.position.y);
          audioManager.playNetHit();
        }

        // Check Goalkeeper Save only while in flight before crossing goal line
        if (this.gameState === 'BALL_IN_FLIGHT' && !this.shotResolved && !this.ball.hasCrossedGoalLine) {
          const saveCheck = this.keeper.checkSave(this.ball.position);
          if (saveCheck.saved) {
            // Deflect ball realistically off keeper gloves
            const speedOut = Math.max(6.5, this.ball.velocity.length() * 0.42);
            this.ball.velocity.copy(saveCheck.impactNormal).multiplyScalar(speedOut);
            this.ball.curveAccel = 0;
            audioManager.playSave();
            this.resolveShot('saved');
            break;
          }
        }

        // Check Goal Line Crossing
        if (this.gameState === 'BALL_IN_FLIGHT' && !this.shotResolved && events.crossedGoalPlane) {
          const halfW = PITCH_CONFIG.goalWidth / 2 - PITCH_CONFIG.ballRadius * 0.4;
          const insideX = Math.abs(this.ball.position.x) < halfW;
          const insideY = this.ball.position.y < PITCH_CONFIG.goalHeight - PITCH_CONFIG.ballRadius * 0.35;

          if (insideX && insideY) {
            this.stadium.triggerNetRipple(this.ball.position.x, this.ball.position.y);
            audioManager.playNetHit();
            this.resolveShot('goal');
            break;
          } else {
            this.resolveShot(this.hitPostOnThisShot ? 'post' : 'miss');
            break;
          }
        }
      }

      if (this.gameState === 'BALL_IN_FLIGHT') {
        this.flightTimer += dt;
        // Safety fallback if ball deflected away or stopped short of goal line
        if (!this.shotResolved && (this.flightTimer > 2.4 || this.ball.velocity.z > 0.5)) {
          this.resolveShot(this.hitPostOnThisShot ? 'post' : 'miss');
        }
      }
    }

    // Outcome display timer -> reset smoothly for next penalty
    if (this.gameState === 'OUTCOME') {
      this.outcomeTimer += dt;
      if (this.outcomeTimer >= 2.25) {
        this.resetForNextPenalty();
        this.gameState = 'AIMING';
        audioManager.playWhistle();
        this.lastOutcome = null;
        this.emitSnapshot();
      }
    }

    // Update Actors & Stadium
    this.gigi.setAimVisuals(
      this.gameState === 'AIMING',
      this.aimX,
      this.aimY,
      this.power,
      this.technique,
      this.settings.showCurveGuide
    );
    this.gigi.update(dt, this.elapsedTime);
    this.keeper.update(dt, this.elapsedTime, this.aimX, this.gameState === 'AIMING');
    this.stadium.updateEnvironment(dt, this.elapsedTime);

    const camMode: CameraMode =
      this.gameState === 'MENU' || this.gameState === 'LOADING'
        ? 'MENU'
        : this.gameState === 'AIMING'
        ? 'AIMING'
        : this.gameState === 'RUNUP'
        ? 'RUNUP'
        : this.gameState === 'BALL_IN_FLIGHT'
        ? 'ACTION'
        : 'OUTCOME';

    this.stadium.updateCamera(
      dt,
      this.elapsedTime,
      camMode,
      this.aimX,
      this.aimY,
      this.ball.position,
      this.settings.cameraSensitivity
    );
  }

  private emitSnapshot(): void {
    this.onSnapshot({
      gameState: this.gameState,
      loadingProgress: this.loadingProgress,
      loadingStage: this.loadingStage,
      assetErrors: this.assetErrors,
      aimX: this.aimX,
      aimY: this.aimY,
      power: this.power,
      isCharging: this.isCharging,
      technique: this.technique,
      career: this.career,
      session: this.session,
      levelConfig: this.levelConfig,
      lastOutcome: this.lastOutcome,
      contextLost: this.contextLost,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindInputEvents();
    this.stadium.dispose();
  }
}
