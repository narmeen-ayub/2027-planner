'use client';

import React, { useState } from 'react';
import { ArrowRight, Check, Plus, Sparkles } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import {
  AREA_COLOR_SWATCHES,
  MOODS,
  STARTER_HABITS,
  createId,
} from '@/lib/defaults';
import { dateKey, todayDate } from '@/lib/dates';
import { applyThemeFavicon } from '@/lib/favicon';
import type { Habit, LifeArea } from '@/types/planner';

const CURRENCIES = ['$', '€', '£', 'PKR', 'AED', 'CHF'];

export function OnboardingModal() {
  const { state, updateState, toast } = usePlanner();
  const [step, setStep] = useState(0);

  const [name, setName] = useState(state.name || '');
  const [word, setWord] = useState(state.word || '');
  const [intention, setIntention] = useState(state.intention || '');
  const [currency, setCurrency] = useState(state.currency || '$');
  const [mood, setMood] = useState(state.mood || 'midnight');
  const [areas, setAreas] = useState<LifeArea[]>(state.lifeAreas);
  const [selectedHabits, setSelectedHabits] = useState<Set<string>>(
    () => new Set(['Drink water', 'Move / workout', 'Read', 'Journal 5 minutes'])
  );
  const [customHabit, setCustomHabit] = useState('');
  const [customHabits, setCustomHabits] = useState<string[]>([]);

  const toggleHabit = (hName: string) => {
    setSelectedHabits((prev) => {
      const next = new Set(prev);
      if (next.has(hName)) next.delete(hName);
      else next.add(hName);
      return next;
    });
  };

  const addCustom = () => {
    const trimmed = customHabit.trim();
    if (!trimmed) return;
    if (!customHabits.includes(trimmed)) {
      setCustomHabits((prev) => [...prev, trimmed]);
    }
    setCustomHabit('');
  };

  const updateAreaName = (id: string, val: string) => {
    setAreas((prev) => prev.map((a) => (a.id === id ? { ...a, name: val } : a)));
  };

  const cycleAreaColor = (id: string) => {
    setAreas((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const idx = AREA_COLOR_SWATCHES.indexOf(a.color);
        return {
          ...a,
          color: AREA_COLOR_SWATCHES[(idx + 1) % AREA_COLOR_SWATCHES.length],
        };
      })
    );
  };

  const finish = () => {
    const tk = dateKey(todayDate());
    const cleanedAreas = areas.map((a) => ({
      ...a,
      name: a.name.trim() || a.id,
    }));
    const validAreaIds = new Set(cleanedAreas.map((a) => a.id));
    const fallbackArea = cleanedAreas[0]?.id ?? 'body';

    const habits: Habit[] = [];
    for (const s of STARTER_HABITS) {
      if (selectedHabits.has(s.name)) {
        habits.push({
          id: createId(),
          name: s.name,
          areaId: validAreaIds.has(s.areaId) ? s.areaId : fallbackArea,
          kind: s.kind,
          target: s.target,
          unit: s.unit,
          xp: s.xp,
          createdAt: tk,
        });
      }
    }
    for (const cn of customHabits) {
      habits.push({
        id: createId(),
        name: cn,
        areaId: fallbackArea,
        kind: 'binary',
        target: 1,
        unit: 'done',
        xp: 15,
        createdAt: tk,
      });
    }

    const rates: Record<string, number> = {};
    const boards = { ...state.vision.boards };
    for (const a of cleanedAreas) {
      rates[a.id] = 6;
      if (!boards[a.id]) {
        boards[a.id] = { affirmation: '', images: [null, null, null, null, null, null] };
      }
    }

    updateState((prev) => ({
      ...prev,
      onboardingComplete: true,
      name: name.trim(),
      word: word.trim() || 'Clarity',
      intention: intention.trim(),
      currency,
      mood,
      lifeAreas: cleanedAreas,
      rates,
      habits,
      vision: { activeArea: 'all', boards },
    }));
    toast(`Welcome to 2027${name.trim() ? `, ${name.trim()}` : ''}.`);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        className="fixed inset-0"
        style={{
          background:
            'radial-gradient(60% 50% at 50% 20%, rgba(75,97,166,0.38), rgba(8,12,25,0.92))',
          backdropFilter: 'blur(18px)',
        }}
      />
      <div
        className="anim-fade-in relative z-10 w-full max-w-2xl overflow-hidden rounded-[28px] border border-[var(--glass-b)] p-6 sm:p-9 shadow-2xl"
        style={{ background: 'var(--card-solid)' }}
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11.5px] uppercase tracking-[0.2em] text-[var(--gold)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>2027 Planner · Setup {step + 1} of 3</span>
          </div>
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === step
                    ? 'w-7 bg-[var(--gold)]'
                    : i < step
                    ? 'w-3 bg-[var(--accent)]'
                    : 'w-3 bg-[var(--line)]'
                }`}
              />
            ))}
          </div>
        </div>

        {step === 0 && (
          <div className="space-y-5">
            <div>
              <h1 className="font-serif-display text-3xl sm:text-4xl text-[var(--ink)]">
                Let 2026 go. Plan 2027 softly.
              </h1>
              <p className="mt-2 text-[15px] text-[var(--mute)]">
                Your planner begins completely blank — shaped only around your own life.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-[13px] text-[var(--mute)]">Your first name</span>
                <input
                  className="input-field w-full"
                  placeholder="e.g. Narmeen"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-[13px] text-[var(--mute)]">Your word for 2027</span>
                <input
                  className="input-field w-full"
                  placeholder="e.g. Clarity, Bloom, Legacy"
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-[13px] text-[var(--mute)]">
                One sentence intention (optional)
              </span>
              <textarea
                className="input-field min-h-[76px] w-full resize-none"
                placeholder="I move calmly, protect my focus, and enjoy the process."
                value={intention}
                onChange={(e) => setIntention(e.target.value)}
              />
            </label>
            <div className="space-y-1.5">
              <span className="text-[13px] text-[var(--mute)]">Preferred currency</span>
              <div className="flex flex-wrap gap-2">
                {CURRENCIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCurrency(c)}
                    className={`rounded-full px-4 py-1.5 text-[14px] transition-all ${
                      currency === c
                        ? 'pg-btn font-medium'
                        : 'glass-btn text-[var(--mute)]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif-display text-3xl text-[var(--ink)]">
                Choose your atmosphere
              </h2>
              <p className="mt-1.5 text-[14.5px] text-[var(--mute)]">
                Pick a twilight mood and rename your 5 life areas — editable anytime in Settings.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMood(m.id);
                    document.documentElement.dataset.mood = m.id;
                    applyThemeFavicon(m.id, state.theme || 'dark');
                  }}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition-all ${
                    mood === m.id
                      ? 'border-[var(--gold)] bg-[var(--card2)]'
                      : 'border-[var(--line)] hover:border-[var(--glass-b)]'
                  }`}
                >
                  <span
                    className="h-9 w-9 rounded-full shadow-inner"
                    style={{ background: m.swatch }}
                  />
                  <span className="text-[13px] font-medium text-[var(--ink)]">
                    {m.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="bento-label">Your 5 life areas (tap dot to recolor)</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {areas.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--card2)] px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => cycleAreaColor(a.id)}
                      className="h-5 w-5 shrink-0 rounded-full ring-2 ring-white/20 transition-transform hover:scale-110"
                      style={{ backgroundColor: a.color }}
                      title="Change color"
                    />
                    <input
                      value={a.name}
                      onChange={(e) => updateAreaName(a.id, e.target.value)}
                      className="w-full bg-transparent text-[14.5px] text-[var(--ink)] outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-serif-display text-3xl text-[var(--ink)]">
                Plant your first habits
              </h2>
              <p className="mt-1.5 text-[14.5px] text-[var(--mute)]">
                Each habit becomes a flower in your sky-garden and feeds your living blossom tree.
              </p>
            </div>

            <div className="flex max-h-[240px] flex-wrap gap-2 overflow-y-auto pr-1">
              {STARTER_HABITS.map((h) => {
                const active = selectedHabits.has(h.name);
                return (
                  <button
                    key={h.name}
                    type="button"
                    onClick={() => toggleHabit(h.name)}
                    className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] transition-all ${
                      active
                        ? 'pg-btn text-[var(--on-p)]'
                        : 'glass-btn text-[var(--mute)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {active ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    <span>{h.name}</span>
                    {h.kind === 'count' && (
                      <span className="text-[11.5px] opacity-70">
                        · {h.target} {h.unit}
                      </span>
                    )}
                  </button>
                );
              })}
              {customHabits.map((cn) => (
                <span
                  key={cn}
                  className="pg-btn flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px]"
                >
                  <Check className="h-3.5 w-3.5" />
                  {cn}
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                className="input-field flex-1"
                placeholder="Or add a habit of your own…"
                value={customHabit}
                onChange={(e) => setCustomHabit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustom();
                  }
                }}
              />
              <button
                type="button"
                onClick={addCustom}
                className="glass-btn rounded-xl px-4 text-[14px]"
              >
                Add
              </button>
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="glass-btn rounded-full px-5 py-2.5 text-[14px]"
            >
              Back
            </button>
          ) : (
            <span className="text-[12.5px] text-[var(--mute)]">
              Private · Syncs when you sign in
            </span>
          )}

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="gold-btn flex items-center gap-2 rounded-full px-6 py-2.5 text-[14.5px] font-medium"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              className="gold-btn flex items-center gap-2 rounded-full px-7 py-2.5 text-[14.5px] font-medium"
            >
              Enter my 2027
              <Sparkles className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
