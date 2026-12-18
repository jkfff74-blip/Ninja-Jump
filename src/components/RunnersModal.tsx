import React from 'react';
import { Check, Lock, X } from 'lucide-react';
import { RUNNERS } from '../game/runners';
import { RunnerId, SaveData } from '../game/types';

interface RunnersModalProps {
  saveData: SaveData;
  onSelectRunner: (id: RunnerId) => void;
  onUnlockWithCoins: (id: RunnerId, cost: number) => void;
  onClose: () => void;
}

export const RunnersModal: React.FC<RunnersModalProps> = ({
  saveData,
  onSelectRunner,
  onUnlockWithCoins,
  onClose,
}) => {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700/90 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Select Runner</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Unlock new runners with coins or by beating score milestones
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-sm font-bold text-yellow-300 font-mono-num">
              <span className="inline-block w-3.5 h-3.5 rounded-full bg-yellow-400 border border-amber-700" aria-hidden="true" />
              <span>{saveData.totalCoins.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close runners menu"
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto">
          {RUNNERS.map((runner) => {
            const isUnlocked = saveData.unlockedRunners.includes(runner.id);
            const isSelected = saveData.selectedRunner === runner.id;
            const canAfford = saveData.totalCoins >= runner.unlockCoins;

            return (
              <div
                key={runner.id}
                className={`rounded-xl p-4 border transition-colors flex flex-col justify-between gap-4 ${
                  isSelected
                    ? 'bg-slate-800/90 border-amber-400'
                    : 'bg-slate-950/60 border-slate-800'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  {/* Stylized Runner Emblem */}
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border border-white/10"
                    style={{ backgroundColor: runner.bodyColor }}
                  >
                    <div
                      className="w-7 h-3 rounded-full"
                      style={{ backgroundColor: runner.visorColor }}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-base text-white">
                        {runner.name}
                      </h3>
                      {isSelected && (
                        <span className="text-xs font-semibold text-amber-300">Equipped</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {runner.tagline}
                    </p>
                  </div>
                </div>

                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectRunner(runner.id)}
                    disabled={isSelected}
                    className={`h-10 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-amber-400/15 text-amber-300 cursor-default'
                        : 'bg-slate-800 hover:bg-slate-700 text-white'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Selected</span>
                      </>
                    ) : (
                      <span>Select Runner</span>
                    )}
                  </button>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="text-xs text-slate-400 flex items-center justify-between">
                      <span>Or reach {runner.unlockBestScore.toLocaleString()} score</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUnlockWithCoins(runner.id, runner.unlockCoins)}
                      disabled={!canAfford}
                      className={`h-10 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                          : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Lock className="w-4 h-4" />
                      <span className="font-mono-num">Unlock for {runner.unlockCoins} Coins</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
