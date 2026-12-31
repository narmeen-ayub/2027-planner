'use client';

import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { dateKey, todayDate } from '@/lib/dates';

export function WaterGlassWidget() {
  const { state, updateState, emitXp, toast } = usePlanner();
  const isLight = state.theme === 'light';
  const [pouring, setPouring] = useState(false);
  const tk = dateKey(todayDate());
  const glasses = state.water[tk] ?? 0;
  const goal = state.waterGoal || 8;
  const pct = Math.min(1, glasses / goal);
  const translateY = (114 * (1 - pct)).toFixed(1);

  const wavePath = (y: number) => {
    let d = `M0 ${y}`;
    for (let i = 0; i < 6; i++) d += ' q18.75 -5 37.5 0 t37.5 0';
    return d + ` V${y + 18} H0 Z`;
  };

  const pour = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = glasses + 1;
    updateState((prev) => ({
      ...prev,
      water: { ...prev.water, [tk]: next },
    }));
    setPouring(false);
    requestAnimationFrame(() => setPouring(true));
    setTimeout(() => setPouring(false), 1800);
    if (next === goal) {
      emitXp(e.currentTarget, '+10 XP · Hydrated', '#8fd0de');
      toast('Water goal reached. Refreshing!');
    }
  };

  const remove = () => {
    updateState((prev) => ({
      ...prev,
      water: { ...prev.water, [tk]: Math.max(0, glasses - 1) },
    }));
  };

  return (
    <div className="bento-card flex h-full flex-col justify-between p-5">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
            Drink water
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            {glasses} of {goal} glasses
          </p>
        </div>
        <span className="text-[12px] text-[var(--gold)]">
          {glasses >= goal ? 'Goal met' : `${goal - glasses} left`}
        </span>
      </div>

      {/* Animated Glass & Carafe */}
      <div className={`my-2 flex justify-center ${pouring ? 'pouring' : ''}`}>
        <svg viewBox="0 0 170 185" className="h-[168px] w-[156px] overflow-visible">
          <defs>
            <clipPath id="waterGlassClip">
              <path d="M36 46 L126 46 L116 164 Q115 172 105 172 L57 172 Q47 172 46 164 Z" />
            </clipPath>
            <linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#dff4f8" />
              <stop offset="0.5" stopColor="#8bc7db" />
              <stop offset="1" stopColor="#528eb0" />
            </linearGradient>
            <linearGradient id="glassShine" x1="0" x2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
              <stop offset="0.28" stopColor="#fff" stopOpacity="0.06" />
              <stop offset="0.8" stopColor="#fff" stopOpacity="0.03" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.3" />
            </linearGradient>
          </defs>

          {/* Pouring carafe */}
          <g className="carafe-svg opacity-0">
            <path
              d="M114 0 h22 l4 24 q4 16 -14 18 q-18 -2 -14 -18 z"
              fill="rgba(220,240,250,0.65)"
              stroke="#cde8f0"
              strokeWidth="1.4"
              transform="rotate(-38 122 18)"
            />
          </g>
          <rect
            className="stream-svg opacity-0"
            x="84"
            y="22"
            width="4.5"
            height="142"
            rx="2.5"
            fill="url(#waterFill)"
          />

          <ellipse cx="81" cy="173" rx="44" ry="5" fill="#000" opacity="0.2" />

          <g clipPath="url(#waterGlassClip)">
            <rect
              width="170"
              height="185"
              fill={isLight ? 'rgba(40,32,52,0.035)' : 'rgba(255,255,255,0.06)'}
            />
            <g
              style={{
                transform: `translateY(${translateY}px)`,
                transition: 'transform 1.1s cubic-bezier(0.3, 0.75, 0.3, 1)',
              }}
            >
              <rect x="0" y="54" width="170" height="135" fill="url(#waterFill)" />
              <g className="wave-2">
                <path d={wavePath(50)} fill="#bde4ee" opacity="0.85" />
              </g>
              <g className="wave-1">
                <path d={wavePath(53)} fill="#eaf8fb" opacity="0.9" />
              </g>
              {/* Floating ice cubes */}
              <rect
                x="56"
                y="62"
                width="19"
                height="16"
                rx="4"
                fill="rgba(255,255,255,0.58)"
                transform="rotate(-8 65 70)"
              />
              <rect
                x="84"
                y="58"
                width="18"
                height="16"
                rx="4"
                fill="rgba(255,255,255,0.5)"
                transform="rotate(10 93 66)"
              />
              {/* Bubbles */}
              {[54, 68, 82, 96, 108].map((bx, i) => (
                <circle
                  key={bx}
                  cx={bx}
                  cy="160"
                  r={1.4 + (i % 3) * 0.6}
                  fill="#fff"
                  className="bubble-rise"
                  style={{ animationDelay: `${i * 0.6}s` }}
                />
              ))}
            </g>
            <rect width="170" height="185" fill="url(#glassShine)" />
          </g>

          <path
            d="M36 46 L126 46 L116 164 Q115 172 105 172 L57 172 Q47 172 46 164 Z"
            fill="none"
            stroke={isLight ? 'rgba(40,32,52,0.22)' : 'rgba(255,255,255,0.45)'}
            strokeWidth="1.6"
          />
          <ellipse
            cx="81"
            cy="46"
            rx="45"
            ry="4.5"
            fill="none"
            stroke={isLight ? 'rgba(40,32,52,0.18)' : 'rgba(255,255,255,0.38)'}
            strokeWidth="1.2"
          />
          <path
            d="M46 56 L53 152"
            stroke="#fff"
            strokeOpacity="0.45"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={remove}
          disabled={glasses <= 0}
          className="glass-btn flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-35"
          aria-label="Remove a glass"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={pour}
          className="pg-btn flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-[13.5px] font-medium hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Pour a glass
        </button>
      </div>
    </div>
  );
}
