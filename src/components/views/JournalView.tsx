'use client';

import React, { useMemo, useState } from 'react';
import { Lock, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { CHECKIN_MOODS, FEEL_WORDS, JOURNAL_PROMPTS, createId } from '@/lib/defaults';
import {
  addDays,
  dateKey,
  formatFullDate,
  mondayOf,
  parseDateKey,
  todayDate,
} from '@/lib/dates';

export function JournalView() {
  const { state, updateState, emitXp, toast } = usePlanner();
  const [promptOffset, setPromptOffset] = useState(0);
  const [journalText, setJournalText] = useState('');
  const [search, setSearch] = useState('');
  const [openEntryId, setOpenEntryId] = useState<string | null>(null);
  const [letterOpen, setLetterOpen] = useState(false);
  const [letterDraft, setLetterDraft] = useState(state.letter.text || '');

  const today = todayDate();
  const tk = dateKey(today);
  const ci = state.checkins[tk] ?? { mood: 3, energy: 7 };
  const dayMeta = state.days[tk] ?? {
    oneThing: '',
    threeGood: ['', '', ''] as [string, string, string],
  };

  const dayIndex = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000
  );
  const currentPrompt =
    JOURNAL_PROMPTS[(dayIndex + promptOffset) % JOURNAL_PROMPTS.length];

  const saveEntry = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!journalText.trim()) {
      toast('Write a few words first.');
      return;
    }
    updateState((prev) => ({
      ...prev,
      journal: [
        {
          id: createId(),
          date: tk,
          prompt: currentPrompt,
          text: journalText.trim(),
          createdAt: new Date().toISOString(),
        },
        ...prev.journal,
      ],
    }));
    emitXp(e.currentTarget, '+20 XP · Saved');
    setJournalText('');
    toast('Saved to your journal.');
  };

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.journal.filter(
      (e) => !q || e.text.toLowerCase().includes(q) || e.prompt.toLowerCase().includes(q)
    );
  }, [state.journal, search]);

  // Year in pixels
  const pixelEnd = addDays(mondayOf(today), 6);
  const pixelStart = addDays(pixelEnd, -7 * 52 + 1);
  const letterLocked = state.letter.sealed && today < new Date(2027, 11, 31);

  return (
    <div className="space-y-5 anim-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="bento-label text-[var(--gold)]">2027 Planner · Reflection</div>
          <h1 className="font-serif-display mt-1 text-3xl sm:text-4xl text-[var(--ink)]">
            How are you, really?
          </h1>
          <p className="mt-1 text-[14.5px] text-[var(--mute)]">
            {state.journal.length} entries saved · Two quiet minutes is plenty.
          </p>
        </div>

        {/* Sealed letter trigger */}
        <button
          type="button"
          onClick={() => {
            setLetterDraft(state.letter.text || '');
            setLetterOpen(true);
          }}
          className="pg-btn flex items-center gap-2 rounded-full px-5 py-2.5 text-[13.5px] font-medium"
        >
          <Lock className="h-4 w-4 text-[var(--gold)]" />
          {state.letter.sealed ? 'Letter sealed for Dec 31, 2027' : 'Write to future self'}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Daily Check-in + Freeform Journal */}
        <div className="bento-card lg:col-span-7 p-6 space-y-6">
          <div className="text-[12.5px] text-[var(--mute)]">{formatFullDate(today)}</div>

          {/* 5 Expressive Mood Faces */}
          <div className="space-y-2.5">
            <div className="text-[14px] font-medium text-[var(--ink)]">
              How are you feeling?
            </div>
            <div className="grid grid-cols-5 gap-2">
              {CHECKIN_MOODS.map((m, idx) => {
                const active = ci.mood === idx;
                return (
                  <button
                    key={m.label}
                    type="button"
                    onClick={(e) => {
                      const isFirst = !state.checkins[tk];
                      updateState((prev) => ({
                        ...prev,
                        checkins: {
                          ...prev.checkins,
                          [tk]: { ...ci, mood: idx },
                        },
                      }));
                      if (isFirst) emitXp(e.currentTarget, '+10 XP · Check-in');
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border py-3 px-1 transition-all ${
                      active
                        ? 'border-[var(--gold)] bg-[var(--card2)] scale-[1.03]'
                        : 'border-[var(--line)] hover:border-[var(--glass-b)]'
                    }`}
                  >
                    <svg viewBox="0 0 36 36" className="h-9 w-9">
                      <circle
                        cx="18"
                        cy="18"
                        r="15"
                        fill={active ? m.color : 'var(--card2)'}
                        stroke={m.color}
                        strokeWidth="1.6"
                      />
                      <circle cx="13" cy="15" r="1.8" fill={active ? '#1d161a' : m.color} />
                      <circle cx="23" cy="15" r="1.8" fill={active ? '#1d161a' : m.color} />
                      <path
                        d={
                          idx === 0
                            ? 'M12 25 Q18 19 24 25'
                            : idx === 1
                            ? 'M12 24 Q18 21 24 24'
                            : idx === 2
                            ? 'M12 23 L24 23'
                            : idx === 3
                            ? 'M12 22 Q18 26 24 22'
                            : 'M11 21 Q18 29 25 21'
                        }
                        fill="none"
                        stroke={active ? '#1d161a' : m.color}
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="text-[12px] text-[var(--ink)]">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Energy slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-[var(--ink)]">Energy</span>
              <span className="font-serif-display text-xl text-[var(--gold)]">
                {ci.energy} / 10
              </span>
            </div>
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
          </div>

          {/* Three good things */}
          <div className="space-y-2">
            <div className="text-[14px] font-medium text-[var(--ink)]">
              Three good things
            </div>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-2.5 border-b border-[var(--line)] pb-1">
                <span className="text-[12px] text-[var(--gold)] w-4">{i + 1}</span>
                <input
                  className="w-full bg-transparent py-1.5 text-[14.5px] text-[var(--ink)] placeholder:text-[var(--mute)]/60 outline-none"
                  placeholder={
                    [
                      'Something small that made you smile…',
                      'Someone you appreciate…',
                      'Something you did well…',
                    ][i]
                  }
                  value={dayMeta.threeGood[i] ?? ''}
                  onChange={(e) => {
                    const next = [...dayMeta.threeGood] as [string, string, string];
                    next[i] = e.target.value;
                    updateState((prev) => ({
                      ...prev,
                      days: { ...prev.days, [tk]: { ...dayMeta, threeGood: next } },
                    }));
                  }}
                />
              </div>
            ))}
          </div>

          {/* Daily prompt + editor */}
          <div className="space-y-3 pt-2">
            <div className="flex items-start justify-between gap-2">
              <p className="font-serif-display text-2xl leading-snug text-[var(--ink)]">
                {currentPrompt}
              </p>
              <button
                type="button"
                onClick={() => setPromptOffset((o) => o + 1)}
                className="glass-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                title="Another prompt"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              className="input-field min-h-[150px] w-full resize-y"
              placeholder="Write freely. Nobody else will read this."
              value={journalText}
              onChange={(e) => setJournalText(e.target.value)}
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={saveEntry}
                className="gold-btn rounded-full px-6 py-2.5 text-[14px] font-medium"
              >
                Save entry (+20 XP)
              </button>
            </div>
          </div>
        </div>

        {/* Past Entries + How 2027 Feels */}
        <div className="space-y-4 lg:col-span-5">
          <div className="bento-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="bento-label">Past entries</h2>
              <span className="text-[12px] text-[var(--mute)]">
                {state.journal.length}
              </span>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mute)]" />
              <input
                className="input-field w-full !pl-9 py-2 text-[14px]"
                placeholder="Search entries…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="max-h-[340px] divide-y divide-[var(--line)] overflow-y-auto pr-1">
              {filteredEntries.length === 0 ? (
                <p className="py-6 text-[13.5px] text-[var(--mute)]">
                  Your saved reflections will gather here.
                </p>
              ) : (
                filteredEntries.map((entry) => {
                  const open = openEntryId === entry.id;
                  return (
                    <div key={entry.id} className="py-3">
                      <button
                        type="button"
                        onClick={() => setOpenEntryId(open ? null : entry.id)}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between text-[11.5px] text-[var(--mute)]">
                          <span>{formatFullDate(parseDateKey(entry.date))}</span>
                          <Trash2
                            className="h-3.5 w-3.5 hover:text-rose-400"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              updateState((prev) => ({
                                ...prev,
                                journal: prev.journal.filter((x) => x.id !== entry.id),
                              }));
                            }}
                          />
                        </div>
                        <div className="font-serif-display mt-1 text-[17px] text-[var(--ink)]">
                          {entry.prompt}
                        </div>
                        <p
                          className={`mt-1 text-[13.5px] text-[var(--mute)] ${
                            open ? 'whitespace-pre-wrap text-[var(--ink)]' : 'line-clamp-2'
                          }`}
                        >
                          {entry.text}
                        </p>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bento-card p-5 space-y-3">
            <h2 className="bento-label">How 2027 feels</h2>
            <div className="flex flex-wrap gap-1.5">
              {FEEL_WORDS.map((word) => {
                const active = state.feels.includes(word);
                return (
                  <button
                    key={word}
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        feels: active
                          ? prev.feels.filter((w) => w !== word)
                          : [...prev.feels, word],
                      }))
                    }
                    className={`font-serif-display rounded-full px-3 py-1 text-[17px] transition-all ${
                      active
                        ? 'pg-btn text-[var(--on-p)]'
                        : 'text-[var(--mute)] opacity-60 hover:opacity-100'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Year in Pixels */}
      <div className="bento-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="bento-label">Your year in pixels</h2>
          <div className="flex flex-wrap gap-3 text-[11.5px] text-[var(--mute)]">
            {CHECKIN_MOODS.map((m) => (
              <span key={m.label} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-[3px]"
                  style={{ backgroundColor: m.color }}
                />
                {m.label}
              </span>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto pb-1 no-scrollbar">
          <div
            className="grid gap-[4px] w-max"
            style={{
              gridTemplateRows: 'repeat(7, 13px)',
              gridAutoFlow: 'column',
              gridAutoColumns: '13px',
            }}
          >
            {Array.from({ length: 7 * 52 }, (_, i) => {
              const d = addDays(pixelStart, i);
              const dk = dateKey(d);
              const m = state.checkins[dk]?.mood;
              const future = d > today;
              return (
                <div
                  key={dk}
                  title={
                    m !== undefined
                      ? `${dk}: ${CHECKIN_MOODS[m]?.label}`
                      : dk
                  }
                  className="rounded-[3.5px]"
                  style={{
                    backgroundColor: future
                      ? 'transparent'
                      : m !== undefined
                      ? CHECKIN_MOODS[m]?.color
                      : 'var(--card2)',
                    border: dk === tk ? '1.5px solid var(--ink)' : undefined,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Sealed Letter Modal */}
      {letterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setLetterOpen(false)}
          />
          <div
            className="anim-fade-in relative z-10 w-full max-w-lg rounded-[28px] border border-[var(--gold)]/40 p-6 sm:p-7 shadow-2xl space-y-4"
            style={{
              background: 'linear-gradient(160deg, var(--p2), var(--deep))',
              color: '#f5eee6',
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-2xl">
                {letterLocked ? 'Sealed until Dec 31, 2027' : 'Dear me, December 2027'}
              </h2>
              <button
                type="button"
                onClick={() => setLetterOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {letterLocked ? (
              <div className="space-y-4 py-4">
                <p className="text-[14.5px] leading-relaxed text-[#e8dcd2]">
                  Your letter is sealed with care. Keeping it closed until 31 December 2027 is part of the gift.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        letter: { ...prev.letter, sealed: false },
                      }))
                    }
                    className="rounded-full border border-white/25 px-4 py-2 text-[13px] text-white/80 hover:bg-white/10"
                  >
                    Break the seal early
                  </button>
                  <button
                    type="button"
                    onClick={() => setLetterOpen(false)}
                    className="gold-btn rounded-full px-5 py-2 text-[13.5px] font-medium"
                  >
                    Keep it sealed
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-[13.5px] text-[#e0d3c8]">
                  Write to the version of yourself opening this on 31 December 2027.
                </p>
                <textarea
                  className="min-h-[220px] w-full rounded-2xl border border-white/20 bg-black/20 p-4 text-[15px] leading-relaxed text-[#faf5ef] placeholder:text-white/40 outline-none focus:border-[var(--gold)]"
                  placeholder="Dear future me…"
                  value={letterDraft}
                  onChange={(e) => setLetterDraft(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateState((prev) => ({
                        ...prev,
                        letter: { ...prev.letter, text: letterDraft, sealed: false },
                      }));
                      setLetterOpen(false);
                      toast('Draft saved.');
                    }}
                    className="rounded-full border border-white/25 px-5 py-2 text-[13.5px] text-white/90 hover:bg-white/10"
                  >
                    Save draft
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!letterDraft.trim()) {
                        toast('Write your letter first.');
                        return;
                      }
                      updateState((prev) => ({
                        ...prev,
                        letter: {
                          text: letterDraft.trim(),
                          sealed: true,
                          sealedAt: new Date().toISOString(),
                        },
                      }));
                      setLetterOpen(false);
                      toast('Sealed until 31 December 2027.');
                    }}
                    className="gold-btn rounded-full px-6 py-2 text-[13.5px] font-medium"
                  >
                    Seal letter
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
