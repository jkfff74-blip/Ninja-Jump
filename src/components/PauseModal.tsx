import React from 'react';
import { Home, Play, RotateCcw, Settings } from 'lucide-react';

interface PauseModalProps {
  score: number;
  distanceMeters: number;
  runCoins: number;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  score,
  distanceMeters,
  runCoins,
  onResume,
  onRestart,
  onOpenSettings,
  onMainMenu,
}) => {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700/90 shadow-2xl p-6 flex flex-col gap-5">
        <div className="text-center">
          <h2 className="font-display text-2xl font-extrabold text-white">Game Paused</h2>
          <div className="flex items-center justify-center gap-3 text-xs text-slate-400 mt-1.5 font-mono-num">
            <span>{score.toLocaleString()} pts</span>
            <span aria-hidden="true">·</span>
            <span>{distanceMeters}m</span>
            <span aria-hidden="true">·</span>
            <span className="text-yellow-300">{runCoins} coins</span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="h-12 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span>Resume Run</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="h-11 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="h-11 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="h-11 px-5 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
