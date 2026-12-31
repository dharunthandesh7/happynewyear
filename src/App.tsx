import { useEffect } from 'react';
import { GardenExperience } from './components/scene/GardenExperience';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { OpeningOverlay } from './components/ui/OpeningOverlay';
import { ActionMenu } from './components/ui/ActionMenu';
import { InteractionPrompt } from './components/ui/InteractionPrompt';
import { MemoryViewer } from './components/ui/MemoryViewer';
import { BenchOverlay } from './components/ui/BenchOverlay';
import { CountdownOverlay } from './components/ui/CountdownOverlay';
import { LoveLetterModal } from './components/ui/LoveLetterModal';
import { StoryOverlay } from './components/ui/StoryOverlay';
import { MobileControls } from './components/ui/MobileControls';
import { HudControls } from './components/ui/HudControls';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { CoupleAction, inputState, useGameStore } from './store/useGameStore';
import { loveConfig } from './config/loveConfig';
import { soundEngine } from './audio/SoundEngine';

const KEY_TO_ACTION: Record<string, CoupleAction> = {
  Digit1: 'hug',
  Digit2: 'kiss',
  Digit3: 'propose',
  Digit4: 'dance',
  Digit5: 'spin',
  Digit6: 'highFive',
  Digit7: 'wave',
  Digit8: 'fireworks',
};

export default function App() {
  useEffect(() => {
    document.title = loveConfig.websiteTitle;

    const updateTouch = () => {
      useGameStore
        .getState()
        .setIsTouchDevice(
          window.innerWidth < 768 ||
            'ontouchstart' in window ||
            navigator.maxTouchPoints > 0,
        );
    };
    updateTouch();
    window.addEventListener('resize', updateTouch);

    const onKeyDown = (e: KeyboardEvent) => {
      inputState.keys.add(e.code);

      if (e.repeat) return;
      const store = useGameStore.getState();

      // Action menu hotkeys 1–8
      const act = KEY_TO_ACTION[e.code];
      if (act && (store.phase === 'explore' || store.phase === 'finale')) {
        soundEngine.playChime(act === 'fireworks' ? 1.25 : 1.05);
        store.triggerAction(act);
        return;
      }

      // E to interact / exit bench / exit memory
      if (e.code === 'KeyE') {
        if (store.phase === 'bench') {
          soundEngine.playChime(0.95);
          store.exitBench();
        } else if (store.phase === 'memory') {
          soundEngine.playChime(0.95);
          store.closeMemory();
        } else if (store.phase === 'explore') {
          const target = store.nearbyTarget;
          if (target.type === 'memory') {
            soundEngine.playChime(1.1);
            store.openMemory(target.id);
          } else if (target.type === 'bench') {
            soundEngine.playChime(0.95);
            store.enterBench();
          } else if (target.type === 'countdown') {
            soundEngine.playChime(1.22);
            store.startCountdown();
          }
        }
      }

      // Escape closes active memory or letter
      if (e.code === 'Escape') {
        if (store.letterOpen) store.setLetterOpen(false);
        else if (store.phase === 'memory') store.closeMemory();
        else if (store.phase === 'bench') store.exitBench();
      }

      // Arrow left/right inside memory viewer cycles months
      if (store.phase === 'memory') {
        if (e.code === 'ArrowRight') store.nextMemory();
        if (e.code === 'ArrowLeft') store.prevMemory();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      inputState.keys.delete(e.code);
    };

    const onBlur = () => {
      inputState.keys.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('resize', updateTouch);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <ErrorBoundary>
      <div className="fixed inset-0 w-full max-w-[100vw] h-[100dvh] overflow-hidden overflow-x-clip bg-[#080D24]">
        <GardenExperience />
        <LoadingScreen />
        <OpeningOverlay />
        <HudControls />
        <ActionMenu />
        <InteractionPrompt />
        <MemoryViewer />
        <BenchOverlay />
        <CountdownOverlay />
        <StoryOverlay />
        <LoveLetterModal />
        <MobileControls />
      </div>
    </ErrorBoundary>
  );
}
