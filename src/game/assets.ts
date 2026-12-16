import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type CharacterAnimRole = 'standing' | 'running' | 'jumping' | 'hit' | 'winning';

export interface ModelAssetSpec {
  key: string;
  fileName: string; // e.g. "assets/models/player.glb"
  kind: 'character' | 'environment';
}

export interface LoadedCharacterModel {
  scene: THREE.Group;
  mixer: THREE.AnimationMixer;
  availableAnimationNames: string[];
  actions: Partial<Record<CharacterAnimRole, THREE.AnimationAction>>;
}

export interface AssetLoadError {
  fileName: string;
  message: string;
}

export interface AssetManifest {
  character?: ModelAssetSpec;
  environment: ModelAssetSpec[];
}

// Procedural 3D characters and stadium are active by default (zero 404s).
// To use artist-made .glb/.gltf assets later, add their exact relative paths here.
export const DEFAULT_ASSET_MANIFEST: AssetManifest = {
  character: undefined,
  environment: [],
};

const ANIM_PATTERNS: Record<CharacterAnimRole, RegExp[]> = {
  standing: [/idle/i, /stand/i, /breathe/i, /ready/i],
  running: [/run/i, /sprint/i, /jog/i, /walk/i],
  jumping: [/jump/i, /kick/i, /dive/i, /leap/i],
  hit: [/hit/i, /hurt/i, /fall/i, /sad/i, /miss/i, /defeat/i],
  winning: [/win/i, /celebrat/i, /cheer/i, /victory/i, /dance/i],
};

export function mapClipNamesToRoles(
  clips: THREE.AnimationClip[]
): {
  availableAnimationNames: string[];
  matchedClips: Partial<Record<CharacterAnimRole, THREE.AnimationClip>>;
} {
  const availableAnimationNames = clips.map((c) => c.name);
  const matchedClips: Partial<Record<CharacterAnimRole, THREE.AnimationClip>> = {};

  (Object.keys(ANIM_PATTERNS) as CharacterAnimRole[]).forEach((role) => {
    const patterns = ANIM_PATTERNS[role];
    for (const pattern of patterns) {
      const found = clips.find((clip) => pattern.test(clip.name));
      if (found) {
        matchedClips[role] = found;
        break;
      }
    }
  });

  // Fallback to first clip for standing if nothing matched
  if (!matchedClips.standing && clips.length > 0) {
    matchedClips.standing = clips[0];
  }

  return { availableAnimationNames, matchedClips };
}

export async function loadOptionalModels(
  manifest: AssetManifest,
  onProgress: (fraction: number, label: string) => void
): Promise<{
  characterModel: LoadedCharacterModel | null;
  environmentModels: THREE.Group[];
  errors: AssetLoadError[];
}> {
  const specs: ModelAssetSpec[] = [
    ...(manifest.character ? [manifest.character] : []),
    ...manifest.environment,
  ];

  if (specs.length === 0) {
    return { characterModel: null, environmentModels: [], errors: [] };
  }

  const manager = new THREE.LoadingManager();
  const gltfLoader = new GLTFLoader(manager);
  const errors: AssetLoadError[] = [];
  let characterModel: LoadedCharacterModel | null = null;
  const environmentModels: THREE.Group[] = [];

  manager.onProgress = (_url, loaded, total) => {
    const ratio = total > 0 ? loaded / total : 1;
    onProgress(ratio, `Loading 3D models (${loaded}/${total})...`);
  };

  for (const spec of specs) {
    try {
      const gltf = await new Promise<GLTF>((resolve, reject) => {
        gltfLoader.load(
          spec.fileName,
          (data) => resolve(data),
          undefined,
          (err) => reject(err)
        );
      });

      gltf.scene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      if (spec.kind === 'character') {
        const mixer = new THREE.AnimationMixer(gltf.scene);
        const { availableAnimationNames, matchedClips } = mapClipNamesToRoles(gltf.animations);
        const actions: Partial<Record<CharacterAnimRole, THREE.AnimationAction>> = {};
        (Object.keys(matchedClips) as CharacterAnimRole[]).forEach((role) => {
          const clip = matchedClips[role];
          if (clip) {
            actions[role] = mixer.clipAction(clip);
          }
        });
        characterModel = {
          scene: gltf.scene,
          mixer,
          availableAnimationNames,
          actions,
        };
      } else {
        environmentModels.push(gltf.scene);
      }
    } catch {
      errors.push({
        fileName: spec.fileName,
        message: `Could not load 3D model "${spec.fileName}". Check that the file exists and is a valid .glb or .gltf asset.`,
      });
    }
  }

  return { characterModel, environmentModels, errors };
}
