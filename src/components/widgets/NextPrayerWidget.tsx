'use client';

import React from 'react';
import { Heart, MoonStar } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { dateKey, isSpiritualGraceDay, todayDate } from '@/lib/dates';

const PRAYER_LIST = [
  { key: 'fajr', label: 'Fajr', timeKey: 'Fajr' },
  { key: 'dhuhr', label: 'Dhuhr', timeKey: 'Dhuhr' },
  { key: 'asr', label: 'Asr', timeKey: 'Asr' },
  { key: 'maghrib', label: 'Maghrib', timeKey: 'Maghrib' },
  { key: 'isha', label: 'Isha', timeKey: 'Isha' },
] as const;

export function NextPrayerWidget() {
  const { state, setActiveView } = usePlanner();
  const sp = state.spiritual;
  const tk = dateKey(todayDate());
  const log = sp.prayers[tk] ?? {};
  const grace = isSpiritualGraceDay(state, tk);

  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const toMin = (t?: string) => {
    if (!t || !t.includes(':')) return 9999;
    const [h, m] = t.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const next =
    PRAYER_LIST.find((p) => toMin(sp.cachedTimings?.[p.timeKey]) > nowMin) ??
    PRAYER_LIST[0];

  return (
    <button
      type="button"
      onClick={() => setActiveView('spiritual')}
      className="bento-card flex h-full w-full flex-col justify-between p-5 text-left hover:-translate-y-0.5"
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <div>
          <div className="flex items-center gap-1.5 text-[11.5px] uppercase tracking-[0.15em] text-[var(--gold)]">
            <MoonStar className="h-3.5 w-3.5" />
            <span>Spiritual · {sp.city}</span>
          </div>
          <h3 className="font-serif-display mt-1 text-2xl text-[var(--ink)] leading-none">
            {grace ? 'Grace Day' : next.label}
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            {grace
              ? 'Paused softly — Dhikr & Dua open'
              : sp.cachedTimings?.[next.timeKey]
              ? `Next prayer at ${sp.cachedTimings[next.timeKey]}`
              : 'Open Spiritual sanctuary'}
          </p>
        </div>
        {grace && <Heart className="h-5 w-5 text-[var(--accent)]" />}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 w-full">
        <div className="flex gap-2">
          {PRAYER_LIST.map((p) => {
            const done = Boolean(log[p.key]);
            return (
              <span
                key={p.key}
                title={p.label}
                className="h-3 w-3 rounded-full transition-all"
                style={{
                  backgroundColor: done
                    ? 'var(--gold)'
                    : grace
                    ? 'color-mix(in srgb, var(--accent) 45%, transparent)'
                    : 'var(--line)',
                  boxShadow: done ? '0 0 8px var(--gold)' : undefined,
                }}
              />
            );
          })}
        </div>
        <span className="text-[12px] text-[var(--mute)]">Open →</span>
      </div>
    </button>
  );
}
