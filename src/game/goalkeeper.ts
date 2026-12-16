import * as THREE from 'three';
import { LevelConfig } from './levels';
import { PITCH_CONFIG } from './settings';
import { ProceduralTextures } from './textures';

export type KeeperAction =
  | 'ready'
  | 'stand'
  | 'dive_left_low'
  | 'dive_left_high'
  | 'dive_right_low'
  | 'dive_right_high'
  | 'jump_center';

const _worldCenter = new THREE.Vector3();
const _worldLeftGlove = new THREE.Vector3();
const _worldRightGlove = new THREE.Vector3();
const _worldHead = new THREE.Vector3();
const _localBall = new THREE.Vector3();

export class Goalkeeper {
  public readonly root: THREE.Group;
  private bodyPivot: THREE.Group;
  private torsoMesh: THREE.Mesh;
  private headMesh: THREE.Mesh;
  private leftArmPivot: THREE.Group;
  private rightArmPivot: THREE.Group;
  private leftGloveMesh: THREE.Mesh;
  private rightGloveMesh: THREE.Mesh;
  private leftLegPivot: THREE.Group;
  private rightLegPivot: THREE.Group;
  private shadowMesh: THREE.Mesh;

  private action: KeeperAction = 'ready';
  private reactionTimer = 0;
  private pendingReactionDelay = 0.2;
  private pendingAction: KeeperAction = 'stand';
  private targetPos = new THREE.Vector3(0, 0, PITCH_CONFIG.goalZ + 0.35);
  private targetRoll = 0;
  private currentRoll = 0;
  private diveStarted = false;
  private currentLevelConfig: LevelConfig | null = null;

  constructor(textures: ProceduralTextures) {
    this.root = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.bodyPivot.position.y = 0.96;
    this.root.add(this.bodyPivot);

    // Contrasting vibrant emerald-teal goalkeeper kit + neon-white padded gloves
    const keeperJerseyMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.65, metalness: 0.08 });
    const keeperShortsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.08 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.05 });
    const gloveAccentMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, roughness: 0.45, metalness: 0.1 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ac8b, roughness: 0.65, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.85 });

    // Torso
    this.torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.58, 0.25), keeperJerseyMat);
    this.torsoMesh.position.y = 0.29;
    this.torsoMesh.castShadow = true;
    this.bodyPivot.add(this.torsoMesh);

    // Shorts
    const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.24), keeperShortsMat);
    shorts.position.y = -0.04;
    shorts.castShadow = true;
    this.bodyPivot.add(shorts);

    // Head + Hair
    this.headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 18), skinMat);
    this.headMesh.position.set(0, 0.75, 0);
    this.headMesh.castShadow = true;
    this.bodyPivot.add(this.headMesh);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.146, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hair.position.set(0, 0.77, -0.01);
    this.bodyPivot.add(hair);

    // Articulated Arms + Padded Gloves
    const buildArm = (side: number) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.29, 0.5, 0);

      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.2, 6, 10), keeperJerseyMat);
      sleeve.position.y = -0.12;
      sleeve.castShadow = true;
      armPivot.add(sleeve);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 10), skinMat);
      forearm.position.y = -0.34;
      forearm.castShadow = true;
      armPivot.add(forearm);

      const glove = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.09), gloveMat);
      glove.position.y = -0.52;
      glove.castShadow = true;
      armPivot.add(glove);

      const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.05, 0.095), gloveAccentMat);
      wrist.position.y = -0.44;
      armPivot.add(wrist);

      this.bodyPivot.add(armPivot);
      return { armPivot, glove };
    };

    const leftArm = buildArm(-1);
    this.leftArmPivot = leftArm.armPivot;
    this.leftGloveMesh = leftArm.glove;

    const rightArm = buildArm(1);
    this.rightArmPivot = rightArm.armPivot;
    this.rightGloveMesh = rightArm.glove;

    // Legs
    const buildLeg = (side: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.13, -0.06, 0);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.3, 12), keeperShortsMat);
      thigh.position.y = -0.15;
      thigh.castShadow = true;
      legPivot.add(thigh);

      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.44, 12), keeperJerseyMat);
      sock.position.y = -0.51;
      sock.castShadow = true;
      legPivot.add(sock);

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.25), gloveAccentMat);
      boot.position.set(0, -0.78, 0.04);
      boot.castShadow = true;
      legPivot.add(boot);

      this.bodyPivot.add(legPivot);
      return legPivot;
    };

    this.leftLegPivot = buildLeg(-1);
    this.rightLegPivot = buildLeg(1);

    // Contact shadow
    this.shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 1.1),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.6,
      })
    );
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.022;
    this.root.add(this.shadowMesh);

    this.reset();
  }

  public addToScene(scene: THREE.Scene): void {
    scene.add(this.root);
  }

  public reset(): void {
    this.action = 'ready';
    this.diveStarted = false;
    this.reactionTimer = 0;
    this.currentRoll = 0;
    this.targetRoll = 0;
    this.root.position.set(0, 0, PITCH_CONFIG.goalZ + 0.35);
    this.targetPos.copy(this.root.position);
    this.bodyPivot.position.set(0, 0.96, 0);
    this.bodyPivot.rotation.set(0, 0, 0);
    this.leftArmPivot.rotation.set(-0.55, 0, 0.55);
    this.rightArmPivot.rotation.set(-0.55, 0, -0.55);
    this.leftLegPivot.rotation.set(0, 0, 0.14);
    this.rightLegPivot.rotation.set(0, 0, -0.14);
    this.shadowMesh.position.set(0, 0.022, 0);
    this.shadowMesh.scale.set(1, 1, 1);
  }

  public planSave(
    predictedCrossX: number,
    predictedCrossY: number,
    aimX: number,
    levelConfig: LevelConfig
  ): void {
    this.currentLevelConfig = levelConfig;
    this.diveStarted = false;
    this.reactionTimer = 0;
    this.pendingReactionDelay = levelConfig.reactionDelayMs / 1000;

    // Estimate cross point combining true physics trajectory + anticipation & realistic human error
    const errorX = (Math.random() - 0.5) * 2 * levelConfig.predictionError;
    const errorY = (Math.random() - 0.5) * 1.1 * levelConfig.predictionError;

    // Lower levels partly react to initial aim rather than pure curve trajectory
    const readX = THREE.MathUtils.lerp(aimX, predictedCrossX, levelConfig.anticipation) + errorX;
    const readY = THREE.MathUtils.clamp(predictedCrossY + errorY, 0.2, 2.5);

    const maxDiveReachX = (PITCH_CONFIG.goalWidth / 2 - 0.38) * levelConfig.reachScale;
    const clampedX = THREE.MathUtils.clamp(readX, -maxDiveReachX, maxDiveReachX);

    // Decide dive vs jump vs stand
    if (Math.abs(clampedX) < 0.62) {
      if (readY > 1.72) {
        this.pendingAction = 'jump_center';
        this.targetPos.set(clampedX * 0.6, 0.72, PITCH_CONFIG.goalZ + 0.35);
        this.targetRoll = 0;
      } else {
        this.pendingAction = 'stand';
        this.targetPos.set(clampedX * 0.7, 0, PITCH_CONFIG.goalZ + 0.35);
        this.targetRoll = -clampedX * 0.18;
      }
    } else if (clampedX < 0) {
      // Ball going to viewer's left (-X), which is keeper's right
      const isHigh = readY > 1.25;
      this.pendingAction = isHigh ? 'dive_left_high' : 'dive_left_low';
      this.targetPos.set(clampedX * 0.92, isHigh ? 0.52 : 0.12, PITCH_CONFIG.goalZ + 0.35);
      this.targetRoll = isHigh ? 1.18 : 1.38;
    } else {
      const isHigh = readY > 1.25;
      this.pendingAction = isHigh ? 'dive_right_high' : 'dive_right_low';
      this.targetPos.set(clampedX * 0.92, isHigh ? 0.52 : 0.12, PITCH_CONFIG.goalZ + 0.35);
      this.targetRoll = isHigh ? -1.18 : -1.38;
    }
  }

  public startReaction(): void {
    this.diveStarted = true;
    this.reactionTimer = 0;
  }

  public update(dt: number, elapsedTime: number, aimX: number, isAiming: boolean): void {
    if (!this.diveStarted) {
      if (this.action === 'ready') {
        // Subtle athletic bounce & tiny awareness shift based on player's aim zone
        const sway = Math.sin(elapsedTime * 5.2) * 0.04;
        const subtleHint = isAiming ? THREE.MathUtils.clamp(aimX * 0.045, -0.18, 0.18) : 0;
        this.root.position.x = THREE.MathUtils.damp(this.root.position.x, subtleHint, 4, dt);
        this.bodyPivot.position.y = 0.93 + Math.abs(sway) * 0.6;
        this.leftArmPivot.rotation.set(-0.65, 0, 0.52 + sway * 1.4);
        this.rightArmPivot.rotation.set(-0.65, 0, -0.52 - sway * 1.4);
      }
      return;
    }

    this.reactionTimer += dt;
    if (this.reactionTimer < this.pendingReactionDelay) {
      return;
    }

    this.action = this.pendingAction;
    const diveSpeed = this.currentLevelConfig?.diveSpeed ?? 6.2;
    const moveAlpha = 1 - Math.exp(-diveSpeed * 1.35 * dt);

    this.root.position.lerp(this.targetPos, moveAlpha);
    this.currentRoll = THREE.MathUtils.damp(this.currentRoll, this.targetRoll, diveSpeed * 1.5, dt);
    this.bodyPivot.rotation.z = this.currentRoll;

    // Stretch arms toward dive direction
    if (this.action === 'dive_left_low' || this.action === 'dive_left_high') {
      this.leftArmPivot.rotation.set(-0.1, 0, 2.75);
      this.rightArmPivot.rotation.set(-0.1, 0, 2.45);
      this.leftLegPivot.rotation.z = 0.3;
      this.rightLegPivot.rotation.z = -0.12;
    } else if (this.action === 'dive_right_low' || this.action === 'dive_right_high') {
      this.leftArmPivot.rotation.set(-0.1, 0, -2.45);
      this.rightArmPivot.rotation.set(-0.1, 0, -2.75);
      this.leftLegPivot.rotation.z = 0.12;
      this.rightLegPivot.rotation.z = -0.3;
    } else if (this.action === 'jump_center') {
      this.leftArmPivot.rotation.set(-0.1, 0, 2.85);
      this.rightArmPivot.rotation.set(-0.1, 0, -2.85);
    } else {
      this.leftArmPivot.rotation.set(-0.5, 0, 0.85);
      this.rightArmPivot.rotation.set(-0.5, 0, -0.85);
    }

    // Keep contact shadow grounded at Y=0.022
    this.shadowMesh.position.y = -this.root.position.y + 0.022;
    const diveStretch = 1 + Math.abs(this.currentRoll) * 0.7;
    this.shadowMesh.scale.set(diveStretch, 1, 1);
  }

  public checkSave(ballPos: THREE.Vector3): { saved: boolean; impactNormal: THREE.Vector3 } {
    const impactNormal = new THREE.Vector3(0, 0.25, 1).normalize();
    // Only check when ball is near the goalkeeper's Z plane
    if (Math.abs(ballPos.z - this.root.position.z) > 0.52) {
      return { saved: false, impactNormal };
    }

    this.root.updateMatrixWorld(true);
    this.torsoMesh.getWorldPosition(_worldCenter);
    this.headMesh.getWorldPosition(_worldHead);
    this.leftGloveMesh.getWorldPosition(_worldLeftGlove);
    this.rightGloveMesh.getWorldPosition(_worldRightGlove);

    const reachScale = this.currentLevelConfig?.reachScale ?? 1.0;

    // Full-body oval hitbox in bodyPivot local space (rotates naturally with dives)
    // Covers from boots (~ -0.96) up past head (~ +1.02) and across shoulders/arms (~ ±0.56)
    _localBall.copy(ballPos);
    this.bodyPivot.worldToLocal(_localBall);
    const rx = 0.56 * reachScale;
    const ry = 0.99;
    const rz = 0.52;
    const normX = _localBall.x / rx;
    const normY = (_localBall.y - 0.03) / ry;
    const insideBodyOval =
      normX * normX + normY * normY <= 1.0 && Math.abs(_localBall.z) <= rz;

    const gloveRadius = 0.38 * reachScale;
    const headRadius = 0.34 * reachScale;

    if (
      insideBodyOval ||
      ballPos.distanceTo(_worldLeftGlove) < gloveRadius ||
      ballPos.distanceTo(_worldRightGlove) < gloveRadius ||
      ballPos.distanceTo(_worldHead) < headRadius
    ) {
      impactNormal
        .set((ballPos.x - _worldCenter.x) * 0.6, 0.38, 1.0)
        .normalize();
      return { saved: true, impactNormal };
    }

    return { saved: false, impactNormal };
  }
}
