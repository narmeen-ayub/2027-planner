'use client';

import React from 'react';
import { Flame, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { STARTER_HABITS, createId } from '@/lib/defaults';
import { addDays, dateKey, getHabitStreak, isHabitDone, todayDate } from '@/lib/dates';
import { HabitCardsWidget } from '../widgets/HabitCardsWidget';
import { ConsistencyHeatmap } from '../widgets/ConsistencyHeatmap';
import { ForestTreeWidget } from '../widgets/ForestTreeWidget';

export function HabitsView() {
  const { state, updateState, areaMap, toast } = usePlanner();
  const tk = dateKey(todayDate());
  const y0 = new Date(2027, 0, 1);
  const existingNames = new Set(state.habits.map((h) => h.name.toLowerCase()));

  const addStarter = (s: (typeof STARTER_HABITS)[number]) => {
    const fallback = state.lifeAreas[0]?.id ?? 'body';
    const areaId = state.lifeAreas.some((a) => a.id === s.areaId) ? s.areaId : fallback;
    updateState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: createId(),
          name: s.name,
          areaId,
          kind: s.kind,
          target: s.target,
          unit: s.unit,
          xp: s.xp,
          createdAt: tk,
        },
      ],
    }));
    toast(`Planted: ${s.name}`);
  };

  return (
    <div className="space-y-5 anim-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="bento-label text-[var(--gold)]">2027 Planner · Rituals</div>
          <h1 className="font-serif-display mt-1 text-3xl sm:text-4xl text-[var(--ink)]">
            Habits &amp; Forest
          </h1>
          <p className="mt-1 text-[14.5px] text-[var(--mute)]">
            Small rituals done gently. Every bloom feeds your living blossom tree.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const active = Boolean(state.graceDays[tk]);
            updateState((prev) => ({
              ...prev,
              graceDays: { ...prev.graceDays, [tk]: !active },
            }));
            toast(
              active
                ? 'Grace day removed.'
                : 'Grace day active — your streaks stay protected today.'
            );
          }}
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-[13px] transition-all ${
            state.graceDays[tk] ? 'gold-btn font-medium' : 'glass-btn text-[var(--ink)]'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          {state.graceDays[tk] ? 'Grace Day Active' : 'Take a Grace Day'}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <HabitCardsWidget showAddButton />
        </div>
        <div className="lg:col-span-4">
          <ForestTreeWidget />
        </div>
      </div>

      <ConsistencyHeatmap weeks={38} />

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Streak list & remove */}
        <div className="bento-card lg:col-span-6 p-5 space-y-3">
          <h2 className="bento-label">Your habits &amp; streaks</h2>
          {state.habits.length === 0 ? (
            <p className="text-[14px] text-[var(--mute)] py-4">
              No habits planted yet. Choose one from the starter library or tap Plant another.
            </p>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {state.habits.map((h) => {
                const st = getHabitStreak(state, h);
                const area = areaMap[h.areaId];
                return (
                  <div key={h.id} className="flex items-center justify-between py-2.5 text-[14.5px]">
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: area?.color ?? 'var(--gold)' }}
                      />
                      <span className="truncate text-[var(--ink)]">{h.name}</span>
                    </span>
                    <span className="flex items-center gap-3 shrink-0">
                      <span className="inline-flex items-center gap-1 text-[12.5px] text-[#f0be7a]">
                        <Flame className="h-3.5 w-3.5" /> {st}d
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            habits: prev.habits.filter((x) => x.id !== h.id),
                          }))
                        }
                        className="text-[var(--mute)] hover:text-rose-400"
                        aria-label={`Remove ${h.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 52 weeks of 2027 */}
        <div className="bento-card lg:col-span-6 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="bento-label">2027 in 52 weeks</h2>
            <span className="text-[12px] text-[var(--mute)]">Deepest = most kept</span>
          </div>
          <div className="grid grid-cols-13 gap-1.5">
            {Array.from({ length: 52 }, (_, i) => {
              const s = addDays(y0, i * 7);
              let done = 0;
              for (let d = 0; d < 7; d++) {
                const dk = dateKey(addDays(s, d));
                done += state.habits.filter((h) => isHabitDone(state, h, dk)).length;
              }
              const total = state.habits.length * 7;
              const ratio = total > 0 ? done / total : 0;
              const t = todayDate();
              const isNow = t >= s && t < addDays(s, 7);
              return (
                <div
                  key={i}
                  title={`Week ${i + 1} · ${Math.round(ratio * 100)}%`}
                  className={`aspect-square rounded-[5px] ${
                    isNow ? 'ring-1.5 ring-[var(--gold)]' : ''
                  }`}
                  style={{
                    background:
                      ratio > 0
                        ? `color-mix(in srgb, var(--gold) ${Math.round(25 + ratio * 75)}%, var(--card2))`
                        : 'var(--card2)',
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Starter library */}
      <div className="bento-card p-5 space-y-3">
        <h2 className="bento-label">Starter habit library · Tap to plant</h2>
        <div className="flex flex-wrap gap-2">
          {STARTER_HABITS.map((s) => {
            const exists = existingNames.has(s.name.toLowerCase());
            return (
              <button
                key={s.name}
                type="button"
                disabled={exists}
                onClick={() => addStarter(s)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] transition-all ${
                  exists
                    ? 'bg-[var(--card2)] text-[var(--mute)] opacity-55 cursor-default'
                    : 'glass-btn text-[var(--ink)] hover:border-[var(--gold)]/60'
                }`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{s.name}</span>
                {s.kind === 'count' && (
                  <span className="text-[11.5px] opacity-70">
                    · {s.target} {s.unit}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
