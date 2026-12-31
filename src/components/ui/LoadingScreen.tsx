import { useEffect, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { loveConfig } from '../../config/loveConfig';

export function LoadingScreen() {
  const loadedProgress = useGameStore((s) => s.loadedProgress);
  const sceneReady = useGameStore((s) => s.sceneReady);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (sceneReady) {
      const id = window.setTimeout(() => setHidden(true), 550);
      return () => window.clearTimeout(id);
    }
  }, [sceneReady]);

  if (hidden) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080D24] transition-opacity duration-700 ${
        sceneReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="text-center px-6">
        <p className="font-serif-display text-2xl sm:text-3xl tracking-wide text-[#FFF8EF]/95 mb-3">
          {loveConfig.websiteTitle}
        </p>
        <p className="font-serif-body italic text-lg text-[#FFD58A]/80 mb-7">
          Preparing your midnight garden…
        </p>
        <div className="w-56 h-[2px] mx-auto bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#FFACC5] via-[#FFD58A] to-[#FFF8EF] transition-all duration-300 ease-out"
            style={{ width: `${Math.min(100, Math.max(10, loadedProgress))}%` }}
          />
        </div>
        <p className="mt-3 text-[11px] tracking-[0.22em] uppercase text-[#FFF8EF]/45">
          {Math.min(100, loadedProgress)}%
        </p>
      </div>
    </div>
  );
}
