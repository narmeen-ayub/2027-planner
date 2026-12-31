'use client';

import React, { useEffect, useRef } from 'react';
import { usePlanner } from '@/context/PlannerContext';

export function SnowCanvas() {
  const { state } = usePlanner();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!state.snow) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let raf = 0;
    let width = 0;
    let height = 0;
    type Flake = { x: number; y: number; r: number; vy: number; p: number; a: number };
    let flakes: Flake[] = [];

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.round(width / 16));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.9 + Math.random() * 2.2,
        vy: 0.25 + Math.random() * 0.65,
        p: Math.random() * Math.PI * 2,
        a: 0.22 + Math.random() * 0.45,
      }));
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const isLight = state.theme === 'light';
      ctx.fillStyle = isLight ? '#c9b48a' : '#f5f0ea';
      for (const f of flakes) {
        f.y += f.vy * (f.r / 2 + 0.45);
        f.x += Math.sin(t / 1800 + f.p) * 0.35;
        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        if (f.x < -6) f.x = width + 6;
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [state.snow, state.theme]);

  if (!state.snow) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full opacity-75"
    />
  );
}
