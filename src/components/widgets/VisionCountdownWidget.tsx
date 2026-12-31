'use client';

import React, { useEffect, useState } from 'react';
import { CalendarHeart, Plus, Trash2, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { createId } from '@/lib/defaults';
import { daysDiff, parseDateKey, todayDate } from '@/lib/dates';

const CARD_GRADIENTS = [
  'linear-gradient(145deg, #c9835a, #7d4240)',
  'linear-gradient(145deg, #567d8e, #244052)',
  'linear-gradient(145deg, #b89152, #614328)',
  'linear-gradient(145deg, #8b68ab, #3c265e)',
];

export function VisionCountdownWidget() {
  const { state, updateState, setActiveView, resolveVisionPhoto } = usePlanner();
  const [previews, setPreviews] = useState<(string | null)[]>([null, null, null]);
  const [addingCd, setAddingCd] = useState(false);
  const [cdName, setCdName] = useState('');
  const [cdDate, setCdDate] = useState('');

  useEffect(() => {
    const refs: string[] = [];
    for (const board of Object.values(state.vision.boards)) {
      for (const r of board.images) {
        if (r && !refs.includes(r)) refs.push(r);
        if (refs.length >= 3) break;
      }
      if (refs.length >= 3) break;
    }
    let mounted = true;
    Promise.all([0, 1, 2].map((i) => resolveVisionPhoto(refs[i] ?? null))).then(
      (urls) => {
        if (mounted) setPreviews(urls);
      }
    );
    return () => {
      mounted = false;
    };
  }, [state.vision.boards, resolveVisionPhoto]);

  const upcoming = [...state.countdowns].sort((a, b) => a.date.localeCompare(b.date));
  const nextCd = upcoming[0];
  const daysLeft = nextCd ? daysDiff(todayDate(), parseDateKey(nextCd.date)) : null;

  const addCountdown = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cdName.trim() || !cdDate) return;
    updateState((prev) => ({
      ...prev,
      countdowns: [
        ...prev.countdowns,
        {
          id: createId(),
          name: cdName.trim(),
          date: cdDate,
          gradientIdx: prev.countdowns.length % CARD_GRADIENTS.length,
        },
      ],
    }));
    setCdName('');
    setCdDate('');
    setAddingCd(false);
  };

  return (
    <div className="grid gap-4 md:grid-cols-12">
      {/* Vision board mini-preview */}
      <button
        type="button"
        onClick={() => setActiveView('vision')}
        className="bento-card md:col-span-7 flex flex-col justify-between p-5 text-left hover:-translate-y-0.5"
      >
        <div className="mb-3 flex items-center justify-between w-full">
          <div>
            <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
              Vision board
            </h3>
            <p className="mt-1 text-[12.5px] text-[var(--mute)]">
              {state.vision.boards.all?.affirmation || 'Open your boards & wallpaper studio'}
            </p>
          </div>
          <span className="text-[12.5px] text-[var(--mute)]">Open →</span>
        </div>

        <div className="grid w-full grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="aspect-[4/3] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--card2)] flex items-center justify-center"
              style={{
                transform: i === 0 ? 'rotate(-1.5deg)' : i === 2 ? 'rotate(1.5deg)' : undefined,
              }}
            >
              {previews[i] ? (
                <img
                  src={previews[i]!}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-[11.5px] text-[var(--mute)]">
                  + Add image
                </span>
              )}
            </div>
          ))}
        </div>
      </button>

      {/* Warm amber countdown card */}
      <div
        className="relative md:col-span-5 flex flex-col justify-between rounded-[24px] border border-white/15 p-5 text-[#fff6ea] shadow-xl overflow-hidden"
        style={{
          background:
            CARD_GRADIENTS[(nextCd?.gradientIdx ?? 0) % CARD_GRADIENTS.length],
        }}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-white/75">
              Counting down
            </div>
            <h3 className="font-serif-display mt-1 text-2xl leading-tight">
              {nextCd ? nextCd.name : 'Add a milestone'}
            </h3>
            {nextCd && (
              <p className="text-[12.5px] text-white/80">
                {parseDateKey(nextCd.date).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            )}
          </div>
          <div className="flex gap-1.5">
            {nextCd && (
              <button
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    countdowns: prev.countdowns.filter((c) => c.id !== nextCd.id),
                  }))
                }
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/20 hover:bg-black/35"
                title="Remove countdown"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setAddingCd(true)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
              title="Add countdown"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between">
          {nextCd && daysLeft !== null ? (
            <div className="flex items-baseline gap-2">
              <span className="font-serif-display text-5xl leading-none">
                {daysLeft <= 0 ? '✦' : daysLeft}
              </span>
              <span className="text-[14px] text-white/80">
                {daysLeft === 0
                  ? 'today!'
                  : daysLeft === 1
                  ? 'day to go'
                  : daysLeft < 0
                  ? 'passed'
                  : 'days to go'}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddingCd(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-4 py-2 text-[13px] hover:bg-white/30"
            >
              <CalendarHeart className="h-4 w-4" />
              Add a trip or launch date
            </button>
          )}
          {upcoming.length > 1 && (
            <span className="text-[12px] text-white/75">
              +{upcoming.length - 1} more
            </span>
          )}
        </div>
      </div>

      {addingCd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setAddingCd(false)}
          />
          <form
            onSubmit={addCountdown}
            className="anim-fade-in relative z-10 w-full max-w-sm rounded-[26px] border border-[var(--glass-b)] p-6 shadow-2xl space-y-4"
            style={{ background: 'var(--card-solid)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl text-[var(--ink)]">
                New countdown
              </h3>
              <button
                type="button"
                onClick={() => setAddingCd(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-[12.5px] text-[var(--mute)]">Event or trip</span>
              <input
                className="input-field w-full"
                placeholder="e.g. Lisbon trip"
                value={cdName}
                onChange={(e) => setCdName(e.target.value)}
                autoFocus
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12.5px] text-[var(--mute)]">Date</span>
              <input
                type="date"
                className="input-field w-full"
                value={cdDate}
                onChange={(e) => setCdDate(e.target.value)}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddingCd(false)}
                className="glass-btn rounded-full px-4 py-2 text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="pg-btn rounded-full px-5 py-2 text-[13px] font-medium"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
