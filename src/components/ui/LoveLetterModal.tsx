import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { loveConfig } from '../../config/loveConfig';
import { useGameStore } from '../../store/useGameStore';

export function LoveLetterModal() {
  const letterOpen = useGameStore((s) => s.letterOpen);
  const setLetterOpen = useGameStore((s) => s.setLetterOpen);
  const [typedCount, setTypedCount] = useState(0);

  const fullText = loveConfig.loveLetterBody;

  useEffect(() => {
    if (!letterOpen) {
      setTypedCount(0);
      return;
    }
    let idx = 0;
    const id = window.setInterval(() => {
      idx += 2;
      if (idx >= fullText.length) {
        setTypedCount(fullText.length);
        window.clearInterval(id);
      } else {
        setTypedCount(idx);
      }
    }, 28);
    return () => window.clearInterval(id);
  }, [letterOpen, fullText]);

  if (!letterOpen) return null;
  const doneTyping = typedCount >= fullText.length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#040714]/70 backdrop-blur-md overflow-hidden">
      <div className="relative max-w-[min(32rem,calc(100vw-24px))] w-full max-h-[82dvh] overflow-y-auto overflow-x-hidden letter-scroll rounded-3xl border border-[#FFD58A]/35 bg-gradient-to-b from-[#131C3D]/95 to-[#0B1026]/95 px-5 sm:px-10 py-6 sm:py-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
        <button
          onClick={() => setLetterOpen(false)}
          className="cursor-pointer absolute top-4 right-4 p-2 rounded-full text-[#FFF8EF]/65 hover:text-[#FFF8EF] hover:bg-white/10 transition"
          aria-label="Close letter"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-[10px] tracking-[0.3em] uppercase text-[#FFD58A]/75 mb-2">
          New Year’s Eve · {loveConfig.startingYear} → {loveConfig.celebrationYear}
        </p>
        <h3 className="font-serif-display italic text-2xl sm:text-3xl text-[#FFE8BC] mb-5">
          {loveConfig.loveLetterTitle}
        </h3>

        <div className="font-serif-body text-lg sm:text-[21px] leading-relaxed text-[#FFF8EF]/92 whitespace-pre-line min-h-[160px]">
          {fullText.slice(0, typedCount)}
          {!doneTyping && (
            <span className="inline-block w-[2px] h-5 bg-[#FFD58A] ml-0.5 align-middle animate-pulse" />
          )}
        </div>

        <div
          className={`mt-7 font-serif-display italic text-xl text-[#FFD58A] whitespace-pre-line transition-opacity duration-700 ${
            doneTyping ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {loveConfig.loveLetterSignOff}
        </div>

        {!doneTyping && (
          <button
            onClick={() => setTypedCount(fullText.length)}
            className="cursor-pointer mt-4 text-[11px] uppercase tracking-[0.18em] text-[#FFD58A]/65 hover:text-[#FFD58A]"
          >
            Reveal full letter
          </button>
        )}
      </div>
    </div>
  );
}
