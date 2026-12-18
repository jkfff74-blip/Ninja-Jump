import React from 'react';
import { BookOpen, Play, Settings, Users } from 'lucide-react';
import { getRunnerById } from '../game/runners';
import { SaveData } from '../game/types';
import { CoinRunLogo } from './CoinRunLogo';

interface MainMenuProps {
  saveData: SaveData;
  onPlay: () => void;
  onOpenRunners: () => void;
  onOpenInstructions: () => void;
  onOpenSettings: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  saveData,
  onPlay,
  onOpenRunners,
  onOpenInstructions,
  onOpenSettings,
}) => {
  const activeRunner = getRunnerById(saveData.selectedRunner);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-between px-4 py-8 sm:py-10 bg-gradient-to-b from-[#080c1d]/70 via-[#080c1d]/25 to-[#080c1d]/80">
      {/* Top Stats Strip (Unboxed clean metadata) */}
      <div className="w-full max-w-3xl flex items-center justify-between text-sm text-slate-200">
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Best Score</span>
            <span className="font-mono-num font-bold text-white text-base">
              {saveData.bestScore.toLocaleString()}
            </span>
          </div>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3.5 h-3.5 rounded-full bg-yellow-400 border border-amber-700" aria-hidden="true" />
            <span className="text-slate-400">Total Coins</span>
            <span className="font-mono-num font-bold text-yellow-300 text-base">
              {saveData.totalCoins.toLocaleString()}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open Settings"
          className="h-11 px-3.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-slate-200 inline-flex items-center gap-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Settings className="w-4 h-4 text-slate-300" />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </div>

      {/* Center Hero Title Lockup + Primary CTA */}
      <div className="flex flex-col items-center text-center gap-6 my-auto max-w-lg w-full">
        <CoinRunLogo />

        <p className="text-slate-200 text-sm sm:text-base max-w-md leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
          Dash across the skyway, leap over barriers, slide under laser gates, and bank coins at breaking speed.
        </p>

        {/* Primary Action */}
        <div className="flex flex-col items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={onPlay}
            className="w-full sm:w-64 h-14 px-8 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display font-extrabold text-xl tracking-wide shadow-[0_10px_30px_rgba(251,191,36,0.38)] inline-flex items-center justify-center gap-3 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-6 h-6 fill-slate-950" />
            <span>Play Run</span>
          </button>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-center">
            <button
              type="button"
              onClick={onOpenRunners}
              className="flex-1 sm:flex-initial h-11 px-4 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-slate-700 text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Users className="w-4 h-4 text-sky-400" />
              <span>Runners ({saveData.unlockedRunners.length}/4)</span>
            </button>

            <button
              type="button"
              onClick={onOpenInstructions}
              className="flex-1 sm:flex-initial h-11 px-4 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-slate-700 text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-amber-300" />
              <span>How to Play</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Flat Control Hint + Active Runner */}
      <div className="w-full max-w-3xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-slate-300">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">Active Runner:</span>
          <span className="font-semibold text-white">{activeRunner.name}</span>
        </div>
        <div className="text-slate-300 text-center">
          Space / Up Jump · Down Slide · Esc Pause · Swipe on Mobile
        </div>
      </div>
    </div>
  );
};
