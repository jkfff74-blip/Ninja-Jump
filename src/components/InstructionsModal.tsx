import React from 'react';
import { Magnet, Shield, Sparkles, X, Zap } from 'lucide-react';

interface InstructionsModalProps {
  onClose: () => void;
}

export const InstructionsModal: React.FC<InstructionsModalProps> = ({ onClose }) => {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80">
      <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-700/90 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="font-display text-xl font-bold text-white">How to Play</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close instructions"
            className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-6 overflow-y-auto text-sm text-slate-300">
          {/* Controls Section */}
          <div>
            <h3 className="font-display text-base font-bold text-white mb-2.5">Controls</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5">
                <div className="font-semibold text-white mb-1">Desktop Keyboard</div>
                <div className="text-xs text-slate-400 leading-relaxed">
                  Space or Up Arrow to Jump · Down Arrow to Slide (or fast-fall midair) · Esc to Pause
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5">
                <div className="font-semibold text-white mb-1">Mobile & Touch</div>
                <div className="text-xs text-slate-400 leading-relaxed">
                  Swipe Up or tap Jump pad to Jump · Swipe Down or tap Slide pad to Slide
                </div>
              </div>
            </div>
          </div>

          {/* Obstacles */}
          <div>
            <h3 className="font-display text-base font-bold text-white mb-2">Obstacles</h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Leap over ground crates, spike strips, tall pillars, and bouncing energy orbs. Watch for pink overhead laser gates—slide underneath them to stay clear and scoop up low coin lines.
            </p>
          </div>

          {/* Power-Ups */}
          <div>
            <h3 className="font-display text-base font-bold text-white mb-2.5">Power-Ups</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <Shield className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white text-xs">Shield</div>
                  <div className="text-xs text-slate-400">Absorbs one obstacle collision</div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <Magnet className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white text-xs">Coin Magnet</div>
                  <div className="text-xs text-slate-400">Pulls nearby coins straight to you</div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <Zap className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white text-xs">Speed Boost</div>
                  <div className="text-xs text-slate-400">Surges forward & smashes obstacles</div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="w-5 h-5 flex items-center justify-center font-extrabold text-yellow-400 text-xs shrink-0 mt-0.5">
                  2X
                </span>
                <div>
                  <div className="font-semibold text-white text-xs">Double Coins</div>
                  <div className="text-xs text-slate-400">Every coin collected counts for 2x</div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 sm:col-span-2">
                <Sparkles className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white text-xs">Invincibility</div>
                  <div className="text-xs text-slate-400">Shatters any obstacle on contact for bonus score</div>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-11 px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base transition-colors cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
