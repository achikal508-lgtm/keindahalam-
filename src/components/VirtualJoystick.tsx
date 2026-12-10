import React, { useRef, useState, useEffect } from 'react';

interface VirtualJoystickProps {
  onMove: (delta: { x: number; z: number }) => void;
  onInteract: () => void;
  onToggleAdmin: () => void;
  canInteract: boolean;
  interactLabel?: string;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  onMove,
  onInteract,
  onToggleAdmin,
  canInteract,
  interactLabel = 'Interaksi [E]',
}) => {
  const joystickBaseRef = useRef<HTMLDivElement>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [isActive, setIsActive] = useState(false);
  const touchIdRef = useRef<number | null>(null);

  const maxRadius = 40;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    touchIdRef.current = touch.identifier;
    setIsActive(true);
    updateKnob(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        updateKnob(touch.clientX, touch.clientY);
        break;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        touchIdRef.current = null;
        setIsActive(false);
        setKnobPos({ x: 0, y: 0 });
        onMove({ x: 0, z: 0 });
        break;
      }
    }
  };

  const updateKnob = (clientX: number, clientY: number) => {
    if (!joystickBaseRef.current) return;
    const rect = joystickBaseRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);

    if (dist <= maxRadius) {
      setKnobPos({ x: dx, y: dy });
      onMove({ x: dx / maxRadius, z: dy / maxRadius });
    } else {
      const angle = Math.atan2(dy, dx);
      const clampedX = Math.cos(angle) * maxRadius;
      const clampedY = Math.sin(angle) * maxRadius;
      setKnobPos({ x: clampedX, y: clampedY });
      onMove({ x: clampedX / maxRadius, z: clampedY / maxRadius });
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between p-4">
      {/* Top Mobile Quick Toggle */}
      <div className="flex justify-end pointer-events-auto">
        <button
          onClick={onToggleAdmin}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-900/95 border-2 border-cyan-400 text-cyan-300 rounded-xl font-bold text-sm shadow-xl shadow-cyan-950/50 active:scale-95 transition-transform"
        >
          <span className="text-lg">⚡</span>
          <span>ADMIN PANEL</span>
        </button>
      </div>

      {/* Bottom Controls: Joystick on left, Big Action buttons on right */}
      <div className="flex items-end justify-between w-full pointer-events-auto">
        {/* Touch Joystick */}
        <div
          ref={joystickBaseRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          className="relative w-28 h-28 rounded-full bg-slate-900/80 border-2 border-cyan-500/40 backdrop-blur-md flex items-center justify-center touch-none shadow-2xl"
        >
          {/* Inner ring */}
          <div className="w-16 h-16 rounded-full border border-slate-700/50" />

          {/* Moveable Knob */}
          <div
            style={{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
              transition: isActive ? 'none' : 'transform 0.15s ease-out',
            }}
            className="absolute w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/50 flex items-center justify-center text-slate-950 font-black text-xs"
          >
            ●
          </div>
        </div>

        {/* Big Touch Action Buttons for Android */}
        <div className="flex flex-col gap-3">
          {canInteract && (
            <button
              onClick={onInteract}
              className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 font-black text-xs flex flex-col items-center justify-center gap-1 shadow-xl shadow-emerald-500/40 active:scale-95 transition-transform animate-pulse"
            >
              <span className="text-xl">💬</span>
              <span className="text-[10px] uppercase tracking-wider">{interactLabel}</span>
            </button>
          )}

          <button
            onClick={onToggleAdmin}
            className="w-16 h-16 rounded-2xl bg-purple-600/90 text-white font-bold text-xs flex flex-col items-center justify-center gap-1 shadow-lg shadow-purple-600/40 border border-purple-400/40 active:scale-95 transition-transform"
          >
            <span className="text-lg">⚙️</span>
            <span className="text-[9px]">Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
