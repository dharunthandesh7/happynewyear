import { useRef, useState } from 'react';
import { inputState, useGameStore } from '../../store/useGameStore';

/**
 * Transparent virtual joystick on bottom-left for mobile/touch screens.
 */
export function MobileControls() {
  const phase = useGameStore((s) => s.phase);
  const isTouch = useGameStore((s) => s.isTouchDevice);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const baseRef = useRef<HTMLDivElement>(null);
  const activeIdRef = useRef<number | null>(null);

  if (!isTouch || phase !== 'explore') return null;

  const MAX_R = 38;

  const updateKnob = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_R) {
      dx = (dx / dist) * MAX_R;
      dy = (dy / dist) * MAX_R;
    }
    setKnob({ x: dx, y: dy });
    inputState.joystickX = dx / MAX_R;
    inputState.joystickY = dy / MAX_R;
    inputState.isRunningTouch = dist > MAX_R * 0.85;
  };

  const reset = () => {
    activeIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    inputState.joystickX = 0;
    inputState.joystickY = 0;
    inputState.isRunningTouch = false;
  };

  return (
    <div
      ref={baseRef}
      className="fixed bottom-6 left-5 z-25 w-24 h-24 rounded-full border border-white/25 bg-[#080D24]/30 backdrop-blur-sm touch-none flex items-center justify-center"
      onPointerDown={(e) => {
        e.stopPropagation();
        activeIdRef.current = e.pointerId;
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        updateKnob(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activeIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateKnob(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activeIdRef.current !== e.pointerId) return;
        reset();
      }}
      onPointerCancel={reset}
    >
      <div
        className="w-10 h-10 rounded-full bg-[#FFD58A]/45 border border-[#FFD58A]/80 shadow-[0_0_14px_rgba(255,213,138,0.45)] pointer-events-none"
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
}
