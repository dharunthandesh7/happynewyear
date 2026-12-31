import { loveConfig } from '../../config/loveConfig';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/SoundEngine';

export function InteractionPrompt() {
  const phase = useGameStore((s) => s.phase);
  const nearby = useGameStore((s) => s.nearbyTarget);
  const openMemory = useGameStore((s) => s.openMemory);
  const enterBench = useGameStore((s) => s.enterBench);
  const startCountdown = useGameStore((s) => s.startCountdown);

  if (phase !== 'explore' || nearby.type === 'none') return null;

  let text = '';
  let onClick = () => {};

  if (nearby.type === 'memory') {
    const mem = loveConfig.memories.find((m) => m.id === nearby.id);
    text = `Press E to view memory${mem ? ` · ${mem.month}` : ''}`;
    onClick = () => {
      soundEngine.playChime(1.1);
      openMemory(nearby.id);
    };
  } else if (nearby.type === 'bench') {
    text = 'Press E to sit together';
    onClick = () => {
      soundEngine.playChime(0.95);
      enterBench();
    };
  } else if (nearby.type === 'countdown') {
    text = loveConfig.countdownPrompt;
    onClick = () => {
      soundEngine.playChime(1.2);
      startCountdown();
    };
  }

  return (
    <div className="fixed bottom-28 sm:bottom-10 left-1/2 -translate-x-1/2 z-20 w-[90vw] flex justify-center pointer-events-none animate-float-gentle">
      <button
        onClick={onClick}
        className="pointer-events-auto cursor-pointer max-w-full px-5 py-2.5 rounded-full bg-[#080D24]/65 backdrop-blur-md border border-[#FFD58A]/55 text-[#FFF8EF] text-xs sm:text-sm tracking-wide shadow-[0_0_24px_rgba(255,213,138,0.28)] hover:bg-[#111B42]/80 hover:border-[#FFD58A] transition-all text-center leading-snug"
      >
        {text}
      </button>
    </div>
  );
}
