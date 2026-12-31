import { loveConfig } from '../../config/loveConfig';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/SoundEngine';

export function BenchOverlay() {
  const phase = useGameStore((s) => s.phase);
  const exitBench = useGameStore((s) => s.exitBench);

  if (phase !== 'bench') return null;

  return (
    <div className="fixed inset-x-0 bottom-8 sm:bottom-11 z-25 flex flex-col items-center px-6 text-center pointer-events-none">
      <p className="font-serif-body italic text-2xl sm:text-3xl text-[#FFF8EF] drop-shadow-[0_2px_18px_rgba(8,13,36,0.9)]">
        “{loveConfig.benchQuote}”
      </p>
      <button
        onClick={() => {
          soundEngine.playChime(0.92);
          exitBench();
        }}
        className="pointer-events-auto cursor-pointer mt-4 px-5 py-2 rounded-full border border-[#FFD58A]/45 bg-[#080D24]/60 backdrop-blur-md text-xs tracking-[0.12em] uppercase text-[#FFF8EF]/90 hover:bg-[#111B42]/80 hover:border-[#FFD58A] transition"
      >
        Stand Up · E
      </button>
    </div>
  );
}
