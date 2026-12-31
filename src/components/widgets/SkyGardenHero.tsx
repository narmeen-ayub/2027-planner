'use client';

import React, { useMemo } from 'react';
import { Brain, Coffee, Feather, Flame, Heart, Sparkles, SlidersHorizontal, SunMedium } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import type { MoodId } from '@/types/planner';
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

interface SkyPalette {
  sky0: string;
  sky1: string;
  sky2: string;
  hill0: string;
  hill1: string;
  meadow: string;
  sun: string;
  balloon0: string;
  balloon1: string;
  balloon2: string;
  balloonStripe: string;
  cottageRoof: string;
  cottageWall: string;
  cottageDoor: string;
  grass: string;
}

const DARK_MOOD_PALETTES: Record<MoodId, SkyPalette & { dawnHorizon: string; daySky1: string; daySky2: string }> = {
  midnight: {
    sky0: '#0f1632',
    sky1: '#263469',
    sky2: '#56649c',
    dawnHorizon: '#8d6b8e',
    daySky1: '#2b447c',
    daySky2: '#6382b8',
    hill0: '#212b52',
    hill1: '#161e3c',
    meadow: '#10162e',
    sun: '#f5ecd8',
    balloon0: '#d8e2ff',
    balloon1: '#7c96db',
    balloon2: '#384c88',
    balloonStripe: '#4b61a6',
    cottageRoof: '#1b2140',
    cottageWall: '#141932',
    cottageDoor: '#2f3d66',
    grass: '#5c77a6',
  },
  bordeaux: {
    sky0: '#220811',
    sky1: '#5a1c31',
    sky2: '#a64d65',
    dawnHorizon: '#c97b84',
    daySky1: '#6e263c',
    daySky2: '#b86c7e',
    hill0: '#3f1524',
    hill1: '#2c0d18',
    meadow: '#1e0911',
    sun: '#fcecd8',
    balloon0: '#f8d3c4',
    balloon1: '#d97b93',
    balloon2: '#6e233a',
    balloonStripe: '#8a3147',
    cottageRoof: '#2a0e18',
    cottageWall: '#1d0910',
    cottageDoor: '#4e2030',
    grass: '#9e5a6c',
  },
  champagne: {
    sky0: '#1e1409',
    sky1: '#593e1f',
    sky2: '#b5894f',
    dawnHorizon: '#d9ab6c',
    daySky1: '#735129',
    daySky2: '#cca46c',
    hill0: '#3e2b15',
    hill1: '#2b1d0e',
    meadow: '#1d140a',
    sun: '#fff2d2',
    balloon0: '#fff0cc',
    balloon1: '#d4a35d',
    balloon2: '#6e4e24',
    balloonStripe: '#8c6632',
    cottageRoof: '#2c1d0f',
    cottageWall: '#1f140a',
    cottageDoor: '#50371c',
    grass: '#9e8355',
  },
  riviera: {
    sky0: '#081b1e',
    sky1: '#1c4d53',
    sky2: '#539494',
    dawnHorizon: '#8cb8b0',
    daySky1: '#26686e',
    daySky2: '#7db9b5',
    hill0: '#14383d',
    hill1: '#0e282c',
    meadow: '#091c1f',
    sun: '#f5f0d8',
    balloon0: '#f2e2be',
    balloon1: '#69b3ae',
    balloon2: '#1f5a60',
    balloonStripe: '#2d7278',
    cottageRoof: '#112c30',
    cottageWall: '#0b1f22',
    cottageDoor: '#1e4a50',
    grass: '#528f8b',
  },
  amethyst: {
    sky0: '#150b26',
    sky1: '#462a75',
    sky2: '#8c6bbd',
    dawnHorizon: '#b888c8',
    daySky1: '#5a3991',
    daySky2: '#a98cd6',
    hill0: '#2d1a4d',
    hill1: '#1f1136',
    meadow: '#140b24',
    sun: '#f7ecfc',
    balloon0: '#f3dff8',
    balloon1: '#b48ce0',
    balloon2: '#4f3082',
    balloonStripe: '#6b47a6',
    cottageRoof: '#211238',
    cottageWall: '#160c26',
    cottageDoor: '#3c2561',
    grass: '#7c63a6',
  },
};

const LIGHT_MOOD_PALETTES: Record<MoodId, SkyPalette> = {
  midnight: {
    sky0: '#d2dcf6',
    sky1: '#e6eaf8',
    sky2: '#f5f2ee',
    hill0: '#adbce0',
    hill1: '#8fa3cf',
    meadow: '#768cbc',
    sun: '#fff3d6',
    balloon0: '#f5e4cc',
    balloon1: '#7b93d4',
    balloon2: '#4b61a6',
    balloonStripe: '#3d5296',
    cottageRoof: '#43568a',
    cottageWall: '#5b6fa6',
    cottageDoor: '#2f3d68',
    grass: '#53699e',
  },
  bordeaux: {
    sky0: '#eed0d6',
    sky1: '#f6e3e5',
    sky2: '#faf3eb',
    hill0: '#d4a2af',
    hill1: '#ba7e90',
    meadow: '#9e5d72',
    sun: '#fff5df',
    balloon0: '#fce8d5',
    balloon1: '#cf7991',
    balloon2: '#8a3147',
    balloonStripe: '#6f2336',
    cottageRoof: '#6e273a',
    cottageWall: '#8c3c52',
    cottageDoor: '#4f1b2a',
    grass: '#824256',
  },
  champagne: {
    sky0: '#f0dfc0',
    sky1: '#f7ecd6',
    sky2: '#fcf8ee',
    hill0: '#d9c095',
    hill1: '#c2a372',
    meadow: '#a88756',
    sun: '#fff9e8',
    balloon0: '#fff5dc',
    balloon1: '#cfa362',
    balloon2: '#8c6632',
    balloonStripe: '#6e4e24',
    cottageRoof: '#6b4d27',
    cottageWall: '#8c683a',
    cottageDoor: '#4f371a',
    grass: '#8a6d43',
  },
  riviera: {
    sky0: '#c7e8e4',
    sky1: '#e0f3f0',
    sky2: '#f5f8f5',
    hill0: '#99cbc6',
    hill1: '#76b0ac',
    meadow: '#589693',
    sun: '#fff8e2',
    balloon0: '#faebd0',
    balloon1: '#60ada9',
    balloon2: '#2b6f75',
    balloonStripe: '#1f5a60',
    cottageRoof: '#22555a',
    cottageWall: '#347378',
    cottageDoor: '#163d40',
    grass: '#3a7a77',
  },
  amethyst: {
    sky0: '#dfd2f4',
    sky1: '#eee7fa',
    sky2: '#f9f5fc',
    hill0: '#bea8df',
    hill1: '#a085c9',
    meadow: '#8367b0',
    sun: '#fff4de',
    balloon0: '#fae8f6',
    balloon1: '#a885db',
    balloon2: '#6a47a6',
    balloonStripe: '#503285',
    cottageRoof: '#4d317d',
    cottageWall: '#67489c',
    cottageDoor: '#37215c',
    grass: '#634894',
  },
};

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
  const isLight = state.theme === 'light';
  const mood: MoodId = state.mood in DARK_MOOD_PALETTES ? state.mood : 'midnight';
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

  const palettes: SkyPalette = isLight
    ? LIGHT_MOOD_PALETTES[mood]
    : (() => {
        const base = DARK_MOOD_PALETTES[mood];
        if (phase === 'dawn' || phase === 'dusk') {
          return { ...base, sky2: base.dawnHorizon };
        }
        if (phase === 'day') {
          return { ...base, sky1: base.daySky1, sky2: base.daySky2 };
        }
        return base;
      })();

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

  const pillStyle: React.CSSProperties = isLight
    ? { background: 'rgba(255,255,255,0.74)', backdropFilter: 'blur(12px)' }
    : {
        background: 'color-mix(in srgb, var(--deep2) 56%, transparent)',
        backdropFilter: 'blur(12px)',
      };
  const pillClass = isLight
    ? 'inline-flex items-center gap-1.5 rounded-full border border-[var(--glass-b)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--ink)] transition-colors hover:bg-white/90'
    : 'inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-[12.5px] font-medium text-[#f8f2ea] transition-colors hover:bg-white/15';
  const actionPillClass = isLight
    ? 'inline-flex items-center gap-1.5 rounded-full border border-[var(--glass-b)] px-3 py-1 text-[12px] text-[var(--ink)] transition-colors hover:bg-white/90'
    : 'inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-[12px] text-[#f5efe8] transition-colors hover:bg-white/15';

  return (
    <section
      className="relative overflow-hidden rounded-[28px] border border-[var(--glass-b)] shadow-2xl"
      style={{
        minHeight: '235px',
        boxShadow: isLight
          ? 'inset 0 1px 0 var(--hi), 0 22px 48px -28px var(--shadow)'
          : 'inset 0 1px 0 rgba(255,255,255,0.18), 0 26px 56px -28px var(--shadow)',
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
            <stop offset="0" stopColor={palettes.balloon0} />
            <stop offset="0.55" stopColor={palettes.balloon1} />
            <stop offset="1" stopColor={palettes.balloon2} />
          </linearGradient>
          <mask id="sgMoonCut">
            <rect width="1200" height="280" fill="black" />
            <circle cx="805" cy="118" r="22" fill="white" />
            <circle cx="814" cy="112" r="19" fill="black" />
          </mask>
        </defs>

        <rect width="1200" height="280" fill="url(#sgSky)" />

        {/* Stars */}
        {!isLight &&
          (phase === 'night' || phase === 'dusk' || phase === 'dawn') &&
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
        {!isLight && phase === 'night' ? (
          <circle cx="805" cy="118" r="22" fill="#f7edd6" mask="url(#sgMoonCut)" />
        ) : (
          <circle cx="805" cy="118" r="24" fill={palettes.sun} opacity={isLight ? 0.96 : 0.92} />
        )}

        {/* Drifting soft clouds */}
        <g className="anim-drift" opacity={isLight ? 0.55 : 0.22} fill={isLight ? '#ffffff' : '#fff5ee'}>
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
            <path d="M10 38 Q24 52 38 38" fill={palettes.balloonStripe} />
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
          <circle cx="28" cy="30" r="26" fill="url(#sgWin)" opacity={isLight ? 0.35 : 0.5} />
          <path d="M6 22 L28 4 L50 22 Z" fill={palettes.cottageRoof} />
          <rect x="11" y="22" width="34" height="28" fill={palettes.cottageWall} />
          <rect x="37" y="6" width="6" height="12" fill={palettes.cottageRoof} />
          <rect x="18" y="28" width="9" height="10" rx="1.5" fill="#ffd98a" />
          <rect x="31" y="28" width="7" height="10" rx="1.5" fill="#ffd98a" opacity="0.85" />
          <rect x="24" y="40" width="8" height="10" rx="1" fill={palettes.cottageDoor} />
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
              stroke={palettes.grass}
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity={isLight ? 0.45 : 0.34}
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
              className={`font-serif-display text-3xl sm:text-[42px] leading-[1.08] ${
                isLight ? 'text-[var(--ink)]' : 'text-[#fbf6f0]'
              }`}
              style={isLight ? undefined : { textShadow: '0 2px 18px rgba(10,12,28,0.55)' }}
            >
              {greeting}
              {state.name ? `, ${state.name}` : ''}
            </h1>
            <p
              className={`mt-1.5 text-[14px] sm:text-[15px] ${
                isLight ? 'text-[var(--mute)]' : 'text-[#efe8e0]/85'
              }`}
              style={isLight ? undefined : { textShadow: '0 1px 10px rgba(10,12,28,0.5)' }}
            >
              {formatLongDay(today)} ·{' '}
              {totalHabits > 0
                ? `${bloomCount} of ${totalHabits} in bloom`
                : 'Plant a habit to start your garden'}
            </p>
            {state.intention && (
              <p
                className={`mt-2.5 inline-block border-l-2 border-[var(--gold)] pl-3 text-[13.5px] max-w-md ${
                  isLight ? 'text-[var(--ink)]/90' : 'text-[#f5efe8]/85'
                }`}
              >
                {state.intention}
              </p>
            )}
          </div>

          {/* Right status badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className={pillClass} style={pillStyle}>
              {status2027.label}
            </span>
            <span
              className={`${pillClass} ${isLight ? 'text-[var(--gold)]' : 'text-[#ffd79e]'}`}
              style={pillStyle}
            >
              <Flame className="h-3.5 w-3.5" />
              {bestStreak}d
            </span>
            <button
              type="button"
              onClick={() => setActiveView('habits')}
              className={`${pillClass} ${
                isLight
                  ? 'text-[var(--accent)] hover:border-[var(--accent)]/50'
                  : 'text-[#f3dfb0] hover:border-[#f3dfb0]/50'
              }`}
              style={pillStyle}
              title={`Forest Lv ${forest.level} · ${forest.name}`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {totalXp} XP
            </button>
            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className={pillClass}
              style={pillStyle}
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
              className={actionPillClass}
              style={pillStyle}
            >
              <Brain className="h-3.5 w-3.5 text-[var(--gold)]" />
              Brain Dump
              {state.brainDump.length > 0 && (
                <span className="rounded-full bg-[var(--gold)] px-1.5 text-[10px] font-semibold text-[#1a1420]">
                  {state.brainDump.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, lowEnergyMode: true }))}
              className={actionPillClass}
              style={pillStyle}
            >
              <Feather className="h-3.5 w-3.5 text-[var(--accent)]" />
              Low-Energy
            </button>
            <button
              type="button"
              onClick={() => setResetModalMode(isSunday ? 'sunday' : 'morning')}
              className={actionPillClass}
              style={pillStyle}
            >
              {isSunday ? (
                <SunMedium className="h-3.5 w-3.5 text-[var(--gold)]" />
              ) : (
                <Coffee className="h-3.5 w-3.5 text-[var(--gold)]" />
              )}
              {isSunday ? 'Sunday Reset' : 'Morning Coffee'}
            </button>
            <button
              type="button"
              onClick={() => setWrappedOpen(true)}
              className={actionPillClass}
              style={pillStyle}
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
              Life Wrapped
            </button>
          </div>

          {suggestGentle && (
            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, lowEnergyMode: true }))}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] ${
                isLight
                  ? 'border-[var(--accent)]/40 text-[var(--ink)]'
                  : 'border-[var(--accent)]/45 text-[#ffe8ef]'
              }`}
              style={{
                background: isLight
                  ? 'color-mix(in srgb, var(--p1) 14%, rgba(255,255,255,0.82))'
                  : 'color-mix(in srgb, var(--deep) 72%, transparent)',
                backdropFilter: 'blur(12px)',
              }}
            >
              <Heart className="h-3 w-3 text-[var(--accent)]" />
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
