import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOverModal } from './components/GameOverModal';
import { HudOverlay } from './components/HudOverlay';
import { InstructionsModal } from './components/InstructionsModal';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { RunnersModal } from './components/RunnersModal';
import { SettingsModal } from './components/SettingsModal';
import { audioEngine } from './game/audio';
import { CoinRunEngine } from './game/engine';
import { RUNNERS } from './game/runners';
import { loadSaveData, resetSaveData, saveGameData } from './game/storage';
import {
  GameSettings,
  GameState,
  HudSnapshot,
  RunSummary,
  RunnerId,
  SaveData,
} from './game/types';

type ActiveModal = 'none' | 'runners' | 'instructions' | 'settings';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  distanceMeters: 0,
  runCoins: 0,
  bestScore: 0,
  speedMultiplier: 1.0,
  powerUps: {
    shield: false,
    magnet: 0,
    boost: 0,
    double_coins: 0,
    invincible: 0,
  },
  coinCombo: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CoinRunEngine | null>(null);

  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    bestScore: loadSaveData().bestScore,
  }));
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

  // Refs for latest state in event listeners without re-creating engine
  const gameStateRef = useRef<GameState>(gameState);
  const activeModalRef = useRef<ActiveModal>(activeModal);
  const saveDataRef = useRef<SaveData>(saveData);

  gameStateRef.current = gameState;
  activeModalRef.current = activeModal;
  saveDataRef.current = saveData;

  // Touch swipe tracking
  const touchStartRef = useRef<{ x: number; y: number; handledSwipe: boolean } | null>(null);

  const handleRunFinished = useCallback((rawSummary: RunSummary) => {
    const currentSave = saveDataRef.current;
    const nextBestScore = Math.max(currentSave.bestScore, rawSummary.score);
    const nextBestDistance = Math.max(currentSave.bestDistance, rawSummary.distanceMeters);
    const nextTotalCoins = currentSave.totalCoins + rawSummary.runCoins;

    // Check score-milestone unlocks
    const newlyUnlocked: RunnerId[] = [];
    const updatedUnlocked = [...currentSave.unlockedRunners];
    for (const r of RUNNERS) {
      if (!updatedUnlocked.includes(r.id) && r.unlockBestScore > 0 && rawSummary.score >= r.unlockBestScore) {
        updatedUnlocked.push(r.id);
        newlyUnlocked.push(r.id);
      }
    }

    const updatedSave: SaveData = {
      ...currentSave,
      bestScore: nextBestScore,
      bestDistance: nextBestDistance,
      totalCoins: nextTotalCoins,
      totalRuns: currentSave.totalRuns + 1,
      totalDistance: currentSave.totalDistance + rawSummary.distanceMeters,
      unlockedRunners: updatedUnlocked,
    };

    saveGameData(updatedSave);
    setSaveData(updatedSave);
    setRunSummary({
      ...rawSummary,
      newlyUnlockedRunners: newlyUnlocked,
    });
    setGameState('GAME_OVER');
  }, []);

  // Initialize isolated 60fps Canvas Engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new CoinRunEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onRunFinished: handleRunFinished,
    });

    engineRef.current = engine;
    const initial = saveDataRef.current;
    engine.syncMeta(initial.selectedRunner, initial.bestScore, initial.settings);
    engine.startLoop();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleRunFinished]);

  // Keep engine synced whenever saveData changes
  useEffect(() => {
    engineRef.current?.syncMeta(saveData.selectedRunner, saveData.bestScore, saveData.settings);
  }, [saveData]);

  const startPlay = useCallback(() => {
    audioEngine.playButton();
    setActiveModal('none');
    setRunSummary(null);
    setGameState('PLAYING');
    engineRef.current?.startNewRun();
  }, []);

  const pauseGame = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING') return;
    audioEngine.playButton();
    engineRef.current?.setState('PAUSED');
    setGameState('PAUSED');
  }, []);

  const resumeGame = useCallback(() => {
    if (gameStateRef.current !== 'PAUSED') return;
    audioEngine.playButton();
    setActiveModal('none');
    engineRef.current?.setState('PLAYING');
    setGameState('PLAYING');
  }, []);

  const returnToMainMenu = useCallback(() => {
    audioEngine.playButton();
    setActiveModal('none');
    setRunSummary(null);
    engineRef.current?.returnToMenu();
    setGameState('TITLE_MENU');
  }, []);

  const updateSettings = useCallback((nextSettings: GameSettings) => {
    setSaveData((prev) => {
      const updated: SaveData = { ...prev, settings: nextSettings };
      saveGameData(updated);
      return updated;
    });
  }, []);

  const toggleMute = useCallback(() => {
    const curr = saveDataRef.current.settings;
    const anyOn = curr.musicEnabled || curr.sfxEnabled;
    const nextSettings: GameSettings = {
      ...curr,
      musicEnabled: !anyOn,
      sfxEnabled: !anyOn,
    };
    updateSettings(nextSettings);
    if (!anyOn) {
      audioEngine.unlock();
      audioEngine.playButton();
      if (gameStateRef.current === 'PLAYING') {
        audioEngine.startMusic();
      }
    } else {
      audioEngine.stopMusic();
    }
  }, [updateSettings]);

  const selectRunner = useCallback((id: RunnerId) => {
    audioEngine.playButton();
    setSaveData((prev) => {
      if (!prev.unlockedRunners.includes(id)) return prev;
      const updated = { ...prev, selectedRunner: id };
      saveGameData(updated);
      return updated;
    });
  }, []);

  const unlockRunnerWithCoins = useCallback((id: RunnerId, cost: number) => {
    audioEngine.playButton();
    setSaveData((prev) => {
      if (prev.unlockedRunners.includes(id) || prev.totalCoins < cost) return prev;
      const updated: SaveData = {
        ...prev,
        totalCoins: prev.totalCoins - cost,
        unlockedRunners: [...prev.unlockedRunners, id],
        selectedRunner: id,
      };
      saveGameData(updated);
      return updated;
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    audioEngine.playButton();
    const fresh = resetSaveData();
    setSaveData(fresh);
    setHud({ ...INITIAL_HUD, bestScore: 0 });
  }, []);

  // Keyboard & Blur Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const state = gameStateRef.current;
      const modal = activeModalRef.current;

      if (e.code === 'Escape') {
        e.preventDefault();
        if (modal !== 'none') {
          audioEngine.playButton();
          setActiveModal('none');
          return;
        }
        if (state === 'PLAYING') {
          pauseGame();
        } else if (state === 'PAUSED') {
          resumeGame();
        }
        return;
      }

      if (modal !== 'none') return;

      if (state === 'TITLE_MENU' || state === 'GAME_OVER') {
        if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
          e.preventDefault();
          startPlay();
        }
        return;
      }

      if (state === 'PLAYING') {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          if (!e.repeat) {
            engineRef.current?.triggerJumpPress();
          }
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          if (!e.repeat) {
            engineRef.current?.triggerSlidePress();
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        engineRef.current?.triggerJumpRelease();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        engineRef.current?.triggerSlideRelease();
      }
    };

    const onWindowBlur = () => {
      engineRef.current?.clearHeldInputs();
      if (gameStateRef.current === 'PLAYING') {
        engineRef.current?.setState('PAUSED');
        setGameState('PAUSED');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [pauseGame, resumeGame, startPlay]);

  // Mobile Touch Swipe Handlers on Canvas Container
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING' || activeModal !== 'none') return;
    if ((e.target as HTMLElement).closest('button')) return;
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      handledSwipe: false,
    };
  };

  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING' || !touchStartRef.current || touchStartRef.current.handledSwipe) {
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;
    const dy = touch.clientY - touchStartRef.current.y;
    if (dy < -24) {
      touchStartRef.current.handledSwipe = true;
      engineRef.current?.triggerJumpPress();
    } else if (dy > 24) {
      touchStartRef.current.handledSwipe = true;
      engineRef.current?.triggerSlidePress();
    }
  };

  const onTouchEnd = () => {
    if (gameState === 'PLAYING' && touchStartRef.current && !touchStartRef.current.handledSwipe) {
      // Quick tap without swipe -> responsive jump
      engineRef.current?.triggerJumpPress();
    }
    touchStartRef.current = null;
    engineRef.current?.triggerJumpRelease();
    engineRef.current?.triggerSlideRelease();
  };

  const isMuted = !saveData.settings.musicEnabled && !saveData.settings.sfxEnabled;

  return (
    <main
      className="relative w-screen h-screen overflow-hidden bg-[#080c1d]"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      {/* Isolated 2D Canvas Container */}
      <div className="absolute inset-0">
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* Main Menu */}
      {gameState === 'TITLE_MENU' && (
        <MainMenu
          saveData={saveData}
          onPlay={startPlay}
          onOpenRunners={() => {
            audioEngine.playButton();
            setActiveModal('runners');
          }}
          onOpenInstructions={() => {
            audioEngine.playButton();
            setActiveModal('instructions');
          }}
          onOpenSettings={() => {
            audioEngine.playButton();
            setActiveModal('settings');
          }}
        />
      )}

      {/* Active Gameplay HUD */}
      {gameState === 'PLAYING' && (
        <HudOverlay
          hud={hud}
          isMuted={isMuted}
          touchMode={saveData.settings.touchControls}
          onPause={pauseGame}
          onToggleMute={toggleMute}
          onJumpPress={() => engineRef.current?.triggerJumpPress()}
          onJumpRelease={() => engineRef.current?.triggerJumpRelease()}
          onSlidePress={() => engineRef.current?.triggerSlidePress()}
          onSlideRelease={() => engineRef.current?.triggerSlideRelease()}
        />
      )}

      {/* Pause Modal */}
      {gameState === 'PAUSED' && (
        <PauseModal
          score={hud.score}
          distanceMeters={hud.distanceMeters}
          runCoins={hud.runCoins}
          onResume={resumeGame}
          onRestart={startPlay}
          onOpenSettings={() => {
            audioEngine.playButton();
            setActiveModal('settings');
          }}
          onMainMenu={returnToMainMenu}
        />
      )}

      {/* Game Over Modal */}
      {gameState === 'GAME_OVER' && runSummary && (
        <GameOverModal
          summary={runSummary}
          bestScore={saveData.bestScore}
          totalCoins={saveData.totalCoins}
          onRestart={startPlay}
          onMainMenu={returnToMainMenu}
        />
      )}

      {/* Secondary Modals */}
      {activeModal === 'runners' && (
        <RunnersModal
          saveData={saveData}
          onSelectRunner={selectRunner}
          onUnlockWithCoins={unlockRunnerWithCoins}
          onClose={() => {
            audioEngine.playButton();
            setActiveModal('none');
          }}
        />
      )}

      {activeModal === 'instructions' && (
        <InstructionsModal
          onClose={() => {
            audioEngine.playButton();
            setActiveModal('none');
          }}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={saveData.settings}
          totalRuns={saveData.totalRuns}
          totalDistance={saveData.totalDistance}
          onUpdateSettings={updateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => {
            audioEngine.playButton();
            setActiveModal('none');
          }}
        />
      )}
    </main>
  );
}
