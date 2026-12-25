import React, { useEffect, useRef } from 'react';
import { drawIsoCharacter } from '../game/characterSpriteIso';
import { CharacterAppearance } from '../game/types';

interface CharacterPreview2DProps {
  appearance: CharacterAppearance;
  className?: string;
}

export const CharacterPreview2D: React.FC<CharacterPreview2DProps> = ({ appearance, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const appRef = useRef(appearance);
  appRef.current = appearance;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      const w = canvas.clientWidth || 320;
      const h = canvas.clientHeight || 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Warm sunlit Indonesian isometric room backdrop
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#f3d9b1');
      grad.addColorStop(0.55, '#dfb07c');
      grad.addColorStop(1, '#a9744f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft diagonal window sunbeam stripes
      ctx.fillStyle = 'rgba(255, 245, 210, 0.24)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.14);
      ctx.lineTo(w * 0.72, h * 0.65);
      ctx.lineTo(w * 0.44, h * 0.96);
      ctx.lineTo(0, h * 0.56);
      ctx.closePath();
      ctx.fill();

      // Isometric woven bamboo mat (tikar) pedestal
      ctx.fillStyle = '#cf9e57';
      ctx.strokeStyle = '#3b2b1d';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.72);
      ctx.lineTo(w * 0.84, h * 0.84);
      ctx.lineTo(w * 0.5, h * 0.95);
      ctx.lineTo(w * 0.16, h * 0.84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const scale = Math.min(w / 185, h / 190) * 1.05;
      drawIsoCharacter(ctx, {
        x: w * 0.5,
        y: h * 0.85,
        scale,
        facingX: 1,
        facingBack: false,
        speedRatio: 0,
        time: t,
        waveTimer: t % 5.5 < 1.2 ? 1 : 0,
        appearance: appRef.current,
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-[#f2b84b]/30 bg-[#dfb07c] ${className}`}>
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
