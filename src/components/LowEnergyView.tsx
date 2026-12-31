'use client';

import React from 'react';
import { Check, Feather, Heart, Maximize2, Sparkles } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import {
  dateKey,
  formatLongDay,
  getCycleInfo,
  isHabitDone,
  todayDate,
} from '@/lib/dates';
import { BreatheWidget } from './widgets/BreatheWidget';

export function LowEnergyView() {
  const { state, updateState, areaMap, emitXp, setBrainDumpOpen, setActiveView } =
    usePlanner();

  const today = todayDate();
  const tk = dateKey(today);
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const cycle = getCycleInfo(state, today);

  const dayMeta = state.days[tk] ?? {
    oneThing: '',
    threeGood: ['', '', ''] as [string, string, string],
  };

  // Pick at most 3 gentle undone things for today
  const openTasks = (state.items[tk] ?? []).filter((i) => !i.done).slice(0, 2);
  const openHabits = state.habits
    .filter((h) => !isHabitDone(state, h, tk))
    .slice(0, Math.max(0, 3 - openTasks.length));

  const toggleTask = (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    updateState((prev) => ({
      ...prev,
      items: {
        ...prev.items,
        [tk]: (prev.items[tk] ?? []).map((i) =>
          i.id === id ? { ...i, done: !i.done } : i
        ),
      },
    }));
    emitXp(e.currentTarget, '+10 XP · Gently done');
  };

  const toggleHabit = (habitId: string, target: number, e: React.MouseEvent<HTMLButtonElement>) => {
    updateState((prev) => ({
      ...prev,
      habitLog: {
        ...prev.habitLog,
        [`${habitId}|${tk}`]: target > 1 ? target : 1,
      },
    }));
    emitXp(e.currentTarget, '+15 XP · Soft bloom');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 py-4 anim-fade-in">
      <div className="bento-card p-6 sm:p-8 text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--glass-b)] bg-[var(--card2)] px-3.5 py-1 text-[12px] text-[var(--gold)]">
          <Feather className="h-3.5 w-3.5" />
          <span>Low-Energy Mode · Gentle view</span>
        </div>
        <h1 className="font-serif-display text-3xl sm:text-4xl text-[var(--ink)]">
          {greeting}
          {state.name ? `, ${state.name}` : ''}
        </h1>
        <p className="text-[14.5px] text-[var(--mute)]">
          {formatLongDay(today)}. Everything noisy is tucked away. Pick just one tiny thing — or simply rest.
        </p>
        {cycle.isPeriod && (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-[var(--card2)] px-3.5 py-1 text-[12.5px] text-[var(--accent)]">
            <Heart className="h-3.5 w-3.5" />
            Grace day active — Salah &amp; streaks gently paused.
          </p>
        )}
      </div>

      {/* The One Thing */}
      <div className="bento-card p-6 space-y-2">
        <div className="bento-label text-[var(--gold)]">If only one thing happens today</div>
        <input
          className="font-serif-display w-full border-b border-[var(--line)] bg-transparent pb-2 text-2xl text-[var(--ink)] placeholder:text-[var(--mute)]/55 outline-none focus:border-[var(--gold)]"
          placeholder="Drink water, send one email, or rest…"
          value={dayMeta.oneThing}
          onChange={(e) =>
            updateState((prev) => ({
              ...prev,
              days: {
                ...prev.days,
                [tk]: { ...dayMeta, oneThing: e.target.value },
              },
            }))
          }
        />
      </div>

      {/* Up to 3 tiny doable items */}
      <div className="bento-card p-6 space-y-3">
        <div className="bento-label">Up to 3 tiny steps</div>
        {openTasks.length === 0 && openHabits.length === 0 ? (
          <p className="py-4 text-center text-[14.5px] text-[var(--mute)]">
            Nothing pressing left today. You’re allowed to just breathe.
          </p>
        ) : (
          <div className="space-y-2.5">
            {openTasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={(e) => toggleTask(t.id, e)}
                className="flex w-full items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-3.5 text-left transition-all hover:border-[var(--gold)]/60"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--gold)]/70">
                  <Check className="h-3.5 w-3.5 opacity-0" />
                </span>
                <span className="flex-1 text-[15px] text-[var(--ink)]">{t.title}</span>
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: areaMap[t.areaId]?.color ?? 'var(--gold)' }}
                />
              </button>
            ))}
            {openHabits.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={(e) => toggleHabit(h.id, h.target, e)}
                className="flex w-full items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-3.5 text-left transition-all hover:border-[var(--gold)]/60"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--accent)]/70" />
                <span className="flex-1 text-[15px] text-[var(--ink)]">{h.name}</span>
                <span className="text-[12px] text-[var(--mute)]">Gentle habit</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <BreatheWidget />

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => setBrainDumpOpen(true)}
          className="glass-btn rounded-full px-4 py-2 text-[13.5px]"
        >
          Empty head (Brain Dump)
        </button>
        <button
          type="button"
          onClick={() => setActiveView('spiritual')}
          className="glass-btn flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--gold)]" />
          Quiet Spiritual sanctuary
        </button>
        <button
          type="button"
          onClick={() => updateState((prev) => ({ ...prev, lowEnergyMode: false }))}
          className="pg-btn flex items-center gap-1.5 rounded-full px-5 py-2 text-[13.5px] font-medium"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          Return to full dashboard
        </button>
      </div>
    </div>
  );
}
