import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { loveConfig } from '../../config/loveConfig';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/SoundEngine';

export function MemoryViewer() {
  const phase = useGameStore((s) => s.phase);
  const activeMemoryId = useGameStore((s) => s.activeMemoryId);
  const closeMemory = useGameStore((s) => s.closeMemory);
  const nextMemory = useGameStore((s) => s.nextMemory);
  const prevMemory = useGameStore((s) => s.prevMemory);

  if (phase !== 'memory' || !activeMemoryId) return null;
  const mem = loveConfig.memories.find((m) => m.id === activeMemoryId);
  if (!mem) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-25 flex flex-col items-center justify-end pb-5 sm:pb-10 px-3 sm:px-4 pointer-events-none safe-bottom">
      <div className="pointer-events-auto max-w-[min(32rem,calc(100vw-24px))] w-full text-center px-4 sm:px-6 py-4 rounded-2xl bg-[#080D24]/65 backdrop-blur-md border border-[#FFD58A]/30 shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
        <p className="text-[10px] tracking-[0.28em] uppercase text-[#FFD58A]/80 mb-1">
          {mem.dateTag || `${loveConfig.startingYear}`} · {mem.id} / 12
        </p>
        <h2 className="font-serif-display text-2xl sm:text-3xl text-[#FFF8EF] font-normal">
          {mem.month}
        </h2>
        <p className="font-serif-body italic text-base sm:text-xl text-[#FFF8EF]/88 mt-1.5 break-words">
          “{mem.caption}”
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-4">
          <button
            onClick={() => {
              soundEngine.playChime(0.95);
              prevMemory();
            }}
            className="cursor-pointer flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 text-xs text-[#FFF8EF]/90 transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>
          <button
            onClick={() => {
              soundEngine.playChime(1.0);
              closeMemory();
            }}
            className="cursor-pointer flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#FFD58A]/50 bg-[#FFD58A]/15 hover:bg-[#FFD58A]/25 text-xs text-[#FFF8EF] transition"
          >
            <X className="w-3.5 h-3.5" /> Continue Exploring
          </button>
          <button
            onClick={() => {
              soundEngine.playChime(1.08);
              nextMemory();
            }}
            className="cursor-pointer flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 text-xs text-[#FFF8EF]/90 transition"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
