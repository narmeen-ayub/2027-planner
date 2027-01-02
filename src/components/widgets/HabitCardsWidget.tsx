'use client';

import React, { useState } from 'react';
import { Check, Flame, Plus, Sprout, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import {
  dateKey,
  getHabitStreak,
  habitProgress,
  isHabitDone,
  todayDate,
} from '@/lib/dates';
import { createId } from '@/lib/defaults';
import type { Habit } from '@/types/planner';
import { ThemedSelect } from '../ThemedSelect';

export function HabitCardsWidget({
  showAddButton = true,
  compact = false,
}: {
  showAddButton?: boolean;
  compact?: boolean;
}) {
  const { state, updateState, areaMap, emitXp, setActiveView } = usePlanner();
  const tk = dateKey(todayDate());
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newArea, setNewArea] = useState(state.lifeAreas[0]?.id ?? 'body');
  const [newKind, setNewKind] = useState<'binary' | 'count'>('binary');
  const [newTarget, setNewTarget] = useState(1);
  const [newUnit, setNewUnit] = useState('min');
  const [rippleHabit, setRippleHabit] = useState<{ id: string; key: number } | null>(null);

  const doneCount = state.habits.filter((h) => isHabitDone(state, h, tk)).length;

  const toggleOrIncrement = (habit: Habit, e: React.MouseEvent<HTMLButtonElement>) => {
    const key = `${habit.id}|${tk}`;
    const cur = state.habitLog[key] ?? 0;
    const targetEl = e.currentTarget;

    if (habit.kind === 'binary') {
      const next = cur >= 1 ? 0 : 1;
      updateState((prev) => ({
        ...prev,
        habitLog: { ...prev.habitLog, [key]: next },
      }));
      if (next === 1) {
        setRippleHabit({ id: habit.id, key: Date.now() });
        setTimeout(() => setRippleHabit(null), 700);
        emitXp(targetEl, `+${habit.xp || 15} XP`, habit.color || areaMap[habit.areaId]?.color);
      }
    } else {
      const step = habit.target >= 20 ? 5 : 1;
      const next = cur >= habit.target ? 0 : Math.min(habit.target, cur + step);
      updateState((prev) => ({
        ...prev,
        habitLog: { ...prev.habitLog, [key]: next },
      }));
      if (cur < habit.target && next >= habit.target) {
        setRippleHabit({ id: habit.id, key: Date.now() });
        setTimeout(() => setRippleHabit(null), 700);
        emitXp(targetEl, `+${habit.xp || 20} XP`, habit.color || areaMap[habit.areaId]?.color);
      } else if (next > cur) {
        setRippleHabit({ id: habit.id, key: Date.now() });
        setTimeout(() => setRippleHabit(null), 700);
        emitXp(targetEl, `+${step} ${habit.unit}`, 'var(--accent)');
      }
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    updateState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: createId(),
          name: newName.trim(),
          areaId: prev.lifeAreas.some((a) => a.id === newArea)
            ? newArea
            : prev.lifeAreas[0]?.id ?? 'body',
          kind: newKind,
          target: newKind === 'count' ? Math.max(1, newTarget) : 1,
          unit: newKind === 'count' ? newUnit.trim() || 'times' : 'done',
          xp: newKind === 'count' ? 20 : 15,
          createdAt: tk,
        },
      ],
    }));
    setNewName('');
    setNewKind('binary');
    setNewTarget(1);
    setAdding(false);
  };

  return (
    <div className="bento-card p-5 h-full flex flex-col">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
            Habits
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            {state.habits.length > 0
              ? `${doneCount} of ${state.habits.length} done today`
              : 'Plant your daily rituals'}
          </p>
        </div>

        {/* Dot progress row */}
        <div className="flex items-center gap-2">
          {state.habits.length > 0 && (
            <div className="hidden sm:flex items-center gap-1">
              {state.habits.slice(0, 12).map((h) => {
                const done = isHabitDone(state, h, tk);
                const col = h.color || areaMap[h.areaId]?.color || 'var(--gold)';
                return (
                  <span
                    key={h.id}
                    className="h-2 w-2 rounded-full transition-all"
                    style={{
                      backgroundColor: done ? col : 'var(--line)',
                      boxShadow: done ? `0 0 8px ${col}` : undefined,
                    }}
                  />
                );
              })}
            </div>
          )}
          {compact && (
            <button
              type="button"
              onClick={() => setActiveView('habits')}
              className="text-[12.5px] text-[var(--mute)] hover:text-[var(--ink)]"
            >
              See all
            </button>
          )}
        </div>
      </div>

      {/* Cards grid */}
      <div
        className={`grid gap-2.5 ${
          compact
            ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4'
            : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5'
        }`}
      >
        {state.habits.map((h) => {
          const done = isHabitDone(state, h, tk);
          const prog = habitProgress(state, h, tk);
          const streak = getHabitStreak(state, h);
          const areaColor = h.color || areaMap[h.areaId]?.color || 'var(--accent)';
          const pct =
            h.kind === 'binary'
              ? done
                ? 100
                : 0
              : Math.min(100, Math.round((prog / Math.max(1, h.target)) * 100));

          return (
            <button
              key={h.id}
              type="button"
              onClick={(e) => toggleOrIncrement(h, e)}
              className={`group relative flex min-h-[116px] flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition-all hover:-translate-y-0.5 ${
                done
                  ? 'border-transparent'
                  : 'border-[var(--line)] bg-[var(--card2)] hover:border-[var(--glass-b)]'
              }`}
              style={
                done
                  ? {
                      background: `linear-gradient(155deg, color-mix(in srgb, ${areaColor} 28%, var(--card-solid)), var(--card-solid))`,
                      borderColor: `color-mix(in srgb, ${areaColor} 55%, transparent)`,
                    }
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-1">
                <span className="relative flex h-6 w-6 items-center justify-center">
                  {rippleHabit?.id === h.id && (
                    <span
                      key={rippleHabit.key}
                      aria-hidden="true"
                      className="anim-check-ripple pointer-events-none absolute inset-0 rounded-full border-2"
                      style={{ borderColor: areaColor }}
                    />
                  )}
                  <span
                    className="relative flex h-6 w-6 items-center justify-center rounded-full border transition-all"
                    style={{
                      backgroundColor: done ? areaColor : 'transparent',
                      borderColor: done ? areaColor : 'var(--mute)',
                    }}
                  >
                    {done ? (
                      <Check className="h-3.5 w-3.5 text-[#14111a] stroke-[2.6]" />
                    ) : (
                      <Plus className="h-3 w-3 text-[var(--mute)] opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </span>
                </span>
                <span className="flex items-center gap-1 text-[11px] text-[var(--mute)]">
                  {streak > 0 && (
                    <span
                      className={`inline-flex items-center gap-0.5 text-[var(--gold)] ${
                        streak >= 3 ? 'anim-streak-glow' : ''
                      }`}
                    >
                      <Flame className="h-3 w-3" />
                      {streak}
                    </span>
                  )}
                </span>
              </div>

              <div className="mt-2">
                <div className="text-[13.5px] font-medium leading-tight text-[var(--ink)] line-clamp-2">
                  {h.name}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--mute)]">
                  <span>
                    {h.kind === 'count'
                      ? `${prog}/${h.target} ${h.unit}`
                      : done
                      ? 'Completed'
                      : areaMap[h.areaId]?.name ?? 'Ritual'}
                  </span>
                  <span style={{ color: done ? areaColor : undefined }}>
                    +{h.xp || 15}
                  </span>
                </div>
              </div>

              {/* Bottom subtle fill bar */}
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: areaColor }}
                />
              </div>
            </button>
          );
        })}

        {showAddButton && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex min-h-[116px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[var(--glass-b)] bg-transparent p-3 text-[13px] text-[var(--mute)] transition-all hover:border-[var(--gold)]/60 hover:bg-[var(--card2)] hover:text-[var(--ink)]"
          >
            <Sprout className="h-5 w-5 text-[var(--gold)]" />
            <span>Plant another</span>
          </button>
        )}
      </div>

      {/* Add Habit Modal */}
      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setAdding(false)}
          />
          <form
            onSubmit={handleAdd}
            className="anim-fade-in relative z-10 w-full max-w-md rounded-[26px] border border-[var(--glass-b)] p-6 shadow-2xl space-y-4"
            style={{ background: 'var(--card-solid)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl text-[var(--ink)]">
                Plant a habit
              </h3>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-[12.5px] text-[var(--mute)]">Name</span>
              <input
                className="input-field w-full"
                placeholder="e.g. Evening walk"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoFocus
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="block text-[12.5px] text-[var(--mute)]">Life area</span>
                <ThemedSelect
                  value={newArea}
                  onChange={setNewArea}
                  ariaLabel="Habit life area"
                  className="w-full"
                  options={state.lifeAreas.map((a) => ({
                    value: a.id,
                    label: a.name,
                    dotColor: a.color,
                  }))}
                />
              </div>
              <div className="space-y-1">
                <span className="block text-[12.5px] text-[var(--mute)]">Type</span>
                <ThemedSelect
                  value={newKind}
                  onChange={(v) => setNewKind(v as 'binary' | 'count')}
                  ariaLabel="Habit type"
                  className="w-full"
                  options={[
                    { value: 'binary', label: 'Done / Not done' },
                    { value: 'count', label: 'Numeric target' },
                  ]}
                />
              </div>
            </div>
            {newKind === 'count' && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[12.5px] text-[var(--mute)]">Target</span>
                  <input
                    type="number"
                    min={1}
                    className="input-field w-full"
                    value={newTarget}
                    onChange={(e) => setNewTarget(Number(e.target.value) || 1)}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12.5px] text-[var(--mute)]">Unit</span>
                  <input
                    className="input-field w-full"
                    placeholder="pages, min, glasses"
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                  />
                </label>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="glass-btn rounded-full px-5 py-2 text-[13.5px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="pg-btn rounded-full px-6 py-2 text-[13.5px] font-medium"
              >
                Plant habit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
