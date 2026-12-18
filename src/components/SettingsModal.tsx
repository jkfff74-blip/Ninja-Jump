import React, { useState } from 'react';
import { Trash2, Volume2, X } from 'lucide-react';
import { GameSettings, TouchControlMode } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  totalRuns: number;
  totalDistance: number;
  onUpdateSettings: (next: GameSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  totalRuns,
  totalDistance,
  onUpdateSettings,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggle = (key: 'musicEnabled' | 'sfxEnabled' | 'screenShake') => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  const setVolume = (key: 'musicVolume' | 'sfxVolume', value: number) => {
    onUpdateSettings({
      ...settings,
      [key]: value,
    });
  };

  const setTouchMode = (mode: TouchControlMode) => {
    onUpdateSettings({
      ...settings,
      touchControls: mode,
    });
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/85">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700/90 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 text-sky-400" />
            <h2 className="font-display text-xl font-bold text-white">Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5 overflow-y-auto">
          {/* Music Toggle + Slider */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-100">Background Music</span>
              <button
                type="button"
                onClick={() => toggle('musicEnabled')}
                className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  settings.musicEnabled
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.musicEnabled ? 'On' : 'Off'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              disabled={!settings.musicEnabled}
              onChange={(e) => setVolume('musicVolume', parseFloat(e.target.value))}
              aria-label="Music volume"
              className="w-full accent-sky-400 cursor-pointer disabled:opacity-40"
            />
          </div>

          {/* SFX Toggle + Slider */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-100">Sound Effects</span>
              <button
                type="button"
                onClick={() => toggle('sfxEnabled')}
                className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  settings.sfxEnabled
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.sfxEnabled ? 'On' : 'Off'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              disabled={!settings.sfxEnabled}
              onChange={(e) => setVolume('sfxVolume', parseFloat(e.target.value))}
              aria-label="Sound effects volume"
              className="w-full accent-sky-400 cursor-pointer disabled:opacity-40"
            />
          </div>

          <div className="h-px bg-slate-800" />

          {/* Screen Shake */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-slate-100">Screen Shake</div>
              <div className="text-xs text-slate-400">Impact feedback on hits and boosts</div>
            </div>
            <button
              type="button"
              onClick={() => toggle('screenShake')}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                settings.screenShake
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {settings.screenShake ? 'On' : 'Off'}
            </button>
          </div>

          {/* Touch Action Buttons */}
          <div className="flex flex-col gap-2">
            <div>
              <div className="text-sm font-semibold text-slate-100">On-Screen Touch Pads</div>
              <div className="text-xs text-slate-400">Swipes always work during runs</div>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
              {(['auto', 'always', 'off'] as TouchControlMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTouchMode(mode)}
                  className={`h-9 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    settings.touchControls === mode
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-slate-800" />

          {/* Career Summary & Reset */}
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Runs: <strong className="text-slate-200 font-mono-num">{totalRuns}</strong> · Distance:{' '}
              <strong className="text-slate-200 font-mono-num">{totalDistance.toLocaleString()}m</strong>
            </span>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-rose-950/70 border border-slate-700 hover:border-rose-700/70 text-rose-300 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset Saved Progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="flex-1 h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
