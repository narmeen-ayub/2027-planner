'use client';

import React, { useState } from 'react';
import { Check, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { createId } from '@/lib/defaults';
import { dateKey, goalProgress, todayDate } from '@/lib/dates';
import type { Goal, GoalMilestone } from '@/types/planner';
import { LifeBalanceWidget } from '../widgets/LifeBalanceWidget';
import { ThemedSelect } from '../ThemedSelect';

export function GoalsView() {
  const { state, updateState, areaMap, openCoach, emitXp } = usePlanner();
  const [filter, setFilter] = useState<string>('all');
  const [editing, setEditing] = useState<Goal | 'new' | null>(null);

  // Modal form state
  const [fTitle, setFTitle] = useState('');
  const [fArea, setFArea] = useState(state.lifeAreas[0]?.id ?? 'work');
  const [fWhy, setFWhy] = useState('');
  const [fCurrent, setFCurrent] = useState(0);
  const [fTarget, setFTarget] = useState(0);
  const [fUnit, setFUnit] = useState('');
  const [fMs, setFMs] = useState<[string, string, string, string]>(['', '', '', '']);

  const openModal = (g: Goal | 'new') => {
    if (g === 'new') {
      setFTitle('');
      setFArea(filter !== 'all' ? filter : state.lifeAreas[0]?.id ?? 'work');
      setFWhy('');
      setFCurrent(0);
      setFTarget(0);
      setFUnit('');
      setFMs(['', '', '', '']);
    } else {
      setFTitle(g.title);
      setFArea(g.areaId);
      setFWhy(g.why);
      setFCurrent(g.current);
      setFTarget(g.target);
      setFUnit(g.unit);
      setFMs([
        g.milestones[0]?.title ?? '',
        g.milestones[1]?.title ?? '',
        g.milestones[2]?.title ?? '',
        g.milestones[3]?.title ?? '',
      ]);
    }
    setEditing(g);
  };

  const saveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fTitle.trim()) return;
    const ms = [0, 1, 2, 3].map((i) => ({
      title: fMs[i].trim() || `Q${i + 1} milestone`,
      done: editing !== 'new' && editing ? editing.milestones[i]?.done ?? false : false,
    })) as [GoalMilestone, GoalMilestone, GoalMilestone, GoalMilestone];

    if (editing === 'new') {
      updateState((prev) => ({
        ...prev,
        goals: [
          ...prev.goals,
          {
            id: createId(),
            areaId: fArea,
            title: fTitle.trim(),
            why: fWhy.trim(),
            current: Number(fCurrent) || 0,
            target: Number(fTarget) || 0,
            unit: fUnit.trim(),
            milestones: ms,
            createdAt: dateKey(todayDate()),
          },
        ],
      }));
    } else if (editing) {
      updateState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === editing.id
            ? {
                ...g,
                title: fTitle.trim(),
                areaId: fArea,
                why: fWhy.trim(),
                current: Number(fCurrent) || 0,
                target: Number(fTarget) || 0,
                unit: fUnit.trim(),
                milestones: ms,
              }
            : g
        ),
      }));
    }
    setEditing(null);
  };

  const toggleMilestone = (
    goalId: string,
    idx: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const g = state.goals.find((x) => x.id === goalId);
    const wasDone = g?.milestones[idx]?.done;
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) => {
        if (goal.id !== goalId) return goal;
        const nextMs = goal.milestones.map((m, i) =>
          i === idx ? { ...m, done: !m.done } : m
        ) as Goal['milestones'];
        return { ...goal, milestones: nextMs };
      }),
    }));
    if (!wasDone) emitXp(e.currentTarget, '+40 XP · Milestone!');
  };

  const achieved = state.goals.filter((g) => goalProgress(g) >= 1).length;
  const filtered = state.goals.filter((g) => filter === 'all' || g.areaId === filter);
  const groupedAreas = state.lifeAreas.filter(
    (a) => filter === 'all' || a.id === filter
  );

  return (
    <div className="space-y-5 anim-fade-in">
      {/* Dramatic 2027 Header (matching video!) */}
      <div className="bento-card flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8">
        <div>
          <div className="bento-label text-[var(--gold)]">
            {state.goals.length} active · {achieved} achieved
          </div>
          <h1 className="font-serif-display mt-1 text-3xl sm:text-5xl text-[var(--ink)]">
            Where you&apos;re headed
          </h1>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="font-serif-display text-4xl sm:text-6xl text-[var(--gold)] leading-none">
              2027
            </span>
            <span className="text-[14px] text-[var(--mute)]">
              Few goals, deep roots. One quiet step at a time.
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openCoach('Review my 2027 goals and suggest concrete Q1–Q4 milestones.')}
            className="glass-btn flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[13.5px]"
          >
            <Sparkles className="h-4 w-4 text-[var(--gold)]" />
            AI review
          </button>
          <button
            type="button"
            onClick={() => openModal('new')}
            className="gold-btn flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[13.5px] font-medium"
          >
            <Plus className="h-4 w-4" />
            Add a goal
          </button>
        </div>
      </div>

      {/* Balance Rings + Sliders */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <LifeBalanceWidget />
        </div>
        <div className="bento-card lg:col-span-7 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="bento-label">How fulfilled do you feel?</h2>
            <span className="text-[12px] text-[var(--mute)]">1 to 10</span>
          </div>
          <div className="space-y-3">
            {state.lifeAreas.map((a) => {
              const val = state.rates[a.id] ?? 5;
              return (
                <div key={a.id} className="grid grid-cols-[120px_1fr_32px] items-center gap-3 text-[14px]">
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: a.color }}
                    />
                    <span className="truncate text-[var(--ink)]">{a.name}</span>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={val}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        rates: { ...prev.rates, [a.id]: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-[var(--gold)]"
                  />
                  <span className="font-serif-display text-right text-lg text-[var(--ink)]">
                    {val}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`rounded-full px-4 py-1.5 text-[13px] ${
            filter === 'all' ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
          }`}
        >
          All areas
        </button>
        {state.lifeAreas.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setFilter(a.id)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] ${
              filter === a.id ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
            }`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: a.color }}
            />
            {a.name}
          </button>
        ))}
      </div>

      {/* Goals grouped by area */}
      {filtered.length === 0 ? (
        <div className="bento-card p-10 text-center space-y-3">
          <p className="font-serif-display text-2xl text-[var(--ink)]">
            No goals here yet
          </p>
          <p className="text-[14px] text-[var(--mute)]">
            Start with the one goal that would make everything else feel lighter.
          </p>
          <button
            type="button"
            onClick={() => openModal('new')}
            className="pg-btn rounded-full px-5 py-2 text-[13.5px]"
          >
            Create your first 2027 goal
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedAreas.map((area) => {
            const areaGoals = filtered.filter((g) => g.areaId === area.id);
            if (areaGoals.length === 0) return null;
            return (
              <div key={area.id} className="space-y-3">
                <div className="flex items-center gap-2 text-[12.5px] font-medium uppercase tracking-[0.16em] text-[var(--mute)]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: area.color }}
                  />
                  <span>{area.name}</span>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {areaGoals.map((g) => {
                    const pct = Math.round(goalProgress(g) * 100);
                    return (
                      <article key={g.id} className="bento-card p-5 space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-serif-display text-2xl text-[var(--ink)] leading-snug">
                              {g.title}
                            </h3>
                            {g.why && (
                              <p className="mt-1 text-[13px] text-[var(--mute)]">
                                {g.why}
                              </p>
                            )}
                          </div>
                          <span className="font-serif-display text-2xl text-[var(--gold)]">
                            {pct}%
                          </span>
                        </div>

                        {g.target > 0 && (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-[13px]">
                              <input
                                type="number"
                                className="input-field w-24 py-1 text-[14px]"
                                value={g.current}
                                onChange={(e) =>
                                  updateState((prev) => ({
                                    ...prev,
                                    goals: prev.goals.map((x) =>
                                      x.id === g.id
                                        ? { ...x, current: Number(e.target.value) || 0 }
                                        : x
                                    ),
                                  }))
                                }
                              />
                              <span className="text-[var(--mute)]">
                                of {g.target.toLocaleString()} {g.unit}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--card2)]">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${pct}%`, backgroundColor: area.color }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {g.milestones.map((m, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={(e) => toggleMilestone(g.id, idx, e)}
                              className={`rounded-xl border p-2.5 text-left text-[12px] transition-all ${
                                m.done
                                  ? 'border-[var(--gold)]/70 bg-[var(--card2)]'
                                  : 'border-[var(--line)] hover:border-[var(--glass-b)]'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10.5px] font-medium text-[var(--gold)]">
                                <span>Q{idx + 1}</span>
                                {m.done && <Check className="h-3 w-3" />}
                              </div>
                              <div
                                className={`mt-1 leading-snug ${
                                  m.done ? 'line-through text-[var(--mute)]' : 'text-[var(--ink)]'
                                }`}
                              >
                                {m.title}
                              </div>
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => openModal(g)}
                              className="glass-btn rounded-full px-3.5 py-1.5 text-[12.5px]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openCoach(
                                  `Turn my goal "${g.title}" (${areaMap[g.areaId]?.name ?? area.name}) into a realistic 90-day plan with Q1–Q4 milestones and 2 weekly actions I can add to my planner.`
                                )
                              }
                              className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] text-[var(--gold)] hover:bg-[var(--card2)]"
                            >
                              <Sparkles className="h-3 w-3" />
                              90-day plan with AI
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateState((prev) => ({
                                ...prev,
                                goals: prev.goals.filter((x) => x.id !== g.id),
                              }))
                            }
                            className="text-[var(--mute)] hover:text-rose-400"
                            aria-label="Delete goal"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Goal Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setEditing(null)}
          />
          <form
            onSubmit={saveGoal}
            className="anim-fade-in relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[26px] border border-[var(--glass-b)] p-6 shadow-2xl space-y-3.5"
            style={{ background: 'var(--card-solid)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-2xl text-[var(--ink)]">
                {editing === 'new' ? 'New 2027 goal' : 'Edit goal'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
              Goal title
              <input
                className="input-field w-full"
                value={fTitle}
                onChange={(e) => setFTitle(e.target.value)}
                placeholder="e.g. Run a half marathon"
                autoFocus
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1 text-[12.5px] text-[var(--mute)]">
                <span className="block">Life area</span>
                <ThemedSelect
                  value={fArea}
                  onChange={setFArea}
                  ariaLabel="Life area"
                  className="w-full"
                  options={state.lifeAreas.map((a) => ({
                    value: a.id,
                    label: a.name,
                    dotColor: a.color,
                  }))}
                />
              </div>
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Unit (optional)
                <input
                  className="input-field w-full"
                  value={fUnit}
                  onChange={(e) => setFUnit(e.target.value)}
                  placeholder="books, $, workouts"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Current value
                <input
                  type="number"
                  className="input-field w-full"
                  value={fCurrent}
                  onChange={(e) => setFCurrent(Number(e.target.value) || 0)}
                />
              </label>
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Target (0 for milestone-only)
                <input
                  type="number"
                  className="input-field w-full"
                  value={fTarget}
                  onChange={(e) => setFTarget(Number(e.target.value) || 0)}
                />
              </label>
            </div>
            <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
              Why it matters
              <input
                className="input-field w-full"
                value={fWhy}
                onChange={(e) => setFWhy(e.target.value)}
                placeholder="The reason you’ll remember in March"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[0, 1, 2, 3].map((i) => (
                <label key={i} className="block space-y-1 text-[12px] text-[var(--mute)]">
                  Q{i + 1} milestone
                  <input
                    className="input-field w-full py-2 text-[13.5px]"
                    value={fMs[i]}
                    onChange={(e) => {
                      const next = [...fMs] as [string, string, string, string];
                      next[i] = e.target.value;
                      setFMs(next);
                    }}
                  />
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="glass-btn rounded-full px-5 py-2 text-[13.5px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="pg-btn rounded-full px-6 py-2 text-[13.5px] font-medium"
              >
                Save goal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
