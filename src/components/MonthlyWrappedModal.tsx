'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Sparkles, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { CHECKIN_MOODS } from '@/lib/defaults';
import { MONTH_SHORT, computeTotalXp, getForestLevelInfo, isHabitDone } from '@/lib/dates';
import { ThemedSelect } from './ThemedSelect';

export function MonthlyWrappedModal() {
  const {
    state,
    updateState,
    wrappedOpen,
    setWrappedOpen,
    uploadVisionPhoto,
    resolveVisionPhoto,
    toast,
  } = usePlanner();

  const now = new Date();
  const [selectedKey, setSelectedKey] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const options = useMemo(() => {
    const months = MONTH_SHORT.map((label, idx) => ({
      key: `2027-${String(idx + 1).padStart(2, '0')}`,
      label: `${label} 2027`,
    }));
    const curYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const hasCurrent = months.some((m) => m.key === curYm);
    return [
      ...(hasCurrent ? [] : [{ key: curYm, label: now.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) }]),
      ...months,
      { key: '2027', label: 'Full 2027' },
    ];
  }, []);

  useEffect(() => {
    if (!wrappedOpen) return;
    let mounted = true;
    const ref = state.wrappedPhotos?.[selectedKey] ?? null;
    resolveVisionPhoto(ref).then((u) => {
      if (mounted) setPhotoUrl(u);
    });
    return () => {
      mounted = false;
    };
  }, [wrappedOpen, selectedKey, state.wrappedPhotos, resolveVisionPhoto]);

  if (!wrappedOpen) return null;

  const matchDate = (dk: string) =>
    selectedKey === '2027' ? dk.startsWith('2027-') : dk.startsWith(selectedKey);

  // Compute monthly stats
  let habitBlooms = 0;
  for (const h of state.habits) {
    const prefix = `${h.id}|`;
    for (const k of Object.keys(state.habitLog)) {
      if (k.startsWith(prefix)) {
        const dk = k.slice(prefix.length);
        if (matchDate(dk) && isHabitDone(state, h, dk)) habitBlooms++;
      }
    }
  }

  const focusMins = Object.entries(state.focus)
    .filter(([dk]) => matchDate(dk))
    .reduce((sum, [, m]) => sum + (m || 0), 0);

  const checkins = Object.entries(state.checkins).filter(([dk]) => matchDate(dk));
  const avgEnergy = checkins.length
    ? (checkins.reduce((s, [, c]) => s + c.energy, 0) / checkins.length).toFixed(1)
    : '—';
  const moodCounts = [0, 0, 0, 0, 0];
  for (const [, c] of checkins) moodCounts[c.mood] = (moodCounts[c.mood] || 0) + 1;
  const topMoodIdx = checkins.length
    ? moodCounts.indexOf(Math.max(...moodCounts))
    : -1;
  const topMoodLabel = topMoodIdx >= 0 ? CHECKIN_MOODS[topMoodIdx].label : 'Calm';

  const booksDone = state.books.filter(
    (b) => b.status === 'done' && b.finishedAt && matchDate(b.finishedAt)
  ).length;

  const prayersCount = Object.entries(state.spiritual?.prayers ?? {})
    .filter(([dk]) => matchDate(dk))
    .reduce(
      (sum, [, p]) =>
        sum + [p.fajr, p.dhuhr, p.asr, p.maghrib, p.isha].filter(Boolean).length,
      0
    );
  const answeredDuas = (state.spiritual?.duas ?? []).filter(
    (d) => d.answered && (!d.answeredAt || matchDate(d.answeredAt.slice(0, 10)))
  ).length;

  const journalHighlight = state.journal.find((j) => matchDate(j.date));
  const totalXp = computeTotalXp(state);
  const { current: forest } = getForestLevelInfo(totalXp);

  const onPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const ref = await uploadVisionPhoto(file);
      updateState((prev) => ({
        ...prev,
        wrappedPhotos: { ...prev.wrappedPhotos, [selectedKey]: ref },
      }));
      toast('Saved favorite photo for this Wrapped card.');
    } catch {
      toast('Could not open that photo.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-md"
        onClick={() => setWrappedOpen(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Monthly Life Wrapped"
        className="anim-fade-in relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-[var(--gold)]/35 shadow-2xl"
        style={{ background: 'var(--card-solid)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--gold)]" />
            <h2 className="font-serif-display text-2xl text-[var(--ink)]">
              Life Wrapped
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <ThemedSelect
              className="w-auto min-w-[140px] py-1.5 text-[13px]"
              value={selectedKey}
              onChange={setSelectedKey}
              ariaLabel="Select month"
              options={options.map((o) => ({
                value: o.key,
                label: o.label,
              }))}
            />
            <button
              type="button"
              onClick={() => setWrappedOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Keepsake Card */}
        <div className="flex-1 overflow-y-auto p-6">
          <div
            className="rounded-[26px] border border-white/15 p-6 sm:p-8 text-[#f6f1eb] space-y-6 shadow-xl"
            style={{
              background:
                'radial-gradient(65% 60% at 88% 8%, rgba(217,189,143,0.28), transparent 65%), linear-gradient(155deg, var(--p1), var(--deep))',
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-[11px] uppercase tracking-[0.26em] text-[#f3dfb0]">
                  {state.name ? `${state.name}’s` : 'My'} Keepsake ·{' '}
                  {options.find((o) => o.key === selectedKey)?.label}
                </div>
                <h3 className="font-serif-display mt-1 text-3xl sm:text-4xl">
                  {state.word || '2027, lived softly'}
                </h3>
                <p className="mt-1 text-[13.5px] text-white/75">
                  Forest Level {forest.level} · {forest.name} ({totalXp} total XP)
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[12px] hover:bg-white/20"
              >
                <Camera className="h-3.5 w-3.5" />
                {photoUrl ? 'Change photo' : 'Favorite photo'}
              </button>
            </div>

            {photoUrl && (
              <div className="overflow-hidden rounded-2xl border border-white/15 max-h-52">
                <img src={photoUrl} alt="" className="h-full w-full object-cover" />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                [habitBlooms, 'habits bloomed'],
                [`${focusMins}m`, 'deep focus'],
                [topMoodLabel, 'top mood'],
                [avgEnergy, 'avg energy'],
                [booksDone, 'books finished'],
                [`${prayersCount} · ${answeredDuas}`, 'salah · duas'],
              ].map(([val, label]) => (
                <div
                  key={String(label)}
                  className="rounded-2xl border border-white/15 bg-black/20 p-3.5"
                >
                  <div className="font-serif-display text-2xl sm:text-3xl text-[#f7e3b8]">
                    {val}
                  </div>
                  <div className="text-[11.5px] uppercase tracking-[0.12em] text-white/70">
                    {label}
                  </div>
                </div>
              ))}
            </div>

            {journalHighlight && (
              <div className="rounded-2xl border border-white/15 bg-black/15 p-4 space-y-1">
                <div className="text-[10.5px] uppercase tracking-[0.2em] text-[#f3dfb0]">
                  A reflection to keep
                </div>
                <p className="font-serif-display text-lg text-white/95 line-clamp-3">
                  “{journalHighlight.text}”
                </p>
              </div>
            )}
          </div>
          <p className="mt-3 text-center text-[12px] text-[var(--mute)]">
            Take a screenshot to save this monthly keepsake card.
          </p>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onPhotoChange}
        />
      </div>
    </div>
  );
}
