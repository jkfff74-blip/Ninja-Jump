import { GameSettings, RunnerId, SaveData } from './types';

const STORAGE_KEY = 'coin_run_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.45,
  sfxVolume: 0.75,
  screenShake: true,
  touchControls: 'auto',
};

export const DEFAULT_SAVE_DATA: SaveData = {
  bestScore: 0,
  bestDistance: 0,
  totalCoins: 0,
  totalRuns: 0,
  totalDistance: 0,
  unlockedRunners: ['volt'],
  selectedRunner: 'volt',
  settings: { ...DEFAULT_SETTINGS },
};

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredCloneSave(DEFAULT_SAVE_DATA);
    const parsed = JSON.parse(raw) as Partial<SaveData>;

    const validRunnerIds: RunnerId[] = ['volt', 'ember', 'jade', 'aurelia'];
    const unlockedRunners: RunnerId[] = Array.isArray(parsed.unlockedRunners)
      ? Array.from(
          new Set([
            'volt' as RunnerId,
            ...parsed.unlockedRunners.filter((id): id is RunnerId =>
              validRunnerIds.includes(id as RunnerId)
            ),
          ])
        )
      : ['volt'];

    const selectedRunner: RunnerId =
      parsed.selectedRunner && unlockedRunners.includes(parsed.selectedRunner)
        ? parsed.selectedRunner
        : 'volt';

    return {
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? Math.floor(parsed.bestScore) : 0,
      bestDistance: typeof parsed.bestDistance === 'number' && parsed.bestDistance >= 0 ? Math.floor(parsed.bestDistance) : 0,
      totalCoins: typeof parsed.totalCoins === 'number' && parsed.totalCoins >= 0 ? Math.floor(parsed.totalCoins) : 0,
      totalRuns: typeof parsed.totalRuns === 'number' && parsed.totalRuns >= 0 ? Math.floor(parsed.totalRuns) : 0,
      totalDistance: typeof parsed.totalDistance === 'number' && parsed.totalDistance >= 0 ? Math.floor(parsed.totalDistance) : 0,
      unlockedRunners,
      selectedRunner,
      settings: {
        musicEnabled: parsed.settings?.musicEnabled ?? DEFAULT_SETTINGS.musicEnabled,
        sfxEnabled: parsed.settings?.sfxEnabled ?? DEFAULT_SETTINGS.sfxEnabled,
        musicVolume:
          typeof parsed.settings?.musicVolume === 'number'
            ? clamp01(parsed.settings.musicVolume)
            : DEFAULT_SETTINGS.musicVolume,
        sfxVolume:
          typeof parsed.settings?.sfxVolume === 'number'
            ? clamp01(parsed.settings.sfxVolume)
            : DEFAULT_SETTINGS.sfxVolume,
        screenShake: parsed.settings?.screenShake ?? DEFAULT_SETTINGS.screenShake,
        touchControls:
          parsed.settings?.touchControls === 'auto' ||
          parsed.settings?.touchControls === 'always' ||
          parsed.settings?.touchControls === 'off'
            ? parsed.settings.touchControls
            : DEFAULT_SETTINGS.touchControls,
      },
    };
  } catch {
    return structuredCloneSave(DEFAULT_SAVE_DATA);
  }
}

export function saveGameData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function resetSaveData(): SaveData {
  const fresh = structuredCloneSave(DEFAULT_SAVE_DATA);
  saveGameData(fresh);
  return fresh;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function structuredCloneSave(data: SaveData): SaveData {
  return {
    ...data,
    unlockedRunners: [...data.unlockedRunners],
    settings: { ...data.settings },
  };
}
