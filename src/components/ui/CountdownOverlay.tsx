import { useEffect, useState } from 'react';
import { loveConfig } from '../../config/loveConfig';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/SoundEngine';

export function CountdownOverlay() {
  const phase = useGameStore((s) => s.phase);
  const countdownValue = useGameStore((s) => s.countdownValue);
  const setCountdownValue = useGameStore((s) => s.setCountdownValue);
  const setYearMorphed = useGameStore((s) => s.setYearMorphed);
  const setPhase = useGameStore((s) => s.setPhase);
  const setLetterOpen = useGameStore((s) => s.setLetterOpen);
  const replayCelebration = useGameStore((s) => s.replayCelebration);
  const exploreAfterFinale = useGameStore((s) => s.exploreAfterFinale);
  const [showSubtext, setShowSubtext] = useState(false);

  // Drive 3 -> 2 -> 1 -> 0 -> 2027 morph & finale sequence cleanly
  useEffect(() => {
    if (phase !== 'countdown') return;
    setShowSubtext(false);

    if (countdownValue === 3) {
      soundEngine.playCountdownTick(false);
      const id = window.setTimeout(() => setCountdownValue(2), 1050);
      return () => window.clearTimeout(id);
    }
    if (countdownValue === 2) {
      soundEngine.playCountdownTick(false);
      const id = window.setTimeout(() => setCountdownValue(1), 1050);
      return () => window.clearTimeout(id);
    }
    if (countdownValue === 1) {
      soundEngine.playCountdownTick(false);
      const id = window.setTimeout(() => setCountdownValue(0), 1050);
      return () => window.clearTimeout(id);
    }
    if (countdownValue === 0) {
      soundEngine.playCountdownTick(true);
      soundEngine.playFireworkBurst(1.1);
      setYearMorphed(true);
      const id = window.setTimeout(() => {
        setPhase('finale');
        setShowSubtext(true);
      }, 2400);
      return () => window.clearTimeout(id);
    }
  }, [phase, countdownValue, setCountdownValue, setYearMorphed, setPhase]);

  useEffect(() => {
    if (phase === 'finale') {
      const id = window.setTimeout(() => setShowSubtext(true), 250);
      return () => window.clearTimeout(id);
    }
  }, [phase]);

  if (phase === 'countdown' && countdownValue !== null && countdownValue > 0) {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none">
        <span
          key={countdownValue}
          className="animate-countdown-pop font-serif-display text-[130px] sm:text-[180px] text-[#FFF8EF] leading-none drop-shadow-[0_0_48px_rgba(255,213,138,0.85)]"
        >
          {countdownValue}
        </span>
      </div>
    );
  }

  if (phase === 'finale') {
    return (
      <div className="fixed inset-x-0 bottom-7 sm:bottom-10 z-25 flex flex-col items-center px-5 text-center pointer-events-none">
        <div
          className={`transition-all duration-1000 ${
            showSubtext ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <h2 className="font-serif-display text-3xl sm:text-5xl text-[#FFD58A] drop-shadow-[0_4px_30px_rgba(255,213,138,0.55)]">
            {loveConfig.finaleHeadline}
          </h2>
          <p className="font-serif-body italic text-lg sm:text-2xl text-[#FFF8EF]/92 mt-3 leading-relaxed drop-shadow-[0_2px_14px_rgba(8,13,36,0.88)]">
            {loveConfig.finaleSubtext.map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </p>

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 mt-6">
            <button
              onClick={() => {
                soundEngine.playChime(1.1);
                setLetterOpen(true);
              }}
              className="btn-glow cursor-pointer px-6 py-2.5 rounded-full bg-[#FFD58A]/22 border border-[#FFD58A]/75 text-[#FFF8EF] text-sm tracking-wide hover:bg-[#FFD58A]/35 transition"
            >
              Read My Letter
            </button>
            <button
              onClick={() => {
                soundEngine.playChime(1.0);
                exploreAfterFinale();
              }}
              className="cursor-pointer px-5 py-2.5 rounded-full bg-[#080D24]/60 border border-white/25 text-[#FFF8EF]/90 text-sm tracking-wide hover:bg-[#111B42]/80 transition"
            >
              Explore Again
            </button>
            <button
              onClick={() => {
                soundEngine.playChime(1.18);
                replayCelebration();
              }}
              className="cursor-pointer px-5 py-2.5 rounded-full bg-[#080D24]/60 border border-[#FFACC5]/45 text-[#FFE0EB] text-sm tracking-wide hover:bg-[#D9294F]/30 transition"
            >
              Replay Celebration
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
