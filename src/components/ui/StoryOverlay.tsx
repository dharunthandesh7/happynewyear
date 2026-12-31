import { useState } from 'react';
import { Send, RotateCcw, Mail, Compass, AlertTriangle, HeartHandshake } from 'lucide-react';
import { loveConfig } from '../../config/loveConfig';
import { StoryBeat, useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/SoundEngine';

const BEAT_WHISPERS: Partial<Record<StoryBeat, { title?: string; line: string }>> = {
  walkToBanner: {
    line: 'Walking hand-in-hand into our little universe…',
  },
  admireBanner: {
    title: 'Our Little Universe',
    line: 'Stopping to admire every memory we planted together ♡',
  },
  walkToTable: {
    line: 'A little surprise waits ahead under 2026…',
  },
  propose: {
    line: 'Holding his breath under the glowing lights…',
  },
  accept: {
    title: `${loveConfig.girlName} said Yes! ♡`,
    line: 'A thousand stars couldn’t shine brighter than this moment.',
  },
  rejected: {
    title: 'Oh no…',
    line: `${loveConfig.boyName}’s heart just broke into pieces… 💔`,
  },
  hug: {
    line: 'Holding onto each other as the year turns golden…',
  },
  kiss: {
    line: 'A quiet promise sealed under the midnight sky ♡',
  },
  cutCake: {
    line: 'Together, making our very first cut into 2027…',
  },
};

export function StoryOverlay() {
  const phase = useGameStore((s) => s.phase);
  const storyBeat = useGameStore((s) => s.storyBeat);
  const showForeverPrompt = useGameStore((s) => s.showForeverPrompt);
  const cakeBurstDone = useGameStore((s) => s.cakeBurstDone);
  const replayFullStory = useGameStore((s) => s.replayFullStory);
  const exploreAfterFinale = useGameStore((s) => s.exploreAfterFinale);
  const setLetterOpen = useGameStore((s) => s.setLetterOpen);
  const answerProposalYes = useGameStore((s) => s.answerProposalYes);
  const answerProposalNo = useGameStore((s) => s.answerProposalNo);
  const fixTheHeart = useGameStore((s) => s.fixTheHeart);
  const rejectionCount = useGameStore((s) => s.rejectionCount);

  const [answer, setAnswer] = useState('');
  const [sentNotice, setSentNotice] = useState(false);

  if (phase !== 'story') return null;

  // Dead-end Website Error screen when Harini says "No":
  // First time (rejectionCount === 1): offers "Fix the Heart" to try asking again!
  // Second time (rejectionCount >= 2): final permanent error screen with no retry button.
  if (storyBeat === 'siteError') {
    const canFix = rejectionCount < 2;
    return (
      <div className="fixed inset-0 z-50 w-full max-w-[100vw] overflow-hidden flex flex-col items-center justify-center bg-[#090B12] text-[#E6E8EE] px-5 text-center select-text">
        <div className="max-w-md w-full min-w-0">
          <div className="w-12 h-12 mx-auto mb-5 rounded-full bg-red-500/12 border border-red-400/35 flex items-center justify-center text-red-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <p className="font-mono text-xs tracking-[0.2em] uppercase text-red-400/90 mb-2">
            503 · ERR_HEART_BROKEN
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white mb-3">
            This website has some error.
          </h1>
          <p className="text-sm text-[#9DA3B5] leading-relaxed mb-6">
            {canFix
              ? 'The garden stopped responding unexpectedly. Want to try fixing his heart?'
              : 'The garden stopped responding unexpectedly and could not continue loading.'}
          </p>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left font-mono text-[11px] text-[#8B92A6] space-y-1">
            <div>&gt; status: {canFix ? 'RECOVERABLE_HEARTBREAK' : 'CRITICAL_FAILURE'}</div>
            <div>&gt; reason: PROPOSAL_REJECTED_EXCEPTION</div>
            <div>&gt; garden_engine: {canFix ? 'paused' : 'halted'}</div>
          </div>

          {canFix && (
            <button
              onClick={() => {
                soundEngine.playChime(1.08);
                fixTheHeart();
              }}
              className="btn-glow cursor-pointer mt-6 inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full bg-gradient-to-r from-[#D9294F] to-[#F05A7E] border border-[#FFACC5]/60 text-white text-sm font-semibold tracking-wide hover:brightness-110 active:scale-[0.97] transition"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>Fix the Heart</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Interactive Proposal Speech Bubble right over Dharun kneeling before the cake table!
  if (storyBeat === 'propose') {
    return (
      <div className="fixed inset-x-0 top-14 sm:top-20 z-30 flex flex-col items-center px-3 sm:px-4 pointer-events-none safe-top">
        <div className="pointer-events-auto relative max-w-[min(28rem,calc(100vw-24px))] w-full rounded-3xl border border-[#FFD58A]/65 bg-[#FFF9F2]/96 backdrop-blur-md px-5 py-4 sm:px-6 sm:py-5 text-center shadow-[0_18px_55px_rgba(0,0,0,0.52),0_0_32px_rgba(255,213,138,0.28)]">
          <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#C92848]/85 mb-1">
            {rejectionCount > 0 ? `${loveConfig.boyName} asks one more time… 💔→💗` : `${loveConfig.boyName} asks… 💍`}
          </p>
          <p className="font-serif-display text-lg sm:text-2xl leading-snug text-[#1E192E] font-medium break-words">
            “{loveConfig.proposalBubbleText}”
          </p>

          <div className="mt-3.5 sm:mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <button
              onClick={() => {
                soundEngine.playChime(1.24);
                answerProposalYes();
              }}
              className="btn-glow cursor-pointer px-7 py-2 rounded-full bg-gradient-to-r from-[#D9294F] to-[#F05A7E] text-white text-sm font-semibold tracking-wide shadow-md hover:brightness-110 active:scale-[0.97] transition"
            >
              Yes ♡
            </button>
            <button
              onClick={() => {
                soundEngine.playSadDrop();
                answerProposalNo();
              }}
              className="cursor-pointer px-6 py-2 rounded-full border border-[#2D263E]/25 bg-[#1B1726]/8 text-[#3A324D] text-sm font-medium hover:bg-[#1B1726]/16 active:scale-[0.97] transition"
            >
              No
            </button>
          </div>

          {/* Cute rounded speech bubble tail pointing down toward Dharun */}
          <div className="absolute left-1/2 -bottom-2.5 -translate-x-1/2 w-5 h-5 rotate-45 bg-[#FFF9F2] border-r border-b border-[#FFD58A]/65" />
        </div>
      </div>
    );
  }

  const handleSendWhatsApp = () => {
    const trimmed = answer.trim();
    const text = trimmed
      ? `Will you be mine forever? ❤️\n\nMy answer: ${trimmed}`
      : `Will you be mine forever? ❤️\n\nYes, forever yours! ♡`;

    // Format WhatsApp URL (ensure country code 91 for 10-digit Indian mobile number 8825642045)
    const rawDigits = loveConfig.whatsappNumber.replace(/\D/g, '');
    const waNumber = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
    const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;

    soundEngine.playChime(1.22);
    setSentNotice(true);
    window.open(url, '_blank', 'noopener,noreferrer');

    // Automatically continue into free user-controlled garden exploration right after sending!
    window.setTimeout(() => {
      exploreAfterFinale();
    }, 1600);
  };

  // Post-cut grand romantic question + answer text box + Send to WhatsApp!
  if (showForeverPrompt && storyBeat === 'celebrate') {
    return (
      <div className="fixed inset-x-0 bottom-3 sm:bottom-5 z-30 flex flex-col items-center px-3 sm:px-4 pointer-events-none safe-bottom">
        <div className="pointer-events-auto max-w-[min(28rem,calc(100vw-24px))] w-full rounded-2xl border border-[#FFD58A]/45 bg-[#080D24]/66 backdrop-blur-md px-4 py-3.5 sm:px-6 sm:py-4 text-center shadow-[0_14px_48px_rgba(0,0,0,0.58)]">
          <p className="text-[10px] tracking-[0.26em] uppercase text-[#FFD58A]/85">
            Happy New Year {loveConfig.celebrationYear} ❤️
          </p>
          <h2 className="font-serif-display text-xl sm:text-[26px] text-[#FFF8EF] leading-tight mt-0.5 drop-shadow-[0_2px_18px_rgba(255,213,138,0.45)] break-words">
            {loveConfig.foreverQuestion}
          </h2>

          <div className="mt-2.5 flex items-center gap-2 w-full min-w-0">
            <input
              type="text"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                if (sentNotice) setSentNotice(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendWhatsApp();
              }}
              placeholder={loveConfig.answerPlaceholder}
              className="flex-1 min-w-0 rounded-full border border-[#FFD58A]/40 bg-[#111B42]/75 px-3.5 sm:px-4 py-2 text-[14px] text-[#FFF8EF] placeholder-[#FFF8EF]/48 outline-none focus:border-[#FFD58A] focus:ring-2 focus:ring-[#FFD58A]/25 transition"
            />
            <button
              onClick={handleSendWhatsApp}
              className="btn-glow cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2 rounded-full bg-gradient-to-r from-[#25D366]/90 to-[#1DA851]/95 border border-[#8CF5B1]/60 text-white text-sm font-medium tracking-wide hover:brightness-110 active:scale-[0.98] transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{loveConfig.sendButtonText}</span>
            </button>
          </div>

          {sentNotice && (
            <p className="mt-1.5 text-[11px] text-[#A8F5C4]">
              Opening WhatsApp… continuing to our garden ♡
            </p>
          )}

          <div className="mt-2.5 flex items-center justify-center gap-5 text-[11px] text-[#FFF8EF]/70">
            <button
              onClick={() => {
                soundEngine.playChime(1.05);
                replayFullStory();
              }}
              className="cursor-pointer inline-flex items-center gap-1 hover:text-[#FFD58A] transition"
            >
              <RotateCcw className="w-3 h-3" /> Replay
            </button>
            <button
              onClick={() => {
                soundEngine.playChime(1.1);
                setLetterOpen(true);
              }}
              className="cursor-pointer inline-flex items-center gap-1 hover:text-[#FFD58A] transition"
            >
              <Mail className="w-3 h-3" /> Love Letter
            </button>
            <button
              onClick={() => {
                soundEngine.playChime(1.0);
                exploreAfterFinale();
              }}
              className="cursor-pointer inline-flex items-center gap-1 hover:text-[#FFD58A] transition"
            >
              <Compass className="w-3 h-3" /> Explore
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Soft poetic caption whisper during the autonomous story beats
  const whisper = BEAT_WHISPERS[storyBeat];
  return (
    <div className="fixed inset-x-0 bottom-3 sm:bottom-5 z-25 flex flex-col items-center px-4 text-center pointer-events-none safe-bottom">
      {cakeBurstDone && storyBeat === 'cutCake' ? (
        <div className="transition-all duration-700 max-w-[92vw]">
          <h2 className="font-serif-display text-2xl sm:text-5xl text-[#FFD58A] drop-shadow-[0_4px_28px_rgba(255,213,138,0.65)]">
            Happy New Year {loveConfig.celebrationYear}! ❤️
          </h2>
        </div>
      ) : (
        whisper && (
          <div className="transition-opacity duration-700 max-w-[92vw]">
            {whisper.title && (
              <p className="font-serif-display text-lg sm:text-2xl text-[#FFD58A] drop-shadow-[0_2px_14px_rgba(8,13,36,0.92)]">
                {whisper.title}
              </p>
            )}
            <p className="font-serif-body italic text-base sm:text-2xl text-[#FFF8EF]/92 mt-0.5 drop-shadow-[0_2px_14px_rgba(8,13,36,0.92)]">
              {whisper.line}
            </p>
          </div>
        )
      )}
    </div>
  );
}
