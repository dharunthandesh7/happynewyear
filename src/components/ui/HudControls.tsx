import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { loveConfig } from '../../config/loveConfig';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/SoundEngine';

export function HudControls() {
  const phase = useGameStore((s) => s.phase);
  const storyBeat = useGameStore((s) => s.storyBeat);
  const audioMuted = useGameStore((s) => s.audioMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const quality = useGameStore((s) => s.quality);
  const toggleQuality = useGameStore((s) => s.toggleQuality);
  const isTouch = useGameStore((s) => s.isTouchDevice);

  if (phase === 'intro' || storyBeat === 'siteError') return null;

  const handleMute = () => {
    soundEngine.start(loveConfig.musicPath);
    const next = !audioMuted;
    soundEngine.setMuted(next);
    toggleMute();
  };

  return (
    <>
      {/* Delicate minimal title watermark top-left */}
      <div className="fixed top-4 left-4 sm:top-5 sm:left-6 z-20 pointer-events-none max-w-[60vw]">
        <p className="font-serif-display text-xs sm:text-base tracking-wide text-[#FFF8EF]/75 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] truncate">
          {loveConfig.websiteTitle}
        </p>
      </div>

      {/* Tiny audio & quality toggles top-right */}
      <div className="fixed top-3.5 right-3.5 sm:top-5 sm:right-5 z-20 flex items-center gap-2">
        <button
          onClick={toggleQuality}
          className="cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#080D24]/45 backdrop-blur-md border border-white/12 text-[11px] text-[#FFF8EF]/75 hover:border-[#FFD58A]/45 hover:text-[#FFF8EF] transition"
          title="Toggle graphics quality"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#FFD58A]" />
          <span className="hidden sm:inline">{quality === 'high' ? 'High' : 'Lite'}</span>
        </button>

        <button
          onClick={handleMute}
          className="cursor-pointer p-2 rounded-full bg-[#080D24]/45 backdrop-blur-md border border-white/12 text-[#FFF8EF]/80 hover:border-[#FFD58A]/45 hover:text-[#FFF8EF] transition"
          title={audioMuted ? 'Unmute sound' : 'Mute sound'}
          aria-label={audioMuted ? 'Unmute sound' : 'Mute sound'}
        >
          {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#FFD58A]" />}
        </button>
      </div>

      {/* Quiet desktop key legend bottom-left */}
      {phase === 'explore' && !isTouch && (
        <div className="fixed bottom-4 left-5 z-20 pointer-events-none text-[11px] tracking-wider text-[#FFF8EF]/45">
          WASD / Arrows move · Shift run · Drag look · Scroll zoom · E interact · 1–8 actions
        </div>
      )}
    </>
  );
}
