'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Coffee, ShieldCheck, Sparkles, SunMedium, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { CHECKIN_MOODS } from '@/lib/defaults';
import {
  computeTotalXp,
  dateKey,
  getForestLevelInfo,
  mondayOf,
  todayDate,
} from '@/lib/dates';

export function GuidedResetModal() {
  const {
    state,
    updateState,
    resetModalMode,
    setResetModalMode,
    toast,
  } = usePlanner();
  const [step, setStep] = useState(0);

  const today = todayDate();
  const tk = dateKey(today);
  const weekKey = dateKey(mondayOf(today));
  const ci = state.checkins[tk] ?? { mood: 3, energy: 7 };
  const dayMeta = state.days[tk] ?? {
    oneThing: '',
    threeGood: ['', '', ''] as [string, string, string],
  };
  const weekMeta = state.weeks[weekKey] ?? {
    big3: ['', '', ''] as [string, string, string],
    wins: '',
    lesson: '',
    handoff: '',
    score: 7,
  };

  // Count overdue incomplete tasks strictly before today
  const overdueTasks = useMemo(() => {
    const out: { dk: string; id: string; title: string }[] = [];
    for (const [dk, list] of Object.entries(state.items)) {
      if (dk < tk) {
        for (const item of list) {
          if (!item.done) out.push({ dk, id: item.id, title: item.title });
        }
      }
    }
    return out;
  }, [state.items, tk]);

  if (!resetModalMode) return null;

  const isMorning = resetModalMode === 'morning';
  const totalXp = computeTotalXp(state);
  const { current: forest } = getForestLevelInfo(totalXp);

  const close = () => {
    setStep(0);
    setResetModalMode(null);
  };

  const sweepToToday = () => {
    if (overdueTasks.length === 0) return;
    updateState((prev) => {
      const nextItems = { ...prev.items };
      const swept = [];
      for (const [dk, list] of Object.entries(nextItems)) {
        if (dk < tk) {
          const undone = list.filter((i) => !i.done);
          if (undone.length > 0) {
            nextItems[dk] = list.filter((i) => i.done);
            swept.push(...undone);
          }
        }
      }
      nextItems[tk] = [...(nextItems[tk] ?? []), ...swept];
      return { ...prev, items: nextItems };
    });
    toast(`Moved ${overdueTasks.length} overdue task${overdueTasks.length === 1 ? '' : 's'} to today.`);
  };

  const dropOverdue = () => {
    if (overdueTasks.length === 0) return;
    updateState((prev) => {
      const nextItems = { ...prev.items };
      for (const [dk, list] of Object.entries(nextItems)) {
        if (dk < tk) {
          nextItems[dk] = list.filter((i) => i.done);
        }
      }
      return { ...prev, items: nextItems };
    });
    toast('Overdue clutter cleared softly.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={close}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isMorning ? 'Morning Coffee Reset' : 'Sunday Reset'}
        className="anim-fade-in relative z-10 w-full max-w-lg rounded-[28px] border border-[var(--glass-b)] p-6 sm:p-7 shadow-2xl space-y-5"
        style={{ background: 'var(--card-solid)' }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.18em] text-[var(--gold)]">
            {isMorning ? <Coffee className="h-4 w-4" /> : <SunMedium className="h-4 w-4" />}
            <span>
              {isMorning ? 'Morning Coffee' : 'Sunday Reset'} · {step + 1} of 3
            </span>
          </div>
          <button
            type="button"
            onClick={close}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* MORNING COFFEE FLOW */}
        {isMorning && step === 0 && (
          <div className="space-y-4">
            <h2 className="font-serif-display text-3xl text-[var(--ink)]">
              How are you arriving today?
            </h2>
            <div className="grid grid-cols-5 gap-2">
              {CHECKIN_MOODS.map((m, idx) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      checkins: { ...prev.checkins, [tk]: { ...ci, mood: idx } },
                    }))
                  }
                  className={`rounded-2xl border py-3 text-center text-[12.5px] transition-all ${
                    ci.mood === idx
                      ? 'border-[var(--gold)] bg-[var(--card2)] text-[var(--ink)]'
                      : 'border-[var(--line)] text-[var(--mute)]'
                  }`}
                >
                  <span
                    className="mx-auto mb-1.5 block h-4 w-4 rounded-full"
                    style={{ backgroundColor: m.color }}
                  />
                  {m.label}
                </button>
              ))}
            </div>
            <label className="block space-y-1.5 pt-1 text-[13.5px] text-[var(--mute)]">
              Energy today: <strong className="text-[var(--ink)]">{ci.energy}/10</strong>
              <input
                type="range"
                min={1}
                max={10}
                value={ci.energy}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    checkins: {
                      ...prev.checkins,
                      [tk]: { ...ci, energy: Number(e.target.value) },
                    },
                  }))
                }
                className="w-full accent-[var(--gold)]"
              />
            </label>
          </div>
        )}

        {isMorning && step === 1 && (
          <div className="space-y-4">
            <h2 className="font-serif-display text-3xl text-[var(--ink)]">
              Clear yesterday gently
            </h2>
            {overdueTasks.length === 0 ? (
              <p className="rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-4 text-[14px] text-[var(--mute)]">
                No overdue tasks lingering from earlier days. Fresh slate!
              </p>
            ) : (
              <div className="space-y-3">
                <p className="text-[14px] text-[var(--mute)]">
                  You have {overdueTasks.length} unfinished task{overdueTasks.length === 1 ? '' : 's'} from earlier days.
                </p>
                <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                  {overdueTasks.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-[var(--line)] bg-[var(--card2)] px-3 py-2 text-[13.5px] text-[var(--ink)]"
                    >
                      {t.title}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={sweepToToday}
                    className="pg-btn rounded-full px-4 py-2 text-[13px]"
                  >
                    Bring to today
                  </button>
                  <button
                    type="button"
                    onClick={dropOverdue}
                    className="glass-btn rounded-full px-4 py-2 text-[13px]"
                  >
                    Let them go
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {isMorning && step === 2 && (
          <div className="space-y-4">
            <h2 className="font-serif-display text-3xl text-[var(--ink)]">
              Your One Thing today
            </h2>
            <input
              className="font-serif-display w-full border-b border-[var(--line)] bg-transparent pb-2 text-2xl text-[var(--ink)] placeholder:text-[var(--mute)]/55 outline-none focus:border-[var(--gold)]"
              placeholder="What would make today feel peaceful and complete?"
              value={dayMeta.oneThing}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  days: { ...prev.days, [tk]: { ...dayMeta, oneThing: e.target.value } },
                }))
              }
            />
            {ci.energy <= 4 && (
              <button
                type="button"
                onClick={() => {
                  updateState((prev) => ({ ...prev, lowEnergyMode: true }));
                  close();
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-[var(--gold)]/40 bg-[var(--card2)] px-4 py-3 text-left text-[13.5px] text-[var(--ink)]"
              >
                <span>Energy is low today — switch to gentle Low-Energy Mode?</span>
                <Sparkles className="h-4 w-4 text-[var(--gold)]" />
              </button>
            )}
          </div>
        )}

        {/* SUNDAY RESET FLOW */}
        {!isMorning && step === 0 && (
          <div className="space-y-4">
            <h2 className="font-serif-display text-3xl text-[var(--ink)]">
              Celebrate what held steady
            </h2>
            <p className="text-[14px] text-[var(--mute)]">
              Your Forest is at <strong>Level {forest.level} · {forest.name}</strong> ({totalXp} XP). Write down anything you’re proud of this week.
            </p>
            <textarea
              className="input-field min-h-[100px] w-full resize-none"
              placeholder="Wins, small mercies, moments you showed up…"
              value={weekMeta.wins}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  weeks: { ...prev.weeks, [weekKey]: { ...weekMeta, wins: e.target.value } },
                }))
              }
            />
          </div>
        )}

        {!isMorning && step === 1 && (
          <div className="space-y-3">
            <h2 className="font-serif-display text-3xl text-[var(--ink)]">
              Choose the week’s Big Three
            </h2>
            {[0, 1, 2].map((i) => (
              <input
                key={i}
                className="font-serif-display w-full border-b border-[var(--line)] bg-transparent pb-2 text-xl text-[var(--ink)] placeholder:text-[var(--mute)]/55 outline-none focus:border-[var(--gold)]"
                placeholder={`Priority ${i + 1}`}
                value={weekMeta.big3[i] ?? ''}
                onChange={(e) => {
                  const next = [...weekMeta.big3] as [string, string, string];
                  next[i] = e.target.value;
                  updateState((prev) => ({
                    ...prev,
                    weeks: { ...prev.weeks, [weekKey]: { ...weekMeta, big3: next } },
                  }))
                }}
              />
            ))}
          </div>
        )}

        {!isMorning && step === 2 && (
          <div className="space-y-4">
            <h2 className="font-serif-display text-3xl text-[var(--ink)]">
              How did the week feel?
            </h2>
            <label className="block space-y-2 text-[14px] text-[var(--mute)]">
              Score: <strong className="text-[var(--ink)]">{weekMeta.score}/10</strong>
              <input
                type="range"
                min={1}
                max={10}
                value={weekMeta.score}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    weeks: {
                      ...prev.weeks,
                      [weekKey]: { ...weekMeta, score: Number(e.target.value) },
                    },
                  }))
                }
                className="w-full accent-[var(--gold)]"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  graceDays: {
                    ...prev.graceDays,
                    [tk]: !prev.graceDays[tk],
                  },
                }))
              }
              className={`flex w-full items-center gap-2.5 rounded-2xl border px-4 py-3 text-[13.5px] transition-colors ${
                state.graceDays[tk]
                  ? 'border-[var(--gold)] bg-[var(--card2)] text-[var(--ink)]'
                  : 'border-[var(--line)] text-[var(--mute)]'
              }`}
            >
              <ShieldCheck className="h-4 w-4 text-[var(--gold)]" />
              <span>
                {state.graceDays[tk]
                  ? 'Grace day active today (streaks protected)'
                  : 'Mark today as a Zero-Guilt Grace Day'}
              </span>
            </button>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[var(--line)] pt-4">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="glass-btn rounded-full px-5 py-2 text-[13.5px]"
            >
              Back
            </button>
          ) : (
            <span />
          )}

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="gold-btn flex items-center gap-1.5 rounded-full px-6 py-2 text-[13.5px] font-medium"
            >
              Next <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                toast(isMorning ? 'Good morning — you’re all set.' : 'Week reset softly.');
                close();
              }}
              className="gold-btn rounded-full px-6 py-2 text-[13.5px] font-medium"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
