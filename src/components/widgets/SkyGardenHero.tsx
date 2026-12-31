'use client';

import React, { useMemo } from 'react';
import { Brain, Coffee, Feather, Flame, Heart, Sparkles, SlidersHorizontal, SunMedium } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import {
  computeTotalXp,
  dateKey,
  formatLongDay,
  get2027Status,
  getBestOverallStreak,
  getCycleInfo,
  getForestLevelInfo,
  isHabitDone,
  todayDate,
} from '@/lib/dates';

export function SkyGardenHero() {
  const {
    state,
    updateState,
    areaMap,
    setCustomizeOpen,
    setActiveView,
    setBrainDumpOpen,
    setResetModalMode,
    setWrappedOpen,
  } = usePlanner();
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  const phase: 'dawn' | 'day' | 'dusk' | 'night' =
    hour >= 5 && hour < 8.5
      ? 'dawn'
      : hour >= 8.5 && hour < 17.5
      ? 'day'
      : hour >= 17.5 && hour < 20.5
      ? 'dusk'
      : 'night';

  const palettes = {
    dawn: {
      sky0: '#2d2248',
      sky1: '#8b6484',
      sky2: '#f0b89e',
      hill0: '#3c3152',
      hill1: '#28223d',
      meadow: '#1e1d33',
      sun: '#ffe8c4',
    },
    day: {
      sky0: '#3d5894',
      sky1: '#7e9bc9',
      sky2: '#ead5cf',
      hill0: '#536285',
      hill1: '#374463',
      meadow: '#27364f',
      sun: '#fff6de',
    },
    dusk: {
      sky0: '#241c44',
      sky1: '#6e497a',
      sky2: '#d99a8a',
      hill0: '#34264f',
      hill1: '#211938',
      meadow: '#18142b',
      sun: '#ffd8a8',
    },
    night: {
      sky0: '#0f1632',
      sky1: '#232856',
      sky2: '#4c3e73',
      hill0: '#1f2345',
      hill1: '#151933',
      meadow: '#10142a',
      sun: '#f5ecd8',
    },
  }[phase];

  const today = todayDate();
  const tk = dateKey(today);
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const bloomCount = state.habits.filter((h) => isHabitDone(state, h, tk)).length;
  const totalHabits = state.habits.length;
  const totalXp = computeTotalXp(state);
  const { current: forest } = getForestLevelInfo(totalXp);
  const bestStreak = getBestOverallStreak(state);
  const status2027 = get2027Status(today);
  const cycle = getCycleInfo(state, today);
  const todayEnergy = state.checkins[tk]?.energy;
  const suggestGentle = cycle.suggestLowEnergy || (todayEnergy !== undefined && todayEnergy <= 4);
  const isSunday = today.getDay() === 0;

  const flowers = useMemo(() => {
    const list = state.habits;
    if (list.length === 0) return [];
    return list.slice(0, 14).map((h, i) => {
      const done = isHabitDone(state, h, tk);
      const count = Math.min(list.length, 14);
      const x =
        count === 1
          ? 520
          : 150 + (i / (count - 1)) * 780 + Math.sin(i * 2.3) * 16;
      const stemH = 38 + ((i * 19) % 28);
      const color = h.color || areaMap[h.areaId]?.color || '#e598aa';
      return { id: h.id, name: h.name, done, x, stemH, color, idx: i };
    });
  }, [state, tk, areaMap]);

  return (
    <section
      className="relative overflow-hidden rounded-[28px] border border-[var(--glass-b)] shadow-2xl"
      style={{
        minHeight: '235px',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2), 0 26px 56px -28px rgba(4,6,20,0.72)',
      }}
    >
      {/* Panoramic Twilight Sky & Blooming Meadow SVG */}
      <svg
        viewBox="0 0 1200 280"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sgSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={palettes.sky0} />
            <stop offset="0.58" stopColor={palettes.sky1} />
            <stop offset="1" stopColor={palettes.sky2} />
          </linearGradient>
          <radialGradient id="sgMoonGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={palettes.sun} stopOpacity="0.65" />
            <stop offset="1" stopColor={palettes.sun} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sgWin" cx="0.5" cy="0.5" r="0.6">
            <stop offset="0" stopColor="#ffe599" stopOpacity="0.95" />
            <stop offset="1" stopColor="#ffaa4c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sgBalloon" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f5c99f" />
            <stop offset="0.55" stopColor="#d98996" />
            <stop offset="1" stopColor="#7a4c78" />
          </linearGradient>
        </defs>

        <rect width="1200" height="280" fill="url(#sgSky)" />

        {/* Stars */}
        {(phase === 'night' || phase === 'dusk' || phase === 'dawn') &&
          Array.from({ length: 44 }, (_, i) => {
            const cx = (i * 137) % 1180;
            const cy = 14 + ((i * 53) % 115);
            const r = i % 4 === 0 ? 1.8 : 1.0;
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={r}
                fill="#fffaf0"
                className={i % 3 === 0 ? 'anim-twinkle' : undefined}
                style={{
                  opacity: phase === 'night' ? 0.85 : 0.45,
                  animationDelay: `${(i * 0.27) % 3}s`,
                }}
              />
            );
          })}

        {/* Sun / Moon */}
        <circle cx="805" cy="118" r="76" fill="url(#sgMoonGlow)" />
        {phase === 'night' ? (
          <>
            <circle cx="805" cy="118" r="22" fill="#f7edd6" />
            <circle cx="814" cy="112" r="19" fill={palettes.sky0} opacity="0.88" />
          </>
        ) : (
          <circle cx="805" cy="118" r="24" fill={palettes.sun} opacity="0.92" />
        )}

        {/* Drifting soft clouds */}
        <g className="anim-drift" opacity="0.22" fill="#fff5ee">
          <ellipse cx="260" cy="68" rx="68" ry="14" />
          <ellipse cx="290" cy="58" rx="34" ry="16" />
          <ellipse cx="700" cy="96" rx="82" ry="15" />
          <ellipse cx="670" cy="84" rx="38" ry="18" />
        </g>

        {/* Floating Hot Air Balloon */}
        <g transform="translate(650, 74)">
          <g className="anim-float">
            <line x1="20" y1="44" x2="17" y2="56" stroke="#d9c6b0" strokeWidth="0.9" />
            <line x1="28" y1="44" x2="31" y2="56" stroke="#d9c6b0" strokeWidth="0.9" />
            <rect x="16" y="55" width="16" height="10" rx="2" fill="#5e3a32" />
            <circle cx="24" cy="24" r="22" fill="url(#sgBalloon)" />
            <ellipse
              cx="24"
              cy="24"
              rx="10"
              ry="22"
              fill="none"
              stroke="#fff4e6"
              strokeOpacity="0.35"
              strokeWidth="1.2"
            />
            <path d="M10 38 Q24 52 38 38" fill="#8b526c" />
          </g>
        </g>

        {/* Distant rolling hills */}
        <path
          d="M0 198 Q240 148 520 184 T1020 168 Q1120 160 1200 182 V280 H0 Z"
          fill={palettes.hill0}
          opacity="0.72"
        />
        <path
          d="M0 218 Q280 182 590 210 T1200 196 V280 H0 Z"
          fill={palettes.hill1}
          opacity="0.9"
        />

        {/* Cozy glowing cottage on right ridge */}
        <g transform="translate(1038, 168)">
          <circle cx="28" cy="30" r="26" fill="url(#sgWin)" opacity="0.5" />
          <path d="M6 22 L28 4 L50 22 Z" fill="#2c1d30" />
          <rect x="11" y="22" width="34" height="28" fill="#211829" />
          <rect x="37" y="6" width="6" height="12" fill="#2a1e30" />
          <rect x="18" y="28" width="9" height="10" rx="1.5" fill="#ffd98a" />
          <rect x="31" y="28" width="7" height="10" rx="1.5" fill="#ffd98a" opacity="0.85" />
          <rect x="24" y="40" width="8" height="10" rx="1" fill="#4a2e38" />
        </g>

        {/* Foreground meadow */}
        <path
          d="M0 236 Q320 214 680 234 T1200 226 V280 H0 Z"
          fill={palettes.meadow}
        />

        {/* Subtle grass blades */}
        {Array.from({ length: 24 }, (_, i) => {
          const gx = 30 + i * 50;
          return (
            <path
              key={i}
              d={`M${gx} 274 Q${gx - 4} 260 ${gx - 8} 254 M${gx} 274 Q${gx + 4} 262 ${gx + 7} 256`}
              stroke="#5c7d78"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.32"
              fill="none"
            />
          );
        })}

        {/* Blooming habit flowers */}
        {flowers.map((f) => {
          const baseY = 266;
          const topY = baseY - f.stemH;
          return (
            <g
              key={f.id}
              className="anim-sway"
              style={{ animationDelay: `${(f.idx * -0.45).toFixed(2)}s` }}
            >
              <title>
                {f.name} — {f.done ? 'in bloom today' : 'waiting to bloom'}
              </title>
              <path
                d={`M${f.x} ${baseY} Q${f.x + (f.idx % 2 === 0 ? 5 : -5)} ${
                  baseY - f.stemH * 0.55
                } ${f.x} ${topY}`}
                stroke={f.done ? '#77aa88' : '#536270'}
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              {/* Leaf */}
              <path
                d={`M${f.x} ${baseY - f.stemH * 0.4} Q${
                  f.idx % 2 === 0 ? f.x + 12 : f.x - 12
                } ${baseY - f.stemH * 0.52} ${
                  f.idx % 2 === 0 ? f.x + 15 : f.x - 15
                } ${baseY - f.stemH * 0.35} Q${
                  f.idx % 2 === 0 ? f.x + 8 : f.x - 8
                } ${baseY - f.stemH * 0.28} ${f.x} ${baseY - f.stemH * 0.4} Z`}
                fill={f.done ? '#6d9b7b' : '#4a5869'}
                opacity="0.9"
              />
              {f.done ? (
                <g transform={`translate(${f.x}, ${topY})`}>
                  <circle r="16" fill={f.color} opacity="0.22" />
                  {[0, 72, 144, 216, 288].map((ang) => (
                    <ellipse
                      key={ang}
                      cx="0"
                      cy="-7.5"
                      rx="4.6"
                      ry="7.8"
                      fill={f.color}
                      transform={`rotate(${ang})`}
                    />
                  ))}
                  <circle r="4.4" fill="#fff2c2" />
                </g>
              ) : (
                <g transform={`translate(${f.x}, ${topY})`}>
                  <ellipse cx="0" cy="-3" rx="4.2" ry="6.5" fill={f.color} opacity="0.4" />
                  <circle cy="-2" r="2.2" fill="#e8e2d8" opacity="0.45" />
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Overlay Content */}
      <div className="relative z-10 flex min-h-[235px] flex-col justify-between p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h1
              className="font-serif-display text-3xl sm:text-[42px] leading-[1.08] text-[#fbf6f0]"
              style={{ textShadow: '0 2px 18px rgba(10,12,28,0.55)' }}
            >
              {greeting}
              {state.name ? `, ${state.name}` : ''}
            </h1>
            <p
              className="mt-1.5 text-[14px] sm:text-[15px] text-[#efe8e0]/85"
              style={{ textShadow: '0 1px 10px rgba(10,12,28,0.5)' }}
            >
              {formatLongDay(today)} ·{' '}
              {totalHabits > 0
                ? `${bloomCount} of ${totalHabits} in bloom`
                : 'Plant a habit to start your garden'}
            </p>
            {state.intention && (
              <p className="mt-2.5 inline-block border-l-2 border-[#e5c589]/80 pl-3 text-[13.5px] text-[#f5efe8]/85 max-w-md">
                {state.intention}
              </p>
            )}
          </div>

          {/* Right status badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-[12.5px] font-medium text-[#f8f2ea]"
              style={{ background: 'rgba(15,20,42,0.42)', backdropFilter: 'blur(12px)' }}
            >
              {status2027.label}
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-[12.5px] font-medium text-[#ffd79e]"
              style={{ background: 'rgba(15,20,42,0.42)', backdropFilter: 'blur(12px)' }}
            >
              <Flame className="h-3.5 w-3.5" />
              {bestStreak}d
            </span>
            <button
              type="button"
              onClick={() => setActiveView('habits')}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-[12.5px] font-medium text-[#f3dfb0] transition-colors hover:border-[#f3dfb0]/50"
              style={{ background: 'rgba(15,20,42,0.42)', backdropFilter: 'blur(12px)' }}
              title={`Forest Lv ${forest.level} · ${forest.name}`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {totalXp} XP
            </button>
            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-[12.5px] text-[#f5efe8] transition-colors hover:bg-white/15"
              style={{ background: 'rgba(15,20,42,0.42)', backdropFilter: 'blur(12px)' }}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Customize
            </button>
          </div>
        </div>

        {/* Calm action strip: Brain Dump, Low-Energy, Guided Reset, Life Wrapped */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBrainDumpOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-[12px] text-[#f5efe8] transition-colors hover:bg-white/15"
              style={{ background: 'rgba(15,20,42,0.42)', backdropFilter: 'blur(12px)' }}
            >
              <Brain className="h-3.5 w-3.5 text-[#f3dfb0]" />
              Brain Dump
              {state.brainDump.length > 0 && (
                <span className="rounded-full bg-[#f3dfb0] px-1.5 text-[10px] font-semibold text-[#1a1420]">
                  {state.brainDump.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, lowEnergyMode: true }))}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-[12px] text-[#f5efe8] transition-colors hover:bg-white/15"
              style={{ background: 'rgba(15,20,42,0.42)', backdropFilter: 'blur(12px)' }}
            >
              <Feather className="h-3.5 w-3.5 text-[#c8dcfa]" />
              Low-Energy
            </button>
            <button
              type="button"
              onClick={() => setResetModalMode(isSunday ? 'sunday' : 'morning')}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-[12px] text-[#f5efe8] transition-colors hover:bg-white/15"
              style={{ background: 'rgba(15,20,42,0.42)', backdropFilter: 'blur(12px)' }}
            >
              {isSunday ? (
                <SunMedium className="h-3.5 w-3.5 text-[#ffd79e]" />
              ) : (
                <Coffee className="h-3.5 w-3.5 text-[#ffd79e]" />
              )}
              {isSunday ? 'Sunday Reset' : 'Morning Coffee'}
            </button>
            <button
              type="button"
              onClick={() => setWrappedOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-[12px] text-[#f5efe8] transition-colors hover:bg-white/15"
              style={{ background: 'rgba(15,20,42,0.42)', backdropFilter: 'blur(12px)' }}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#f3b6c6]" />
              Life Wrapped
            </button>
          </div>

          {suggestGentle && (
            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, lowEnergyMode: true }))}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#f3b6c6]/45 px-3 py-1 text-[12px] text-[#ffe8ef]"
              style={{ background: 'rgba(40,18,36,0.55)', backdropFilter: 'blur(12px)' }}
            >
              <Heart className="h-3 w-3 text-[#f3b6c6]" />
              {cycle.isPeriod
                ? 'Period grace day — try gentle mode?'
                : 'Low energy today — lighten your view?'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
