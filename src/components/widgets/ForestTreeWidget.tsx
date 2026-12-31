'use client';

import React, { useState } from 'react';
import { Flame, Flower2, Sparkles } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import {
  computeTodayXp,
  computeTotalXp,
  dateKey,
  getBestOverallStreak,
  getForestLevelInfo,
  isHabitDone,
  todayDate,
} from '@/lib/dates';

export function ForestTreeWidget() {
  const { state, emitXp } = usePlanner();
  const [petals, setPetals] = useState<{ id: number; x: number; px: number; py: number; pr: number }[]>([]);

  const totalXp = computeTotalXp(state);
  const todayXp = computeTodayXp(state);
  const { current, next, pct, xpToNext } = getForestLevelInfo(totalXp);
  const bestStreak = getBestOverallStreak(state);
  const tk = dateKey(todayDate());
  const bloomCount = state.habits.filter((h) => isHabitDone(state, h, tk)).length;

  // Tree blossoms grow denser with level!
  const canopyScale = 0.72 + Math.min(1, current.level / 10) * 0.34;

  const shakeTree = (e: React.MouseEvent<HTMLDivElement>) => {
    const batch = Array.from({ length: 10 }, (_, i) => ({
      id: Date.now() + i,
      x: 90 + Math.random() * 140,
      px: (Math.random() - 0.5) * 90,
      py: 70 + Math.random() * 75,
      pr: (Math.random() - 0.5) * 320,
    }));
    setPetals(batch);
    emitXp(e.currentTarget, `${current.name}`, '#f5c2cf');
    setTimeout(() => setPetals([]), 1500);
  };

  return (
    <div
      onClick={shakeTree}
      className="bento-card flex h-full cursor-pointer flex-col justify-between overflow-hidden p-5 select-none"
      style={{
        background:
          'linear-gradient(175deg, rgba(28,36,56,0.75), rgba(30,52,44,0.58))',
      }}
      title="Tap to shake blossom petals"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-serif-display text-[22px] text-[#f5efe8] leading-none">
            Forest
          </h3>
          <p className="mt-1 text-[12.5px] text-[#c2ccc4]">
            Level {current.level} · {current.name}
            {next ? ` · ${xpToNext} XP until ${next.name}` : ' · Full sanctuary'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[11.5px]">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 text-[#ffd79e]">
            <Flame className="h-3 w-3" /> {bestStreak}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 text-[#f3b6c6]">
            <Flower2 className="h-3 w-3" /> {bloomCount}
          </span>
        </div>
      </div>

      {/* Illustrated Cherry-Blossom Tree */}
      <div className="relative my-2 flex justify-center">
        <svg viewBox="0 0 320 190" className="h-[175px] w-full max-w-[320px] overflow-visible">
          <defs>
            <radialGradient id="blossomA" cx="0.35" cy="0.3" r="0.7">
              <stop offset="0" stopColor="#ffeaf0" />
              <stop offset="0.6" stopColor="#f2b6c7" />
              <stop offset="1" stopColor="#c77691" />
            </radialGradient>
            <radialGradient id="blossomB" cx="0.4" cy="0.3" r="0.7">
              <stop offset="0" stopColor="#fff4f7" />
              <stop offset="0.65" stopColor="#f5c9d5" />
              <stop offset="1" stopColor="#d98fa7" />
            </radialGradient>
          </defs>

          {/* Ground hill */}
          <ellipse cx="160" cy="176" rx="135" ry="20" fill="#3a634f" opacity="0.75" />
          <ellipse cx="160" cy="172" rx="95" ry="12" fill="#4f8266" opacity="0.7" />
          <ellipse cx="160" cy="169" rx="34" ry="5" fill="#172b22" opacity="0.4" />

          {/* Trunk */}
          <path
            d="M148 170 Q152 135 147 104 Q142 82 128 74 M172 170 Q168 135 173 102 Q178 82 194 74 M147 106 L173 102"
            fill="#69483b"
            stroke="#52362b"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect x="148" y="102" width="24" height="68" rx="6" fill="#69483b" />
          <path d="M158 104 Q162 132 164 166" stroke="#856050" strokeWidth="3" opacity="0.55" fill="none" />

          {/* Canopy clusters */}
          <g
            transform={`translate(160, 74) scale(${canopyScale}) translate(-160, -74)`}
            style={{ transition: 'transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1)' }}
          >
            <circle cx="118" cy="86" r="34" fill="url(#blossomA)" />
            <circle cx="202" cy="86" r="33" fill="url(#blossomA)" />
            <circle cx="160" cy="54" r="42" fill="url(#blossomB)" />
            <circle cx="136" cy="64" r="32" fill="url(#blossomB)" />
            <circle cx="186" cy="62" r="31" fill="url(#blossomB)" />
            <circle cx="160" cy="80" r="30" fill="url(#blossomA)" opacity="0.95" />
            {/* Sparkles on blossoms */}
            {[
              [122, 62],
              [164, 34],
              [198, 72],
              [144, 82],
              [178, 52],
            ].map(([bx, by], i) => (
              <circle
                key={i}
                cx={bx}
                cy={by}
                r="2.4"
                fill="#fff"
                className="anim-twinkle"
                style={{ animationDelay: `${i * 0.5}s` }}
              />
            ))}
          </g>

          {/* Fallen petals on meadow */}
          {[112, 134, 152, 174, 198, 212].map((px, i) => (
            <ellipse
              key={px}
              cx={px}
              cy={169 + (i % 3) * 2.5}
              rx="3.5"
              ry="1.8"
              fill="#f5c6d4"
              opacity="0.7"
              transform={`rotate(${i * 22} ${px} 170)`}
            />
          ))}

          {/* Animated falling petals when tapped */}
          {petals.map((p) => (
            <ellipse
              key={p.id}
              cx={p.x}
              cy={70}
              rx="4.5"
              ry="2.6"
              fill="#ffd6e3"
              style={
                {
                  '--px': `${p.px}px`,
                  '--py': `${p.py}px`,
                  '--pr': `${p.pr}deg`,
                  animation: 'petalFall 1.45s cubic-bezier(0.2, 0.7, 0.3, 1) forwards',
                } as React.CSSProperties
              }
            />
          ))}
        </svg>
      </div>

      {/* XP bar */}
      <div className="space-y-1.5">
        <div className="h-2 w-full overflow-hidden rounded-full bg-black/30">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${Math.max(4, pct)}%`,
              background: 'linear-gradient(90deg, #7db896, #f5c6d4)',
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[12px] text-[#c2ccc4]">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-[#f3dfb0]" />
            {totalXp} total XP
          </span>
          <span>+{todayXp} earned today</span>
        </div>
      </div>
    </div>
  );
}
