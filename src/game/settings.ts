export type ShotTechniqueId = 'normal' | 'powerful' | 'curved' | 'precision';

export interface ShotTechniqueConfig {
  id: ShotTechniqueId;
  keyHint: string;
  name: string;
  shortName: string;
  description: string;
  minSpeed: number; // m/s
  maxSpeed: number; // m/s
  spreadDegrees: number; // angular error cone in degrees
  curveAccel: number; // lateral Magnus acceleration m/s^2 at full power
  loftFactor: number; // slight vertical compensation
  accentHex: string;
}

export interface UserSettings {
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  ambienceEnabled: boolean;
  ambienceVolume: number; // 0..1
  cameraSensitivity: number; // 0.4..1.8
  showCurveGuide: boolean;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  sfxEnabled: true,
  sfxVolume: 0.8,
  ambienceEnabled: true,
  ambienceVolume: 0.45,
  cameraSensitivity: 1.0,
  showCurveGuide: true,
};

export const SETTINGS_STORAGE_KEY = 'gscoresg_3d_settings_v1';

// Official FIFA pitch & goal coordinates (in meters, right-handed Three.js coordinates)
// Goal line is at Z = 0, Penalty spot is at Z = 11.0 (Gigi faces -Z toward the goal)
export const PITCH_CONFIG = {
  goalZ: 0,
  penaltySpotZ: 11.0,
  goalWidth: 7.32,
  goalHeight: 2.44,
  goalDepth: 2.1,
  postRadius: 0.06,
  ballRadius: 0.11,
  gravity: 9.81,
  airDrag: 0.016,
  aimMinX: -4.4,
  aimMaxX: 4.4,
  aimMinY: 0.14,
  aimMaxY: 3.1,
} as const;

export const SHOT_TECHNIQUES: Record<ShotTechniqueId, ShotTechniqueConfig> = {
  normal: {
    id: 'normal',
    keyHint: '1',
    name: 'Normal Shot',
    shortName: 'Normal',
    description: 'Balanced speed and steady accuracy. Reliable all-around penalty strike.',
    minSpeed: 21,
    maxSpeed: 29,
    spreadDegrees: 1.15,
    curveAccel: 0,
    loftFactor: 1.0,
    accentHex: '#3B82F6',
  },
  powerful: {
    id: 'powerful',
    keyHint: '2',
    name: 'Powerful Shot',
    shortName: 'Power',
    description: 'Blistering velocity to beat keeper reflexes, with higher spread risk near posts.',
    minSpeed: 27,
    maxSpeed: 37,
    spreadDegrees: 2.55,
    curveAccel: 1.2,
    loftFactor: 0.96,
    accentHex: '#DC2626',
  },
  curved: {
    id: 'curved',
    keyHint: '3',
    name: 'Curved Shot',
    shortName: 'Curve',
    description: 'High Magnus spin bends the ball around the keeper dive path. Aim wide to curl in.',
    minSpeed: 22,
    maxSpeed: 30,
    spreadDegrees: 1.45,
    curveAccel: 8.4,
    loftFactor: 1.02,
    accentHex: '#EDBB00',
  },
  precision: {
    id: 'precision',
    keyHint: '4',
    name: 'Precision Shot',
    shortName: 'Precision',
    description: 'Controlled pace with pinpoint placement for top bins and bottom corners.',
    minSpeed: 19,
    maxSpeed: 25.5,
    spreadDegrees: 0.35,
    curveAccel: 2.2,
    loftFactor: 1.04,
    accentHex: '#10B981',
  },
};

export const SHOT_TECHNIQUE_LIST: ShotTechniqueConfig[] = [
  SHOT_TECHNIQUES.normal,
  SHOT_TECHNIQUES.powerful,
  SHOT_TECHNIQUES.curved,
  SHOT_TECHNIQUES.precision,
];

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_USER_SETTINGS.sfxEnabled,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.min(1, Math.max(0, parsed.sfxVolume)) : DEFAULT_USER_SETTINGS.sfxVolume,
      ambienceEnabled: typeof parsed.ambienceEnabled === 'boolean' ? parsed.ambienceEnabled : DEFAULT_USER_SETTINGS.ambienceEnabled,
      ambienceVolume: typeof parsed.ambienceVolume === 'number' ? Math.min(1, Math.max(0, parsed.ambienceVolume)) : DEFAULT_USER_SETTINGS.ambienceVolume,
      cameraSensitivity: typeof parsed.cameraSensitivity === 'number' ? Math.min(1.8, Math.max(0.4, parsed.cameraSensitivity)) : DEFAULT_USER_SETTINGS.cameraSensitivity,
      showCurveGuide: typeof parsed.showCurveGuide === 'boolean' ? parsed.showCurveGuide : DEFAULT_USER_SETTINGS.showCurveGuide,
    };
  } catch {
    return { ...DEFAULT_USER_SETTINGS };
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
