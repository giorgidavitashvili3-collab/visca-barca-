import * as THREE from 'three';
import { PITCH_CONFIG, SHOT_TECHNIQUES, ShotTechniqueId } from './settings';
import { ProceduralTextures } from './textures';

export type PlayerPoseState = 'idle' | 'runup' | 'celebrate' | 'disappointed';

export class GigiPlayer {
  public readonly root: THREE.Group;
  private hipPivot: THREE.Group;
  private torsoGroup: THREE.Group;
  private leftLegPivot: THREE.Group;
  private rightLegPivot: THREE.Group;
  private leftArmPivot: THREE.Group;
  private rightArmPivot: THREE.Group;
  private shadowMesh: THREE.Mesh;

  // 3D Aiming Reticle & Curve Preview Line
  public readonly reticleGroup: THREE.Group;
  private reticleRing: THREE.Mesh;
  private curveLine: THREE.Line;
  private curvePositions: Float32Array;

  private pose: PlayerPoseState = 'idle';
  private animTime = 0;

  private readonly startPos = new THREE.Vector3(-1.25, 0, PITCH_CONFIG.penaltySpotZ + 1.85);
  private readonly kickPos = new THREE.Vector3(-0.34, 0, PITCH_CONFIG.penaltySpotZ + 0.25);

  constructor(textures: ProceduralTextures) {
    this.root = new THREE.Group();
    this.hipPivot = new THREE.Group();
    this.hipPivot.position.y = 0.92;
    this.root.add(this.hipPivot);

    // Blaugrana materials
    const blueKitMat = new THREE.MeshStandardMaterial({ color: 0x004d98, roughness: 0.72, metalness: 0.05 });
    const garnetKitMat = new THREE.MeshStandardMaterial({ color: 0xa50044, roughness: 0.72, metalness: 0.05 });
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xedbb00, roughness: 0.35, metalness: 0.4 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b78, roughness: 0.65, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.85, metalness: 0.05 });
    const cleatMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.15 });

    // Torso (Blaugrana striped chest + shoulders + collar + head)
    this.torsoGroup = new THREE.Group();
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.54, 0.24), blueKitMat);
    chest.position.y = 0.28;
    chest.castShadow = true;
    this.torsoGroup.add(chest);

    // Garnet vertical chest stripes
    [-0.12, 0.12].forEach((sx) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.542, 0.246), garnetKitMat);
      stripe.position.set(sx, 0.28, 0);
      this.torsoGroup.add(stripe);
    });

    // Gold collar trim + back #10 crest bar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 14), goldTrimMat);
    collar.position.set(0, 0.56, 0);
    this.torsoGroup.add(collar);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.1, 12), skinMat);
    neck.position.set(0, 0.61, 0);
    this.torsoGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 20), skinMat);
    head.position.set(0, 0.74, 0.01);
    head.castShadow = true;
    this.torsoGroup.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 0.76, -0.01);
    hair.rotation.x = -0.2;
    this.torsoGroup.add(hair);

    // Shorts pelvis block
    const shortsBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.24), blueKitMat);
    shortsBase.position.y = -0.04;
    shortsBase.castShadow = true;
    this.torsoGroup.add(shortsBase);

    this.hipPivot.add(this.torsoGroup);

    // Arms
    const buildArm = (side: number) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.27, 0.49, 0);

      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.12, 6, 10), garnetKitMat);
      sleeve.position.y = -0.08;
      sleeve.castShadow = true;
      armPivot.add(sleeve);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.28, 6, 10), skinMat);
      forearm.position.y = -0.3;
      forearm.castShadow = true;
      armPivot.add(forearm);

      this.torsoGroup.add(armPivot);
      return armPivot;
    };

    this.leftArmPivot = buildArm(-1);
    this.rightArmPivot = buildArm(1);

    // Legs (with shorts leg, skin knee, Blaugrana sock, and cleat)
    const buildLeg = (side: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.12, -0.05, 0);

      const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.24, 12), blueKitMat);
      shortLeg.position.y = -0.13;
      shortLeg.castShadow = true;
      legPivot.add(shortLeg);

      const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.16, 12), skinMat);
      knee.position.y = -0.32;
      knee.castShadow = true;
      legPivot.add(knee);

      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.36, 12), garnetKitMat);
      sock.position.y = -0.57;
      sock.castShadow = true;
      legPivot.add(sock);

      const sockBand = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 12), blueKitMat);
      sockBand.position.y = -0.43;
      legPivot.add(sockBand);

      const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.25), cleatMat);
      cleat.position.set(0, -0.8, -0.045);
      cleat.castShadow = true;
      legPivot.add(cleat);

      this.hipPivot.add(legPivot);
      return legPivot;
    };

    this.leftLegPivot = buildLeg(-1);
    this.rightLegPivot = buildLeg(1);

    // Grounded Contact Shadow
    this.shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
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

    // 3D Aiming Reticle at Goal Plane
    this.reticleGroup = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.31, 32),
      new THREE.MeshBasicMaterial({ color: 0xedbb00, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    this.reticleRing = new THREE.Mesh(
      new THREE.CircleGeometry(0.075, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    const crossH = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.03),
      new THREE.MeshBasicMaterial({ color: 0xedbb00, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    const crossV = new THREE.Mesh(
      new THREE.PlaneGeometry(0.03, 0.72),
      new THREE.MeshBasicMaterial({ color: 0xedbb00, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    this.reticleGroup.add(outerRing, this.reticleRing, crossH, crossV);
    this.reticleGroup.position.set(0, 1.2, PITCH_CONFIG.goalZ + 0.06);

    // Subtle trajectory preview curve line
    const segs = 24;
    this.curvePositions = new Float32Array((segs + 1) * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(this.curvePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xedbb00,
      transparent: true,
      opacity: 0.52,
    });
    this.curveLine = new THREE.Line(lineGeo, lineMat);

    this.reset();
  }

  public addToScene(scene: THREE.Scene): void {
    scene.add(this.root);
    scene.add(this.reticleGroup);
    scene.add(this.curveLine);
  }

  public setAimVisuals(
    visible: boolean,
    aimX: number,
    aimY: number,
    powerRatio: number,
    techniqueId: ShotTechniqueId,
    showCurveGuide: boolean
  ): void {
    this.reticleGroup.visible = visible;
    this.reticleGroup.position.set(aimX, aimY, PITCH_CONFIG.goalZ + 0.07);

    const tech = SHOT_TECHNIQUES[techniqueId];
    (this.reticleRing.material as THREE.MeshBasicMaterial).color.set(tech.accentHex);

    // Scale reticle slightly to reflect shot spread cone
    const spreadScale = 0.8 + (tech.spreadDegrees / 2.6) * 0.55;
    this.reticleGroup.scale.setScalar(spreadScale);

    // Update trajectory curve preview
    this.curveLine.visible = visible && showCurveGuide;
    if (this.curveLine.visible) {
      const segs = 24;
      const startZ = PITCH_CONFIG.penaltySpotZ;
      const endZ = PITCH_CONFIG.goalZ + 0.07;
      const curlSign = aimX >= 0 ? 1 : -1;
      const curveOffset = tech.curveAccel * 0.08 * (0.55 + powerRatio * 0.45) * curlSign;

      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const z = THREE.MathUtils.lerp(startZ, endZ, t);
        const arcLift = Math.sin(t * Math.PI) * (0.28 + (aimY / 3.0) * 0.35);
        const bend = Math.sin(t * Math.PI) * curveOffset;
        const x = THREE.MathUtils.lerp(0, aimX, t) - bend * 0.55;
        const y = THREE.MathUtils.lerp(PITCH_CONFIG.ballRadius, aimY, t) + arcLift;

        this.curvePositions[i * 3] = x;
        this.curvePositions[i * 3 + 1] = Math.max(0.05, y);
        this.curvePositions[i * 3 + 2] = z;
      }
      this.curveLine.geometry.attributes.position.needsUpdate = true;
      (this.curveLine.material as THREE.LineBasicMaterial).color.set(tech.accentHex);
    }
  }

  public setPose(pose: PlayerPoseState): void {
    this.pose = pose;
    this.animTime = 0;
  }

  public reset(): void {
    this.pose = 'idle';
    this.animTime = 0;
    this.root.position.copy(this.startPos);
    this.root.rotation.set(0, -0.35, 0);
    this.hipPivot.position.y = 0.92;
    this.torsoGroup.rotation.set(0, 0, 0);
    this.leftLegPivot.rotation.set(0, 0, 0);
    this.rightLegPivot.rotation.set(0, 0, 0);
    this.leftArmPivot.rotation.set(0, 0, 0.14);
    this.rightArmPivot.rotation.set(0, 0, -0.14);
  }

  public update(dt: number, elapsedTime: number): void {
    this.animTime += dt;

    if (this.pose === 'idle') {
      const breathe = Math.sin(elapsedTime * 2.6) * 0.015;
      this.hipPivot.position.y = 0.92 + breathe;
      this.torsoGroup.rotation.x = 0.06;
      this.leftLegPivot.rotation.set(0.06, 0, 0.04);
      this.rightLegPivot.rotation.set(-0.08, 0, -0.04);
      this.leftArmPivot.rotation.set(0.1, 0, 0.18 + breathe);
      this.rightArmPivot.rotation.set(-0.05, 0, -0.18 - breathe);
      this.root.position.lerp(this.startPos, 1 - Math.exp(-10 * dt));
    } else if (this.pose === 'runup') {
      // Total runup ~0.58s: 0..0.38s approach, 0.38..0.52s kick strike, >0.52s follow-through
      const t = Math.min(1, this.animTime / 0.45);
      this.root.position.lerpVectors(this.startPos, this.kickPos, THREE.MathUtils.smoothstep(t, 0, 1));
      this.root.rotation.y = THREE.MathUtils.lerp(-0.35, -0.08, t);

      if (this.animTime < 0.32) {
        const stride = Math.sin(this.animTime * 22);
        this.leftLegPivot.rotation.x = stride * 0.55;
        this.rightLegPivot.rotation.x = -stride * 0.55;
        this.leftArmPivot.rotation.x = -stride * 0.5;
        this.rightArmPivot.rotation.x = stride * 0.5;
        this.torsoGroup.rotation.x = 0.18;
      } else if (this.animTime < 0.42) {
        // Wind-up backswing
        const w = (this.animTime - 0.32) / 0.1;
        this.leftLegPivot.rotation.x = 0.18; // Planted foot
        this.rightLegPivot.rotation.x = -0.95 * w; // Cocked back
        this.torsoGroup.rotation.x = 0.08;
        this.torsoGroup.rotation.z = 0.14 * w;
        this.leftArmPivot.rotation.set(0.35, 0, 0.65);
        this.rightArmPivot.rotation.set(-0.2, 0, -0.35);
      } else {
        // Snap kick follow-through
        const k = Math.min(1, (this.animTime - 0.42) / 0.16);
        this.leftLegPivot.rotation.x = 0.15;
        this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(-0.95, 1.15, k);
        this.torsoGroup.rotation.x = THREE.MathUtils.lerp(0.08, -0.14, k);
        this.torsoGroup.rotation.z = THREE.MathUtils.lerp(0.14, 0.22, k);
        this.leftArmPivot.rotation.set(-0.3, 0, 0.72);
        this.rightArmPivot.rotation.set(0.45, 0, -0.4);
      }
    } else if (this.pose === 'celebrate') {
      const jump = Math.abs(Math.sin(this.animTime * 6.5)) * 0.35;
      this.hipPivot.position.y = 0.92 + jump;
      this.leftArmPivot.rotation.set(-2.5, 0, 0.45);
      this.rightArmPivot.rotation.set(-2.6, 0, -0.45);
      this.torsoGroup.rotation.set(-0.1, 0, 0);
      this.leftLegPivot.rotation.x = -jump * 0.9;
      this.rightLegPivot.rotation.x = -jump * 0.9;
    } else if (this.pose === 'disappointed') {
      this.hipPivot.position.y = 0.88;
      this.torsoGroup.rotation.set(0.28, 0, 0);
      this.leftArmPivot.rotation.set(0.2, 0, 0.42);
      this.rightArmPivot.rotation.set(0.2, 0, -0.42);
      this.leftLegPivot.rotation.x = 0;
      this.rightLegPivot.rotation.x = 0;
    }
  }
}
