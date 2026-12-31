import { CoupleAction, useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/SoundEngine';

const ACTIONS: { key: string; id: CoupleAction; label: string; icon: string }[] = [
  { key: '1', id: 'hug', label: 'Hug', icon: '🫂' },
  { key: '2', id: 'kiss', label: 'Kiss', icon: '💋' },
  { key: '3', id: 'propose', label: 'Propose', icon: '💍' },
  { key: '4', id: 'dance', label: 'Dance', icon: '💃' },
  { key: '5', id: 'spin', label: 'Spin', icon: '✨' },
  { key: '6', id: 'highFive', label: 'High Five', icon: '🙌' },
  { key: '7', id: 'wave', label: 'Wave', icon: '👋' },
  { key: '8', id: 'fireworks', label: 'Fireworks', icon: '🎆' },
];

export function ActionMenu() {
  const phase = useGameStore((s) => s.phase);
  const activeAction = useGameStore((s) => s.activeAction);
  const triggerAction = useGameStore((s) => s.triggerAction);

  if (phase !== 'explore' && phase !== 'finale') return null;

  return (
    <div className="fixed right-2.5 sm:right-5 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5">
      {ACTIONS.map((a) => {
        const isActive = activeAction === a.id;
        return (
          <button
            key={a.id}
            onClick={() => {
              soundEngine.playChime(a.id === 'fireworks' ? 1.25 : 1.05);
              triggerAction(a.id);
            }}
            className={`group cursor-pointer flex items-center gap-1.5 sm:gap-2.5 px-2.5 sm:pl-2.5 sm:pr-3 py-1.5 rounded-full text-left backdrop-blur-md transition-all duration-200 border ${
              isActive
                ? 'bg-[#FFD58A]/28 border-[#FFD58A]/75 text-[#FFF8EF] shadow-[0_0_16px_rgba(255,213,138,0.35)]'
                : 'bg-[#080D24]/45 border-white/12 text-[#FFF8EF]/82 hover:bg-[#111B42]/70 hover:border-[#FFD58A]/45 hover:text-[#FFF8EF]'
            }`}
            title={`${a.label} (${a.key})`}
          >
            <span className="text-[11px] font-medium tabular-nums text-[#FFD58A]/80 w-3 text-center">
              {a.key}
            </span>
            <span className="hidden sm:inline text-[13px] tracking-wide font-light whitespace-nowrap">
              {a.label}
            </span>
            <span className="text-sm sm:text-xs opacity-90 sm:ml-auto">{a.icon}</span>
          </button>
        );
      })}
    </div>
  );
}
