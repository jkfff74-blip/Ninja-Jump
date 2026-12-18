import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Magnet,
  Pause,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { HudSnapshot, TouchControlMode } from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  isMuted: boolean;
  touchMode: TouchControlMode;
  onPause: () => void;
  onToggleMute: () => void;
  onJumpPress: () => void;
  onJumpRelease: () => void;
  onSlidePress: () => void;
  onSlideRelease: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  isMuted,
  touchMode,
  onPause,
  onToggleMute,
  onJumpPress,
  onJumpRelease,
  onSlidePress,
  onSlideRelease,
}) => {
  const showTouchButtons =
    touchMode === 'always' ||
    (touchMode === 'auto' &&
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0));

  const activeTimedPowers = [
    hud.powerUps.magnet > 0 && {
      key: 'magnet',
      label: 'Magnet',
      time: hud.powerUps.magnet,
      max: 8.5,
      barColor: 'bg-rose-400',
      textColor: 'text-rose-300',
      icon: <Magnet className="w-4 h-4 text-rose-400 shrink-0" />,
    },
    hud.powerUps.boost > 0 && {
      key: 'boost',
      label: 'Boost',
      time: hud.powerUps.boost,
      max: 4.5,
      barColor: 'bg-orange-400',
      textColor: 'text-orange-300',
      icon: <Zap className="w-4 h-4 text-orange-400 shrink-0" />,
    },
    hud.powerUps.double_coins > 0 && {
      key: 'double_coins',
      label: '2x Coins',
      time: hud.powerUps.double_coins,
      max: 9.0,
      barColor: 'bg-yellow-400',
      textColor: 'text-yellow-300',
      icon: <span className="text-xs font-extrabold text-yellow-400 leading-none">2X</span>,
    },
    hud.powerUps.invincible > 0 && {
      key: 'invincible',
      label: 'Invincible',
      time: hud.powerUps.invincible,
      max: 6.5,
      barColor: 'bg-purple-400',
      textColor: 'text-purple-300',
      icon: <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />,
    },
  ].filter(Boolean) as Array<{
    key: string;
    label: string;
    time: number;
    max: number;
    barColor: string;
    textColor: string;
    icon: React.ReactNode;
  }>;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      {/* Top Perimeter HUD */}
      <div className="flex items-start justify-between gap-4">
        {/* Left: Score, Distance & Coins */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline gap-3">
            <span className="font-mono-num text-3xl sm:text-4xl font-bold tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
              {hud.score.toLocaleString()}
            </span>
            <span className="text-xs font-semibold tracking-wider text-slate-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] font-mono-num">
              BEST {hud.bestScore.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm font-semibold text-slate-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            <span className="font-mono-num text-sky-300">{hud.distanceMeters}m</span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono-num text-yellow-300">
              <span className="inline-block w-3.5 h-3.5 rounded-full bg-yellow-400 border border-amber-700" aria-hidden="true" />
              {hud.runCoins}
            </span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="font-mono-num text-slate-300">{hud.speedMultiplier.toFixed(1)}x</span>
          </div>

          {/* Active Power-Up Meters */}
          {(hud.powerUps.shield || activeTimedPowers.length > 0) && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {hud.powerUps.shield && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                  <Shield className="w-4 h-4 text-sky-400" />
                  <span>Shield Active</span>
                </div>
              )}
              {activeTimedPowers.map((p) => {
                const pct = Math.max(0, Math.min(100, (p.time / p.max) * 100));
                return (
                  <div key={p.key} className="flex flex-col gap-0.5 min-w-[78px]">
                    <div className={`flex items-center justify-between gap-1.5 text-xs font-bold ${p.textColor} drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]`}>
                      <span className="inline-flex items-center gap-1">
                        {p.icon}
                        <span>{p.label}</span>
                      </span>
                      <span className="font-mono-num">{p.time.toFixed(1)}s</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-900/80 rounded-sm overflow-hidden">
                      <div
                        className={`h-full ${p.barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Quick Controls */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-slate-100 transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-slate-400" /> : <Volume2 className="w-5 h-5 text-sky-300" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-slate-100 transition-colors cursor-pointer"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Bottom Touch Controls (Mobile / Optional) */}
      {showTouchButtons && (
        <div className="pointer-events-auto flex items-end justify-between gap-4 pb-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onSlidePress();
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onSlideRelease();
            }}
            onPointerCancel={onSlideRelease}
            onPointerLeave={onSlideRelease}
            className="w-20 h-16 rounded-2xl bg-slate-900/75 active:bg-slate-800 border border-slate-600/70 text-slate-100 flex flex-col items-center justify-center gap-0.5 select-none"
          >
            <ArrowDown className="w-6 h-6 text-rose-400" />
            <span className="text-[11px] font-bold tracking-wide">Slide</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJumpPress();
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onJumpRelease();
            }}
            onPointerCancel={onJumpRelease}
            onPointerLeave={onJumpRelease}
            className="w-20 h-16 rounded-2xl bg-slate-900/75 active:bg-slate-800 border border-slate-600/70 text-slate-100 flex flex-col items-center justify-center gap-0.5 select-none"
          >
            <ArrowUp className="w-6 h-6 text-sky-400" />
            <span className="text-[11px] font-bold tracking-wide">Jump</span>
          </button>
        </div>
      )}
    </div>
  );
};
