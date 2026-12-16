import * as THREE from 'three';
import { PITCH_CONFIG, SHOT_TECHNIQUES, ShotTechniqueId } from './settings';
import { ProceduralTextures } from './textures';

export interface BallStepEvents {
  hitPost: boolean;
  hitGround: boolean;
  enteredNet: boolean;
  crossedGoalPlane: boolean;
}

const _forward = new THREE.Vector3();
const _lateral = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export class Football {
  public readonly group: THREE.Group;
  public readonly sphere: THREE.Mesh;
  public readonly shadowMesh: THREE.Mesh;

  public position = new THREE.Vector3(0, PITCH_CONFIG.ballRadius, PITCH_CONFIG.penaltySpotZ);
  public prevPosition = new THREE.Vector3(0, PITCH_CONFIG.ballRadius, PITCH_CONFIG.penaltySpotZ);
  public velocity = new THREE.Vector3();
  public curveAccel = 0; // signed lateral Magnus acceleration (m/s^2)
  public spinRate = new THREE.Vector3();
  public active = false;
  public settledInNet = false;
  public hasCrossedGoalLine = false;

  constructor(textures: ProceduralTextures) {
    this.group = new THREE.Group();

    const sphereGeo = new THREE.SphereGeometry(PITCH_CONFIG.ballRadius, 32, 32);
    const sphereMat = new THREE.MeshStandardMaterial({
      map: textures.ballMap,
      bumpMap: textures.ballBumpMap,
      bumpScale: 0.008,
      roughness: 0.36,
      metalness: 0.05,
    });
    this.sphere = new THREE.Mesh(sphereGeo, sphereMat);
    this.sphere.castShadow = true;
    this.sphere.receiveShadow = true;
    this.group.add(this.sphere);

    // Contact shadow grounded directly on pitch Y=0.02
    const shadowGeo = new THREE.PlaneGeometry(0.46, 0.46);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.set(0, 0.02, PITCH_CONFIG.penaltySpotZ);

    this.reset();
  }

  public addToScene(scene: THREE.Scene): void {
    scene.add(this.group);
    scene.add(this.shadowMesh);
  }

  public reset(): void {
    this.position.set(0, PITCH_CONFIG.ballRadius, PITCH_CONFIG.penaltySpotZ);
    this.prevPosition.copy(this.position);
    this.velocity.set(0, 0, 0);
    this.curveAccel = 0;
    this.spinRate.set(0, 0, 0);
    this.active = false;
    this.settledInNet = false;
    this.hasCrossedGoalLine = false;
    this.group.position.copy(this.position);
    this.sphere.rotation.set(0.2, 0.5, 0);
    this.updateShadow();
  }

  public launch(
    targetX: number,
    targetY: number,
    powerRatio: number,
    techniqueId: ShotTechniqueId
  ): {
    predictedCrossX: number;
    predictedCrossY: number;
    flightTime: number;
  } {
    const tech = SHOT_TECHNIQUES[techniqueId];
    const speed = THREE.MathUtils.lerp(tech.minSpeed, tech.maxSpeed, powerRatio);

    // Apply technique accuracy spread (higher power slightly amplifies spread)
    const spreadScale = tech.spreadDegrees * (0.7 + powerRatio * 0.55);
    const yawSpread = THREE.MathUtils.degToRad((Math.random() - 0.5) * 2 * spreadScale);
    const pitchSpread = THREE.MathUtils.degToRad((Math.random() - 0.5) * 1.4 * spreadScale);

    const startX = 0;
    const startY = PITCH_CONFIG.ballRadius;
    const startZ = PITCH_CONFIG.penaltySpotZ;

    const dx = targetX - startX;
    const dz = PITCH_CONFIG.goalZ - startZ; // -11m
    const horizDist = Math.hypot(dx, dz);
    const approxTime = horizDist / Math.max(12, speed * 0.94);

    // Compensate initial vertical velocity for gravity so aimed height reaches targetY
    const dy = (targetY - startY) * tech.loftFactor;
    const neededVy = dy / approxTime + 0.5 * PITCH_CONFIG.gravity * approxTime;

    // Curve direction: bend away from keeper center toward corners (inside-out whip)
    // If aiming right (targetX >= 0), curve right-to-left or left-to-right;
    // specifically: curl inward toward the post if aiming wide, or outward around keeper
    const curlSign = targetX >= 0 ? 1 : -1;
    // For curved shots, bend *toward* the corner so aiming slightly center-wide curls into top bins,
    // OR bend outward away from diving keeper. Let's make curve bend smoothly in direction of aim side!
    const lateralCurve = tech.curveAccel * (0.55 + powerRatio * 0.45) * curlSign;
    this.curveAccel = lateralCurve;

    const dirX = dx / horizDist;
    const dirZ = dz / horizDist;

    // Horizontal speed magnitude
    const horizSpeed = Math.sqrt(Math.max(64, speed * speed - neededVy * neededVy * 0.35));

    // Apply random spread rotation to horizontal direction
    const cosY = Math.cos(yawSpread);
    const sinY = Math.sin(yawSpread);
    const rx = dirX * cosY - dirZ * sinY;
    const rz = dirX * sinY + dirZ * cosY;

    this.velocity.set(
      rx * horizSpeed,
      neededVy + Math.sin(pitchSpread) * speed * 0.25,
      rz * horizSpeed
    );

    this.spinRate.set(
      -speed * 0.7,
      -curlSign * (tech.curveAccel * 2.1 + 3.0),
      curlSign * tech.curveAccel * 0.6
    );

    this.active = true;
    this.settledInNet = false;
    this.hasCrossedGoalLine = false;

    // Estimate where this trajectory will cross z = 0 for Goalkeeper AI
    const estT = Math.abs(startZ / this.velocity.z);
    const predictedCrossX = startX + this.velocity.x * estT + 0.5 * this.curveAccel * estT * estT;
    const predictedCrossY = startY + this.velocity.y * estT - 0.5 * PITCH_CONFIG.gravity * estT * estT;

    return {
      predictedCrossX,
      predictedCrossY,
      flightTime: estT,
    };
  }

  public step(dt: number): BallStepEvents {
    const events: BallStepEvents = {
      hitPost: false,
      hitGround: false,
      enteredNet: false,
      crossedGoalPlane: false,
    };

    if (!this.active) return events;

    this.prevPosition.copy(this.position);

    // Apply gravity
    this.velocity.y -= PITCH_CONFIG.gravity * dt;

    // Apply Magnus lateral curve perpendicular to forward velocity in XZ plane
    if (Math.abs(this.curveAccel) > 0.01 && !this.settledInNet) {
      _forward.set(this.velocity.x, 0, this.velocity.z);
      if (_forward.lengthSq() > 0.01) {
        _forward.normalize();
        // Right-hand perpendicular vector on XZ plane
        _lateral.crossVectors(_forward, _up).normalize();
        this.velocity.addScaledVector(_lateral, this.curveAccel * dt);
      }
    }

    // Air drag
    const dragFactor = Math.exp(-PITCH_CONFIG.airDrag * dt * 10);
    this.velocity.multiplyScalar(dragFactor);

    // Integrate position
    this.position.addScaledVector(this.velocity, dt);

    // Spin ball visual mesh
    this.sphere.rotation.x += this.spinRate.x * dt;
    this.sphere.rotation.y += this.spinRate.y * dt;
    this.sphere.rotation.z += this.spinRate.z * dt;

    // Ground collision
    if (this.position.y < PITCH_CONFIG.ballRadius) {
      this.position.y = PITCH_CONFIG.ballRadius;
      if (this.velocity.y < -1.2) {
        events.hitGround = true;
      }
      this.velocity.y = Math.abs(this.velocity.y) * 0.54;
      this.velocity.x *= 0.86;
      this.velocity.z *= 0.86;
      this.curveAccel *= 0.4;
      this.spinRate.multiplyScalar(0.7);
    }

    // Goalpost & Crossbar cylinder collisions at z = 0
    const halfW = PITCH_CONFIG.goalWidth / 2;
    const goalH = PITCH_CONFIG.goalHeight;
    const minDist = PITCH_CONFIG.ballRadius + PITCH_CONFIG.postRadius;

    // Check left and right vertical posts
    if (this.position.y <= goalH + PITCH_CONFIG.ballRadius) {
      for (const postX of [-halfW, halfW]) {
        const dx = this.position.x - postX;
        const dz = this.position.z - PITCH_CONFIG.goalZ;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist && dist > 0.0001) {
          const nx = dx / dist;
          const nz = dz / dist;
          this.position.x = postX + nx * minDist;
          this.position.z = PITCH_CONFIG.goalZ + nz * minDist;
          const dot = this.velocity.x * nx + this.velocity.z * nz;
          if (dot < 0) {
            this.velocity.x -= 1.72 * dot * nx;
            this.velocity.z -= 1.72 * dot * nz;
            this.curveAccel *= 0.2;
            events.hitPost = true;
          }
        }
      }
    }

    // Check horizontal crossbar
    if (Math.abs(this.position.x) <= halfW + PITCH_CONFIG.postRadius) {
      const dy = this.position.y - goalH;
      const dz = this.position.z - PITCH_CONFIG.goalZ;
      const dist = Math.hypot(dy, dz);
      if (dist < minDist && dist > 0.0001) {
        const ny = dy / dist;
        const nz = dz / dist;
        this.position.y = goalH + ny * minDist;
        this.position.z = PITCH_CONFIG.goalZ + nz * minDist;
        const dot = this.velocity.y * ny + this.velocity.z * nz;
        if (dot < 0) {
          this.velocity.y -= 1.72 * dot * ny;
          this.velocity.z -= 1.72 * dot * nz;
          this.curveAccel *= 0.2;
          events.hitPost = true;
        }
      }
    }

    // Track crossing goal line plane
    if (!this.hasCrossedGoalLine && this.prevPosition.z >= PITCH_CONFIG.goalZ && this.position.z < PITCH_CONFIG.goalZ) {
      this.hasCrossedGoalLine = true;
      events.crossedGoalPlane = true;
    }

    // Net interior capture & dampening if ball is inside the goal volume
    const inGoalX = Math.abs(this.position.x) < halfW - 0.06;
    const inGoalY = this.position.y < goalH - 0.05;
    if (this.hasCrossedGoalLine && inGoalX && inGoalY && this.position.z < 0) {
      const backWallZ = PITCH_CONFIG.goalZ - PITCH_CONFIG.goalDepth + 0.14;
      const sideLimit = halfW - 0.12;
      const topLimit = goalH - 0.12;

      if (this.position.z <= backWallZ) {
        this.position.z = backWallZ;
        if (!this.settledInNet) {
          this.settledInNet = true;
          events.enteredNet = true;
        }
        this.velocity.z = Math.abs(this.velocity.z) * 0.14;
        this.velocity.x *= 0.35;
        this.velocity.y *= 0.35;
        this.curveAccel = 0;
      }
      if (Math.abs(this.position.x) >= sideLimit) {
        this.position.x = Math.sign(this.position.x) * sideLimit;
        this.velocity.x *= -0.2;
        if (!this.settledInNet) {
          this.settledInNet = true;
          events.enteredNet = true;
        }
      }
      if (this.position.y >= topLimit) {
        this.position.y = topLimit;
        this.velocity.y *= -0.2;
      }
    }

    this.group.position.copy(this.position);
    this.updateShadow();
    return events;
  }

  private updateShadow(): void {
    this.shadowMesh.position.set(this.position.x, 0.02, this.position.z);
    const heightRatio = THREE.MathUtils.clamp(this.position.y / 3.5, 0, 1);
    const scale = THREE.MathUtils.lerp(1.0, 2.2, heightRatio);
    this.shadowMesh.scale.set(scale, scale, 1);
    (this.shadowMesh.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp(0.7, 0.14, heightRatio);
  }
}
