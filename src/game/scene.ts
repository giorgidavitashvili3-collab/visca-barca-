import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PITCH_CONFIG } from './settings';
import { createProceduralTextures, ProceduralTextures } from './textures';

export type CameraMode = 'MENU' | 'AIMING' | 'RUNUP' | 'ACTION' | 'OUTCOME';

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3(0, 1.2, 0);
const _dummy = new THREE.Object3D();

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  );
}

export class StadiumScene {
  public readonly isSoftwareGl: boolean;
  public readonly isMobile: boolean;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly textures: ProceduralTextures;

  private container: HTMLElement;
  private pmremEnvTex: THREE.Texture | null = null;
  private backNetMesh: THREE.Mesh;
  private backNetBasePositions: Float32Array;
  private netRippleTime = 0;
  private netRippleCenter = new THREE.Vector2(0, 1.2);
  private netRippleStrength = 0;

  private crowdMesh: THREE.InstancedMesh;
  private crowdBasePositions: { x: number; y: number; z: number; phase: number }[] = [];
  private crowdExcitement = 0;

  private aimPlaneMesh: THREE.Mesh;
  private resizeObserver: ResizeObserver;
  private onContextLostCallback?: () => void;

  constructor(container: HTMLElement, onContextLost?: () => void) {
    this.container = container;
    this.onContextLostCallback = onContextLost;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.isMobile = detectMobileDevice();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isMobile,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const maxDpr = this.isMobile ? 1.5 : 2.0;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060b19);
    this.scene.fog = new THREE.FogExp2(0x060b19, 0.009);

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 260);
    this.camera.position.set(0.7, 2.35, 16.5);
    _camLookCurrent.set(0, 1.2, 0);
    this.camera.lookAt(_camLookCurrent);

    // Studio/stadium environment reflections for metallic posts and leather ball sheen
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnvTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnvTex;
    pmremGenerator.dispose();

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAnisotropy);

    this.setupLighting();
    this.buildPitch();
    const netResult = this.buildGoal();
    this.backNetMesh = netResult.backNetMesh;
    this.backNetBasePositions = netResult.basePositions;

    const crowdResult = this.buildStadiumAndCrowd();
    this.crowdMesh = crowdResult.crowdMesh;
    this.crowdBasePositions = crowdResult.basePositions;

    // Invisible raycast target plane aligned with the goal mouth for accurate aiming
    this.aimPlaneMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.aimPlaneMesh.position.set(0, 2.2, PITCH_CONFIG.goalZ);
    this.aimPlaneMesh.layers.set(1);
    this.scene.add(this.aimPlaneMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.onContextLostCallback?.();
  };

  public getAimPlane(): THREE.Mesh {
    return this.aimPlaneMesh;
  }

  private setupLighting(): void {
    // Cool night sky / warm turf hemisphere fill
    const hemi = new THREE.HemisphereLight(0x88b4ff, 0x163820, 0.72);
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    // Primary stadium floodlight key (warm-neutral) casting shadows across penalty box
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.1);
    keyLight.position.set(16, 28, 18);
    keyLight.target.position.set(0, 0, 5);
    this.scene.add(keyLight.target);
    if (!this.isSoftwareGl) {
      const shadowSize = this.isMobile ? 1024 : 2048;
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = shadowSize;
      keyLight.shadow.mapSize.height = shadowSize;
      keyLight.shadow.camera.near = 4;
      keyLight.shadow.camera.far = 75;
      keyLight.shadow.camera.left = -16;
      keyLight.shadow.camera.right = 16;
      keyLight.shadow.camera.top = 16;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    // Opposite floodlight fill (cooler tint for athletic contrast)
    const fillLight = new THREE.DirectionalLight(0xbcd4ff, 1.05);
    fillLight.position.set(-20, 22, 12);
    this.scene.add(fillLight);

    // Rim backlight behind goal to separate Gigi, ball, and keeper from stands
    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.95);
    rimLight.position.set(0, 14, -22);
    this.scene.add(rimLight);
  }

  private buildPitch(): void {
    // Main lush pitch surface
    const pitchGeo = new THREE.PlaneGeometry(88, 128);
    const pitchMat = new THREE.MeshStandardMaterial({
      map: this.textures.pitchMap,
      roughness: 0.88,
      metalness: 0.02,
    });
    const pitch = new THREE.Mesh(pitchGeo, pitchMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(0, 0, 22);
    pitch.receiveShadow = true;
    this.scene.add(pitch);

    // Outer stadium apron (dark synthetic track border around turf)
    const apronGeo = new THREE.PlaneGeometry(160, 190);
    const apronMat = new THREE.MeshStandardMaterial({
      color: 0x0d1b36,
      roughness: 0.92,
      metalness: 0.05,
    });
    const apron = new THREE.Mesh(apronGeo, apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, -0.02, 18);
    apron.receiveShadow = true;
    this.scene.add(apron);

    // Crisp white pitch lines (offset +0.015 on Y + polygonOffset to prevent z-fighting)
    const lineMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.65,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const addLine = (w: number, d: number, x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.015, z);
      m.receiveShadow = true;
      this.scene.add(m);
    };

    const lw = 0.12;
    // Goal line & sidelines
    addLine(68, lw, 0, 0);
    addLine(lw, 105, -34, 52.5);
    addLine(lw, 105, 34, 52.5);

    // 6-yard goal area (18.32m x 5.5m)
    addLine(18.32 + lw, lw, 0, 5.5);
    addLine(lw, 5.5, -9.16, 2.75);
    addLine(lw, 5.5, 9.16, 2.75);

    // 18-yard penalty area (40.32m x 16.5m)
    addLine(40.32 + lw, lw, 0, 16.5);
    addLine(lw, 16.5, -20.16, 8.25);
    addLine(lw, 16.5, 20.16, 8.25);

    // Penalty spot (radius 0.15m)
    const spotGeo = new THREE.CircleGeometry(0.16, 24);
    const spotMesh = new THREE.Mesh(spotGeo, lineMat);
    spotMesh.rotation.x = -Math.PI / 2;
    spotMesh.position.set(0, 0.018, PITCH_CONFIG.penaltySpotZ);
    this.scene.add(spotMesh);

    // Penalty arc (radius 9.15m centered at penalty spot, outside 16.5m box)
    // Angle where z = 16.5 intersects circle at z=11: dz = 5.5 => cos(theta) = 5.5 / 9.15
    const halfAngle = Math.acos(5.5 / 9.15);
    const arcGeo = new THREE.RingGeometry(
      9.15 - lw / 2,
      9.15 + lw / 2,
      40,
      1,
      Math.PI / 2 - halfAngle,
      halfAngle * 2
    );
    const arcMesh = new THREE.Mesh(arcGeo, lineMat);
    arcMesh.rotation.x = -Math.PI / 2;
    arcMesh.position.set(0, 0.016, PITCH_CONFIG.penaltySpotZ);
    this.scene.add(arcMesh);
  }

  private buildGoal(): { backNetMesh: THREE.Mesh; basePositions: Float32Array } {
    const goalGroup = new THREE.Group();
    const { goalWidth, goalHeight, goalDepth, postRadius, goalZ } = PITCH_CONFIG;
    const halfW = goalWidth / 2;

    const postMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.22,
      metalness: 0.45,
    });

    // Left & Right vertical goalposts
    const postGeo = new THREE.CylinderGeometry(postRadius, postRadius, goalHeight, 20);
    const leftPost = new THREE.Mesh(postGeo, postMat);
    leftPost.position.set(-halfW, goalHeight / 2, goalZ);
    leftPost.castShadow = true;
    goalGroup.add(leftPost);

    const rightPost = new THREE.Mesh(postGeo, postMat);
    rightPost.position.set(halfW, goalHeight / 2, goalZ);
    rightPost.castShadow = true;
    goalGroup.add(rightPost);

    // Crossbar
    const barGeo = new THREE.CylinderGeometry(postRadius, postRadius, goalWidth + postRadius * 2, 20);
    const crossbar = new THREE.Mesh(barGeo, postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, goalHeight, goalZ);
    crossbar.castShadow = true;
    goalGroup.add(crossbar);

    // Corner joint spheres for crisp finish
    const cornerGeo = new THREE.SphereGeometry(postRadius * 1.05, 16, 16);
    [-halfW, halfW].forEach((x) => {
      const cap = new THREE.Mesh(cornerGeo, postMat);
      cap.position.set(x, goalHeight, goalZ);
      goalGroup.add(cap);
    });

    // Rear support frame (ground bar + angled stanchions in Blaugrana dark metal)
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.72,
    });

    const groundBackBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, goalWidth, 12),
      frameMat
    );
    groundBackBar.rotation.z = Math.PI / 2;
    groundBackBar.position.set(0, 0.035, goalZ - goalDepth);
    goalGroup.add(groundBackBar);

    [-halfW, halfW].forEach((x) => {
      const sideGround = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, goalDepth, 12),
        frameMat
      );
      sideGround.rotation.x = Math.PI / 2;
      sideGround.position.set(x, 0.035, goalZ - goalDepth / 2);
      goalGroup.add(sideGround);

      const topSupport = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, goalDepth * 0.75, 12),
        frameMat
      );
      topSupport.rotation.x = Math.PI / 2;
      topSupport.position.set(x, goalHeight - 0.04, goalZ - (goalDepth * 0.75) / 2);
      goalGroup.add(topSupport);

      // Angled rear vertical stanchion
      const diagLen = Math.hypot(goalHeight, goalDepth * 0.25);
      const diag = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, diagLen, 12),
        frameMat
      );
      diag.position.set(x, goalHeight / 2, goalZ - goalDepth * 0.875);
      diag.rotation.x = -Math.atan2(goalDepth * 0.25, goalHeight);
      goalGroup.add(diag);
    });

    // Net Material
    const netMat = new THREE.MeshStandardMaterial({
      map: this.textures.netMap,
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.0,
      opacity: 0.92,
    });

    // Subdivided Back Net for real-time impact ripple deformation
    const backNetGeo = new THREE.PlaneGeometry(goalWidth, goalHeight, 24, 12);
    const basePositions = new Float32Array(backNetGeo.attributes.position.array);
    const backNetMesh = new THREE.Mesh(backNetGeo, netMat);
    backNetMesh.position.set(0, goalHeight / 2, goalZ - goalDepth + 0.05);
    goalGroup.add(backNetMesh);

    // Side & Top Nets
    const sideNetGeo = new THREE.PlaneGeometry(goalDepth, goalHeight, 6, 8);
    const leftNet = new THREE.Mesh(sideNetGeo, netMat);
    leftNet.rotation.y = Math.PI / 2;
    leftNet.position.set(-halfW, goalHeight / 2, goalZ - goalDepth / 2);
    goalGroup.add(leftNet);

    const rightNet = new THREE.Mesh(sideNetGeo, netMat);
    rightNet.rotation.y = -Math.PI / 2;
    rightNet.position.set(halfW, goalHeight / 2, goalZ - goalDepth / 2);
    goalGroup.add(rightNet);

    const topNetGeo = new THREE.PlaneGeometry(goalWidth, goalDepth, 12, 4);
    const topNet = new THREE.Mesh(topNetGeo, netMat);
    topNet.rotation.x = Math.PI / 2;
    topNet.position.set(0, goalHeight, goalZ - goalDepth / 2);
    goalGroup.add(topNet);

    this.scene.add(goalGroup);
    return { backNetMesh, basePositions };
  }

  private buildStadiumAndCrowd(): {
    crowdMesh: THREE.InstancedMesh;
    basePositions: { x: number; y: number; z: number; phase: number }[];
  } {
    // Blaugrana LED perimeter ad boards behind the goal & along sidelines
    const adMat = new THREE.MeshStandardMaterial({
      map: this.textures.adBoardMap,
      emissive: new THREE.Color(0x1e293b),
      emissiveMap: this.textures.adBoardMap,
      emissiveIntensity: 0.55,
      roughness: 0.4,
      metalness: 0.1,
    });

    const backAdBoard = new THREE.Mesh(new THREE.BoxGeometry(46, 1.05, 0.25), adMat);
    backAdBoard.position.set(0, 0.525, -4.8);
    this.scene.add(backAdBoard);

    const leftAdBoard = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.05, 42), adMat);
    leftAdBoard.position.set(-24, 0.525, 16);
    this.scene.add(leftAdBoard);

    const rightAdBoard = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.05, 42), adMat);
    rightAdBoard.position.set(24, 0.525, 16);
    this.scene.add(rightAdBoard);

    // Multi-tiered Blaugrana Stadium Stands behind & flanking the goal
    const standNavyMat = new THREE.MeshStandardMaterial({
      color: 0x0b2559,
      roughness: 0.85,
      metalness: 0.08,
    });
    const standGarnetMat = new THREE.MeshStandardMaterial({
      color: 0x6f0830,
      roughness: 0.85,
      metalness: 0.08,
    });
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.9,
      metalness: 0.1,
    });

    const tierCount = 10;
    const basePositions: { x: number; y: number; z: number; phase: number }[] = [];

    // North Stand (behind the goal)
    for (let t = 0; t < tierCount; t++) {
      const y = 1.4 + t * 0.95;
      const z = -9.5 - t * 1.45;
      const mat = t % 3 === 1 ? standGarnetMat : standNavyMat;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(64, 0.9, 1.48), mat);
      tier.position.set(0, y, z);
      tier.receiveShadow = true;
      this.scene.add(tier);

      for (let x = -28; x <= 28; x += 2.1) {
        if (Math.random() > 0.18) {
          basePositions.push({
            x: x + (Math.random() - 0.5) * 0.4,
            y: y + 0.85,
            z: z + 0.15,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
    }

    // Upper stadium roof fascia & canopy beam
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(68, 1.4, 14), concreteMat);
    canopy.position.set(0, 14.5, -18.5);
    this.scene.add(canopy);

    // West & East Side Stands
    [-1, 1].forEach((side) => {
      for (let t = 0; t < 8; t++) {
        const y = 1.4 + t * 0.95;
        const x = side * (29 + t * 1.45);
        const mat = t % 3 === 1 ? standGarnetMat : standNavyMat;
        const tier = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.9, 54), mat);
        tier.position.set(x, y, 12);
        this.scene.add(tier);

        for (let z = -6; z <= 32; z += 2.6) {
          if (Math.random() > 0.25) {
            basePositions.push({
              x: x - side * 0.15,
              y: y + 0.85,
              z: z + (Math.random() - 0.5) * 0.4,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }
      }
    });

    // 4 Towering Floodlight Pylons in stadium corners
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.7,
    });
    const floodBankMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xfff6dc),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });

    const pylonCoords: [number, number][] = [
      [-34, -22],
      [34, -22],
      [-36, 38],
      [36, 38],
    ];
    pylonCoords.forEach(([px, pz]) => {
      const pylon = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 26, 10), pylonMat);
      pole.position.y = 13;
      pylon.add(pole);

      const head = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.4, 0.6), floodBankMat);
      head.position.y = 26;
      head.lookAt(-px, 0, 8 - pz);
      pylon.add(head);

      pylon.position.set(px, 0, pz);
      this.scene.add(pylon);
    });

    // Instanced Animated Spectators
    const spectatorGeo = new THREE.CapsuleGeometry(0.22, 0.42, 4, 8);
    const spectatorMat = new THREE.MeshStandardMaterial({
      roughness: 0.78,
      metalness: 0.05,
    });
    const crowdMesh = new THREE.InstancedMesh(spectatorGeo, spectatorMat, basePositions.length);
    const palette = [
      new THREE.Color(0x004d98), // Barça blue
      new THREE.Color(0xa50044), // Garnet
      new THREE.Color(0xedbb00), // Gold
      new THREE.Color(0xe2e8f0), // White
      new THREE.Color(0x1e3a8a), // Deep navy
    ];

    basePositions.forEach((pos, idx) => {
      _dummy.position.set(pos.x, pos.y, pos.z);
      const scale = 0.88 + Math.random() * 0.24;
      _dummy.scale.set(scale, scale, scale);
      _dummy.updateMatrix();
      crowdMesh.setMatrixAt(idx, _dummy.matrix);
      crowdMesh.setColorAt(idx, palette[idx % palette.length]);
    });
    crowdMesh.instanceMatrix.needsUpdate = true;
    if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
    crowdMesh.computeBoundingSphere();
    this.scene.add(crowdMesh);

    return { crowdMesh, basePositions };
  }

  public triggerNetRipple(hitX: number, hitY: number): void {
    this.netRippleCenter.set(hitX, hitY - PITCH_CONFIG.goalHeight / 2);
    this.netRippleTime = 0;
    this.netRippleStrength = 0.55;
  }

  public triggerCrowdExcitement(amount = 1.0): void {
    this.crowdExcitement = Math.min(1.4, amount);
  }

  public updateEnvironment(dt: number, elapsedTime: number): void {
    // Animate Back Net Ripple
    if (this.netRippleStrength > 0.002) {
      this.netRippleTime += dt;
      this.netRippleStrength *= Math.exp(-3.4 * dt);
      const posAttr = this.backNetMesh.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = this.backNetBasePositions[i * 3];
        const by = this.backNetBasePositions[i * 3 + 1];
        const bz = this.backNetBasePositions[i * 3 + 2];

        const dist = Math.hypot(bx - this.netRippleCenter.x, by - this.netRippleCenter.y);
        // Pin outer frame edges so the net stays anchored to posts
        const edgeMask =
          Math.max(0, 1 - Math.abs(bx) / (PITCH_CONFIG.goalWidth / 2)) *
          Math.max(0, 1 - Math.abs(by) / (PITCH_CONFIG.goalHeight / 2));

        const wave =
          Math.exp(-dist * 1.1) *
          Math.cos(dist * 3.8 - this.netRippleTime * 18) *
          this.netRippleStrength *
          (0.35 + 0.65 * edgeMask);
        arr[i * 3 + 2] = bz - Math.abs(wave) - wave * 0.35;
      }
      posAttr.needsUpdate = true;
    }

    // Animate Stadium Crowd Cheer Wave
    if (this.crowdExcitement > 0.01) {
      this.crowdExcitement *= Math.exp(-0.85 * dt);
    }
    const amp = 0.04 + this.crowdExcitement * 0.28;
    const speed = 3.2 + this.crowdExcitement * 9.5;
    for (let i = 0; i < this.crowdBasePositions.length; i++) {
      const p = this.crowdBasePositions[i];
      const bounce = Math.max(0, Math.sin(elapsedTime * speed + p.phase)) * amp;
      _dummy.position.set(p.x, p.y + bounce, p.z);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      this.crowdMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.crowdMesh.instanceMatrix.needsUpdate = true;
  }

  public updateCamera(
    dt: number,
    elapsedTime: number,
    mode: CameraMode,
    aimX: number,
    aimY: number,
    ballPos: THREE.Vector3,
    sensitivity: number
  ): void {
    let dampLambda = 5.5;

    if (mode === 'MENU') {
      // Gentle behind-the-player penalty showcase sway looking toward the goal
      const swayX = Math.sin(elapsedTime * 0.28) * 3.1;
      const swayY = 2.65 + Math.sin(elapsedTime * 0.4) * 0.25;
      _camTargetPos.set(swayX, swayY, 17.6);
      _camTargetLook.set(0, 1.25, 2.0);
      dampLambda = 3.2;
    } else if (mode === 'AIMING' || mode === 'RUNUP') {
      const px = aimX * 0.14 * sensitivity;
      const py = (aimY - 1.2) * 0.08 * sensitivity;
      _camTargetPos.set(0.35 + px, 2.25 + py, 16.3);
      _camTargetLook.set(aimX * 0.32, 1.15 + (aimY - 1.2) * 0.22, 0.5);
      dampLambda = mode === 'RUNUP' ? 4.5 : 8.0;
    } else if (mode === 'ACTION') {
      const progress = THREE.MathUtils.clamp((11 - ballPos.z) / 11, 0, 1);
      _camTargetPos.set(
        THREE.MathUtils.lerp(0.4, ballPos.x * 0.48, progress),
        THREE.MathUtils.lerp(2.3, 2.0 + ballPos.y * 0.2, progress),
        THREE.MathUtils.lerp(16.0, 9.2, progress)
      );
      _camTargetLook.set(ballPos.x * 0.65, Math.max(0.7, ballPos.y * 0.65), Math.max(-1.0, ballPos.z * 0.45));
      dampLambda = 7.5;
    } else {
      // OUTCOME dramatic finish angle
      _camTargetPos.set(ballPos.x * 0.55 + 1.8, 2.15, 8.6);
      _camTargetLook.set(ballPos.x * 0.6, 1.15, -0.4);
      dampLambda = 3.6;
    }

    const alpha = 1 - Math.exp(-dampLambda * dt);
    this.camera.position.lerp(_camTargetPos, alpha);
    _camLookCurrent.lerp(_camTargetLook, alpha);
    this.camera.lookAt(_camLookCurrent);
  }

  public resize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.textures.dispose();
    if (this.pmremEnvTex) {
      this.pmremEnvTex.dispose();
    }
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
