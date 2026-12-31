import { create } from 'zustand';

export type GamePhase =
  | 'intro'
  | 'entering'
  | 'story'
  | 'explore'
  | 'memory'
  | 'bench'
  | 'countdown'
  | 'finale';

export type StoryBeat =
  | 'idle'
  | 'walkToBanner'
  | 'admireBanner'
  | 'walkToTable'
  | 'propose'
  | 'accept'
  | 'hug'
  | 'kiss'
  | 'cutCake'
  | 'celebrate'
  | 'rejected'
  | 'siteError';

export type CoupleAction =
  | 'none'
  | 'hug'
  | 'kiss'
  | 'propose'
  | 'dance'
  | 'spin'
  | 'highFive'
  | 'wave'
  | 'fireworks';

export type NearbyTarget =
  | { type: 'none' }
  | { type: 'memory'; id: number; month: string }
  | { type: 'bench' }
  | { type: 'countdown' };

export type GraphicsQuality = 'high' | 'low';

interface GameState {
  phase: GamePhase;
  storyBeat: StoryBeat;
  storyBeatElapsed: number;
  rejectionCount: number;
  cakeCutProgress: number; // 0 = intact, 0..1 = cutting downward, 1 = sliced & bursting!
  cakeBurstDone: boolean;
  showForeverPrompt: boolean;
  activeAction: CoupleAction;
  actionId: number;
  activeMemoryId: number | null;
  nearbyTarget: NearbyTarget;
  countdownValue: number | null;
  yearMorphed: boolean; // false = 2026, true = 2027
  letterOpen: boolean;
  audioMuted: boolean;
  audioStarted: boolean;
  quality: GraphicsQuality;
  isTouchDevice: boolean;
  fireworkTriggerCount: number;
  loadedProgress: number;
  sceneReady: boolean;

  // Actions
  setPhase: (phase: GamePhase) => void;
  setStoryBeat: (beat: StoryBeat) => void;
  answerProposalYes: () => void;
  answerProposalNo: () => void;
  fixTheHeart: () => void;
  setCakeCutProgress: (p: number) => void;
  triggerCakeBurst: () => void;
  setShowForeverPrompt: (show: boolean) => void;
  setSceneReady: (ready: boolean) => void;
  setLoadedProgress: (p: number) => void;
  triggerAction: (action: CoupleAction) => void;
  clearAction: () => void;
  openMemory: (id: number) => void;
  closeMemory: () => void;
  nextMemory: () => void;
  prevMemory: () => void;
  setNearbyTarget: (target: NearbyTarget) => void;
  enterBench: () => void;
  exitBench: () => void;
  startCountdown: () => void;
  setCountdownValue: (v: number | null) => void;
  setYearMorphed: (m: boolean) => void;
  setLetterOpen: (open: boolean) => void;
  toggleMute: () => void;
  setAudioStarted: (started: boolean) => void;
  toggleQuality: () => void;
  setIsTouchDevice: (isTouch: boolean) => void;
  triggerFireworks: () => void;
  replayCelebration: () => void;
  replayFullStory: () => void;
  exploreAfterFinale: () => void;
}

const isInitialMobile =
  typeof window !== 'undefined' &&
  (window.innerWidth < 768 ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0);

export const useGameStore = create<GameState>((set, get) => ({
  phase: 'intro',
  storyBeat: 'idle',
  storyBeatElapsed: 0,
  rejectionCount: 0,
  cakeCutProgress: 0,
  cakeBurstDone: false,
  showForeverPrompt: false,
  activeAction: 'none',
  actionId: 0,
  activeMemoryId: null,
  nearbyTarget: { type: 'none' },
  countdownValue: null,
  yearMorphed: false,
  letterOpen: false,
  audioMuted: false,
  audioStarted: false,
  quality: isInitialMobile ? 'low' : 'high',
  isTouchDevice: isInitialMobile,
  fireworkTriggerCount: 0,
  loadedProgress: 0,
  sceneReady: false,

  setPhase: (phase) => set({ phase }),
  setStoryBeat: (storyBeat) => set({ storyBeat, storyBeatElapsed: 0 }),
  answerProposalYes: () => set({ storyBeat: 'accept', storyBeatElapsed: 0 }),
  answerProposalNo: () =>
    set((s) => ({
      storyBeat: 'rejected',
      storyBeatElapsed: 0,
      rejectionCount: s.rejectionCount + 1,
    })),
  fixTheHeart: () => set({ storyBeat: 'propose', storyBeatElapsed: 0 }),
  setCakeCutProgress: (cakeCutProgress) => set({ cakeCutProgress }),
  triggerCakeBurst: () => {
    if (get().cakeBurstDone) return;
    set((s) => ({
      cakeBurstDone: true,
      yearMorphed: true,
      fireworkTriggerCount: s.fireworkTriggerCount + 1,
    }));
  },
  setShowForeverPrompt: (showForeverPrompt) => set({ showForeverPrompt }),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  setLoadedProgress: (loadedProgress) => set({ loadedProgress }),

  triggerAction: (action) => {
    const { phase } = get();
    if (phase === 'intro' || phase === 'entering' || phase === 'countdown') return;
    if (action === 'fireworks') {
      set((s) => ({
        fireworkTriggerCount: s.fireworkTriggerCount + 1,
        actionId: s.actionId + 1,
      }));
      return;
    }
    if (phase === 'bench' || phase === 'memory' || phase === 'story') return;
    set((s) => ({
      activeAction: action,
      actionId: s.actionId + 1,
    }));
  },

  clearAction: () => set({ activeAction: 'none' }),

  openMemory: (id) =>
    set({
      phase: 'memory',
      activeMemoryId: id,
      activeAction: 'none',
    }),

  closeMemory: () =>
    set({
      phase: 'explore',
      activeMemoryId: null,
    }),

  nextMemory: () =>
    set((s) => ({
      activeMemoryId: s.activeMemoryId ? (s.activeMemoryId % 12) + 1 : 1,
    })),

  prevMemory: () =>
    set((s) => ({
      activeMemoryId: s.activeMemoryId ? ((s.activeMemoryId + 10) % 12) + 1 : 12,
    })),

  setNearbyTarget: (nearbyTarget) => set({ nearbyTarget }),

  enterBench: () =>
    set({
      phase: 'bench',
      activeAction: 'none',
    }),

  exitBench: () =>
    set({
      phase: 'explore',
    }),

  startCountdown: () =>
    set({
      phase: 'countdown',
      activeAction: 'none',
      activeMemoryId: null,
      countdownValue: 3,
      yearMorphed: false,
      letterOpen: false,
    }),

  setCountdownValue: (countdownValue) => set({ countdownValue }),
  setYearMorphed: (yearMorphed) => set({ yearMorphed }),
  setLetterOpen: (letterOpen) => set({ letterOpen }),
  toggleMute: () => set((s) => ({ audioMuted: !s.audioMuted })),
  setAudioStarted: (audioStarted) => set({ audioStarted }),
  toggleQuality: () =>
    set((s) => ({ quality: s.quality === 'high' ? 'low' : 'high' })),
  setIsTouchDevice: (isTouchDevice) => set({ isTouchDevice }),
  triggerFireworks: () =>
    set((s) => ({ fireworkTriggerCount: s.fireworkTriggerCount + 1 })),

  replayCelebration: () =>
    set({
      phase: 'story',
      storyBeat: 'propose',
      storyBeatElapsed: 0,
      rejectionCount: 0,
      cakeCutProgress: 0,
      cakeBurstDone: false,
      showForeverPrompt: false,
      yearMorphed: false,
      letterOpen: false,
      activeAction: 'none',
    }),

  replayFullStory: () =>
    set({
      phase: 'story',
      storyBeat: 'walkToBanner',
      storyBeatElapsed: 0,
      rejectionCount: 0,
      cakeCutProgress: 0,
      cakeBurstDone: false,
      showForeverPrompt: false,
      yearMorphed: false,
      letterOpen: false,
      activeAction: 'none',
    }),

  exploreAfterFinale: () =>
    set({
      phase: 'explore',
      storyBeat: 'idle',
      showForeverPrompt: false,
      letterOpen: false,
      activeAction: 'none',
    }),
}));

if (typeof window !== 'undefined') {
  (window as unknown as { __gardenStore?: typeof useGameStore }).__gardenStore = useGameStore;
}

/**
 * Shared mutable input & live choreography state (read inside useFrame with zero React re-renders).
 */
export const inputState = {
  keys: new Set<string>(),
  joystickX: 0,
  joystickY: 0,
  isRunningTouch: false,
  cameraYawDelta: 0,
  cameraPitchDelta: 0,
  cameraZoomDelta: 0,
  couplePos: { x: 0, y: 0, z: 16.4 },
  coupleYaw: Math.PI,
  isMoving: false,
  isRunning: false,
  walkSpeed: 0,
  moveToMemoryId: null as number | null,
  cakeCutValue: 0,
  storyBeatTimer: 0,
  storyBeatId: 'idle' as StoryBeat,
  storyResetFlag: 0,
};
