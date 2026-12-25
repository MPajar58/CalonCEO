import React, { useRef, useState } from 'react';

interface VirtualJoystickProps {
  joystickRef: React.MutableRefObject<{ x: number; y: number }>;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ joystickRef }) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeIdRef = useRef<number | null>(null);
  const maxR = 34;

  const updateFromClient = (cx: number, cy: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ox = cx - (rect.left + rect.width / 2);
    const oy = cy - (rect.top + rect.height / 2);
    const dist = Math.hypot(ox, oy);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(oy, ox);
    const nx = Math.cos(angle) * clamped;
    const ny = Math.sin(angle) * clamped;
    setKnob({ x: nx, y: ny });
    joystickRef.current = { x: nx / maxR, y: ny / maxR };
  };

  const reset = () => {
    activeIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    joystickRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => {
        activeIdRef.current = e.pointerId;
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activeIdRef.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
      className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full border border-white/25 bg-[#081d1a]/55 md:hidden"
      aria-label="Kontrol gerak"
    >
      <div
        className="h-10 w-10 rounded-full border border-[#f2b84b]/70 bg-[#f2b84b]/80 shadow"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
};
