'use client';

import React, { useState } from 'react';
import { Flame, Flower2, Sparkles } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import type { MoodId } from '@/types/planner';
import {
  computeTodayXp,
  computeTotalXp,
  dateKey,
  getBestOverallStreak,
  getForestLevelInfo,
  isHabitDone,
  todayDate,
} from '@/lib/dates';

interface ForestPalette {
  blossomA: [string, string, string];
  blossomB: [string, string, string];
  petal: string;
  hillBack: string;
  hillFront: string;
  shadow: string;
}

const DARK_FOREST: Record<MoodId, ForestPalette> = {
  midnight: {
    blossomA: ['#e8f0ff', '#a8c0f0', '#5872b8'],
    blossomB: ['#f4f7ff', '#c2d3f7', '#6d88cc'],
    petal: '#c8d8f8',
    hillBack: '#2b3d63',
    hillFront: '#3a537f',
    shadow: '#10182e',
  },
  bordeaux: {
    blossomA: ['#ffeaf0', '#f0a6bb', '#b84b6a'],
    blossomB: ['#fff4f7', '#f6c2d1', '#cc6482'],
    petal: '#f5b8c8',
    hillBack: '#4a1d2d',
    hillFront: '#63273c',
    shadow: '#1f0a12',
  },
  champagne: {
    blossomA: ['#fff4da', '#edd093', '#b88b46'],
    blossomB: ['#fffaf0', '#f5e0b0', '#cca059'],
    petal: '#f3dfb0',
    hillBack: '#4a351b',
    hillFront: '#664a26',
    shadow: '#211609',
  },
  riviera: {
    blossomA: ['#e3f7f4', '#9edcd5', '#449a96'],
    blossomB: ['#f2fcfa', '#bae8e2', '#5db0ab'],
    petal: '#b2e3dd',
    hillBack: '#1b474b',
    hillFront: '#286468',
    shadow: '#0c2224',
  },
  amethyst: {
    blossomA: ['#f3ebff', '#cfb4f5', '#875ec4'],
    blossomB: ['#faf5ff', '#decbfa', '#9f78d6'],
    petal: '#d9c2f7',
    hillBack: '#372159',
    hillFront: '#4d307a',
    shadow: '#180d29',
  },
};

const LIGHT_FOREST: Record<MoodId, ForestPalette> = {
  midnight: {
    blossomA: ['#e8efff', '#a6bef0', '#5872b8'],
    blossomB: ['#f4f7ff', '#bfd1f7', '#6d88cc'],
    petal: '#9bb4ea',
    hillBack: '#8fa4d4',
    hillFront: '#6f87be',
    shadow: '#384c82',
  },
  bordeaux: {
    blossomA: ['#ffedf2', '#eca2b8', '#b54d6b'],
    blossomB: ['#fff5f8', '#f5c2d1', '#c96885'],
    petal: '#e59ab0',
    hillBack: '#cf97a6',
    hillFront: '#b36f83',
    shadow: '#6e233a',
  },
  champagne: {
    blossomA: ['#fff6e0', '#ebd094', '#b38642'],
    blossomB: ['#fffbf0', '#f5dfb2', '#c99c55'],
    petal: '#e0bc78',
    hillBack: '#d4b88a',
    hillFront: '#b5925d',
    shadow: '#6b4d27',
  },
  riviera: {
    blossomA: ['#e5f8f5', '#92d6cf', '#398f8c'],
    blossomB: ['#f2fcfa', '#b3e5df', '#4fa6a1'],
    petal: '#7bc7c0',
    hillBack: '#8cc4be',
    hillFront: '#63a39e',
    shadow: '#1f5a60',
  },
  amethyst: {
    blossomA: ['#f4edff', '#c9abf2', '#8256bf'],
    blossomB: ['#faf5ff', '#ddc7fa', '#9b70d4'],
    petal: '#bfa0eb',
    hillBack: '#b59cd9',
    hillFront: '#9474c2',
    shadow: '#4d317d',
  },
};

export function ForestTreeWidget() {
  const { state, emitXp } = usePlanner();
  const [petals, setPetals] = useState<{ id: number; x: number; px: number; py: number; pr: number }[]>([]);
  const isLight = state.theme === 'light';
  const mood: MoodId = state.mood in DARK_FOREST ? state.mood : 'midnight';
  const fp = isLight ? LIGHT_FOREST[mood] : DARK_FOREST[mood];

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
    emitXp(e.currentTarget, `${current.name}`, fp.petal);
    setTimeout(() => setPetals([]), 1500);
  };

  return (
    <div
      onClick={shakeTree}
      className="bento-card flex h-full cursor-pointer flex-col justify-between overflow-hidden p-5 select-none"
      style={{
        background: isLight
          ? 'linear-gradient(175deg, var(--card), color-mix(in srgb, var(--a1) 42%, var(--card)))'
          : 'linear-gradient(175deg, color-mix(in srgb, var(--p2) 48%, var(--card)), color-mix(in srgb, var(--deep) 74%, var(--card)))',
      }}
      title="Tap to shake blossom petals"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
            Forest
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            Level {current.level} · {current.name}
            {next ? ` · ${xpToNext} XP until ${next.name}` : ' · Full sanctuary'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[11.5px]">
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--card2)] px-2.5 py-1 text-[var(--gold)]">
            <Flame className="h-3 w-3" /> {bestStreak}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--card2)] px-2.5 py-1 text-[var(--accent)]">
            <Flower2 className="h-3 w-3" /> {bloomCount}
          </span>
        </div>
      </div>

      {/* Illustrated Blossom Tree */}
      <div className="relative my-2 flex justify-center">
        <svg viewBox="0 0 320 190" className="h-[175px] w-full max-w-[320px] overflow-visible">
          <defs>
            <radialGradient id="blossomA" cx="0.35" cy="0.3" r="0.7">
              <stop offset="0" stopColor={fp.blossomA[0]} />
              <stop offset="0.6" stopColor={fp.blossomA[1]} />
              <stop offset="1" stopColor={fp.blossomA[2]} />
            </radialGradient>
            <radialGradient id="blossomB" cx="0.4" cy="0.3" r="0.7">
              <stop offset="0" stopColor={fp.blossomB[0]} />
              <stop offset="0.65" stopColor={fp.blossomB[1]} />
              <stop offset="1" stopColor={fp.blossomB[2]} />
            </radialGradient>
          </defs>

          {/* Ground hill */}
          <ellipse cx="160" cy="176" rx="135" ry="20" fill={fp.hillBack} opacity="0.75" />
          <ellipse cx="160" cy="172" rx="95" ry="12" fill={fp.hillFront} opacity="0.75" />
          <ellipse cx="160" cy="169" rx="34" ry="5" fill={fp.shadow} opacity="0.35" />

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

          {/* Canopy clusters with gentle breeze sway */}
          <g className="anim-canopy-breeze">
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
          </g>

          {/* Soft ambient drifting petals */}
          {[
            { cx: 118, cy: 76, apx: 42, apy: 96, d: 9.5, delay: 0 },
            { cx: 192, cy: 70, apx: -34, apy: 102, d: 11, delay: 2.8 },
            { cx: 148, cy: 64, apx: 26, apy: 106, d: 10.2, delay: 5.1 },
            { cx: 176, cy: 82, apx: -24, apy: 92, d: 8.8, delay: 7.2 },
          ].map((ap, i) => (
            <ellipse
              key={i}
              cx={ap.cx}
              cy={ap.cy}
              rx="3.6"
              ry="2"
              fill={fp.petal}
              className="anim-ambient-petal"
              style={
                {
                  '--apx': `${ap.apx}px`,
                  '--apy': `${ap.apy}px`,
                  '--apd': `${ap.d}s`,
                  animationDelay: `${ap.delay}s`,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Floating glowing fireflies orbiting the living tree */}
          {[
            { cx: 78, cy: 112, fx: 12, fy: -16, d: 5.4, delay: 0 },
            { cx: 242, cy: 104, fx: -14, fy: -12, d: 6.2, delay: 1.4 },
            { cx: 102, cy: 148, fx: 10, fy: -10, d: 4.8, delay: 2.6 },
            { cx: 222, cy: 144, fx: -10, fy: -14, d: 5.8, delay: 3.3 },
            { cx: 162, cy: 24, fx: 14, fy: 8, d: 6.5, delay: 0.8 },
          ].map((ff, i) => (
            <g key={i}>
              <circle
                cx={ff.cx}
                cy={ff.cy}
                r="6"
                fill="var(--gold)"
                opacity="0.22"
                className="anim-firefly"
                style={
                  {
                    '--fx': `${ff.fx}px`,
                    '--fy': `${ff.fy}px`,
                    '--fd': `${ff.d}s`,
                    animationDelay: `${ff.delay}s`,
                  } as React.CSSProperties
                }
              />
              <circle
                cx={ff.cx}
                cy={ff.cy}
                r="2.1"
                fill="#fff6dd"
                className="anim-firefly"
                style={
                  {
                    '--fx': `${ff.fx}px`,
                    '--fy': `${ff.fy}px`,
                    '--fd': `${ff.d}s`,
                    animationDelay: `${ff.delay}s`,
                  } as React.CSSProperties
                }
              />
            </g>
          ))}

          {/* Fallen petals on meadow */}
          {[112, 134, 152, 174, 198, 212].map((px, i) => (
            <ellipse
              key={px}
              cx={px}
              cy={169 + (i % 3) * 2.5}
              rx="3.5"
              ry="1.8"
              fill={fp.petal}
              opacity="0.78"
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
              fill={fp.petal}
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
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--line)]">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${Math.max(4, pct)}%`,
              background: 'linear-gradient(90deg, var(--p1), var(--gold))',
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[12px] text-[var(--mute)]">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-[var(--gold)]" />
            {totalXp} total XP
          </span>
          <span>+{todayXp} earned today</span>
        </div>
      </div>
    </div>
  );
}
