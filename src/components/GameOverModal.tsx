import React from 'react';
import { Home, RotateCcw, Trophy } from 'lucide-react';
import { getRunnerById } from '../game/runners';
import { RunSummary } from '../game/types';

interface GameOverModalProps {
  summary: RunSummary;
  bestScore: number;
  totalCoins: number;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  bestScore,
  totalCoins,
  onRestart,
  onMainMenu,
}) => {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-slate-950/80">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700/90 shadow-2xl p-6 sm:p-7 flex flex-col gap-5">
        <div className="text-center">
          {summary.isNewBest ? (
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-amber-300 mb-1">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>NEW HIGH SCORE!</span>
            </div>
          ) : (
            <div className="text-xs font-semibold tracking-wider text-rose-400 mb-1">
              RUN ENDED
            </div>
          )}
          <h2 className="font-display text-3xl font-black text-white font-mono-num">
            {summary.score.toLocaleString()}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Best Score: <span className="font-mono-num text-slate-200 font-semibold">{bestScore.toLocaleString()}</span>
          </p>
        </div>

        {/* Score Breakdown */}
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-xs text-slate-400">Distance</div>
            <div className="font-mono-num font-bold text-sky-300 text-lg mt-0.5">
              {summary.distanceMeters}m
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Coins Run</div>
            <div className="font-mono-num font-bold text-yellow-300 text-lg mt-0.5">
              +{summary.runCoins}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Total Bank</div>
            <div className="font-mono-num font-bold text-white text-lg mt-0.5">
              {totalCoins.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Newly Unlocked Runners Notification */}
        {summary.newlyUnlockedRunners.length > 0 && (
          <div className="rounded-xl bg-amber-400/10 border border-amber-400/40 px-4 py-3 text-center">
            <div className="text-xs font-bold text-amber-300">
              Runner Unlocked:{' '}
              {summary.newlyUnlockedRunners.map((id) => getRunnerById(id).name).join(', ')}
            </div>
            <div className="text-xs text-slate-300 mt-0.5">
              Equip them in the Runners menu!
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="flex-1 h-12 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display font-extrabold text-base inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="h-12 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>

        <div className="text-center text-xs text-slate-500">
          Press Space or Enter to run again
        </div>
      </div>
    </div>
  );
};
