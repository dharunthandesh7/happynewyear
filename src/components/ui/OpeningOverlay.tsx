import { useEffect, useRef } from 'react';
import { loveConfig } from '../../config/loveConfig';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/SoundEngine';

export function OpeningOverlay() {
  const phase = useGameStore((s) => s.phase);
  const sceneReady = useGameStore((s) => s.sceneReady);
  const setPhase = useGameStore((s) => s.setPhase);
  const setAudioStarted = useGameStore((s) => s.setAudioStarted);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const visible = phase === 'intro';

  // Softly floating golden bokeh particles on the midnight introduction canvas
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 68 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.9 + Math.random() * 2.8,
      vy: 0.14 + Math.random() * 0.42,
      vx: (Math.random() - 0.5) * 0.18,
      alpha: 0.18 + Math.random() * 0.62,
      phase: Math.random() * Math.PI * 2,
    }));

    let t = 0;
    const loop = () => {
      t += 0.016;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.y -= p.vy;
        p.x += p.vx + Math.sin(t + p.phase) * 0.16;
        if (p.y < -12) {
          p.y = canvas.height + 12;
          p.x = Math.random() * canvas.width;
        }
        const twinkle = 0.55 + 0.45 * Math.sin(t * 2.2 + p.phase);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.8);
        g.addColorStop(0, `rgba(255, 244, 214, ${p.alpha * twinkle})`);
        g.addColorStop(0.45, `rgba(255, 213, 138, ${p.alpha * 0.42 * twinkle})`);
        g.addColorStop(1, 'rgba(255, 213, 138, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [visible]);

  const handleEnter = () => {
    soundEngine.start(loveConfig.musicPath);
    soundEngine.playChime(1.0);
    setAudioStarted(true);
    setPhase('entering');
  };

  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col items-center justify-center transition-opacity duration-1000 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      style={{
        background:
          'radial-gradient(ellipse at 50% 45%, rgba(17,27,66,0.72) 0%, rgba(8,13,36,0.92) 72%, rgba(4,7,20,0.97) 100%)',
      }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      <div className="relative z-10 w-full max-w-xl px-5 sm:px-8 text-center">
        <p className="text-[10px] sm:text-[11px] tracking-[0.26em] sm:tracking-[0.34em] uppercase text-[#FFD58A]/75 mb-5 sm:mb-6 break-words">
          {loveConfig.boyName} &amp; {loveConfig.girlName} · {loveConfig.startingYear} → {loveConfig.celebrationYear}
        </p>

        <h1 className="font-serif-display text-[28px] sm:text-5xl leading-[1.24] text-[#FFF8EF] font-normal tracking-wide drop-shadow-[0_4px_24px_rgba(255,213,138,0.25)]">
          {loveConfig.openingLines[0]}
          <br />
          <span className="italic text-[#FFE8BC]">{loveConfig.openingLines[1]}</span>
        </h1>

        <p className="font-serif-body italic text-lg sm:text-2xl text-[#FFF8EF]/78 mt-5 sm:mt-6 mb-8 sm:mb-10">
          {loveConfig.openingSubtext}
        </p>

        <button
          onClick={handleEnter}
          disabled={!sceneReady}
          className="btn-glow cursor-pointer max-w-full px-7 sm:px-8 py-3 sm:py-3.5 rounded-full border border-[#FFD58A]/60 bg-[#111B42]/65 backdrop-blur-sm text-[#FFF8EF] font-serif-body text-lg sm:text-xl tracking-wide transition-all duration-300 hover:bg-[#FFD58A]/20 hover:border-[#FFD58A] hover:scale-[1.03] active:scale-[0.98] disabled:opacity-50"
        >
          {loveConfig.enterButtonText}
        </button>
      </div>
    </div>
  );
}
