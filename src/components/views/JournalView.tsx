'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Feather,
  Heart,
  Lock,
  MailOpen,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import {
  CHECKIN_MOODS,
  FEEL_WORDS,
  JOURNAL_PROMPTS,
  JOURNAL_PROMPT_GROUPS,
  OPEN_WHEN_PRESETS,
  createId,
} from '@/lib/defaults';
import {
  MONTH_SHORT,
  addDays,
  dateKey,
  formatFullDate,
  mondayOf,
  parseDateKey,
  todayDate,
} from '@/lib/dates';
import type { LetterKind, PersonalLetter } from '@/types/planner';
import { ThemedSelect } from '../ThemedSelect';

const LETTER_KINDS: {
  id: LetterKind;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'future',
    label: 'Future Self',
    desc: 'Time capsule with any unlock date',
    icon: Lock,
  },
  {
    id: 'open_when',
    label: 'Open When…',
    desc: 'Sealed comfort for a future moment',
    icon: MailOpen,
  },
  {
    id: 'to_someone',
    label: 'To Someone',
    desc: 'Private gratitude, love, or unsent note',
    icon: Heart,
  },
  {
    id: 'letting_go',
    label: 'Letting Go',
    desc: 'Put down what feels heavy & release it',
    icon: Feather,
  },
];

export function JournalView() {
  const { state, updateState, emitXp, toast } = usePlanner();
  const [promptOffset, setPromptOffset] = useState(0);
  const [selectedPrompt, setSelectedPrompt] = useState<string | null>(null);
  const [freeWrite, setFreeWrite] = useState(false);
  const [promptBrowserOpen, setPromptBrowserOpen] = useState(false);
  const [promptCategory, setPromptCategory] = useState<string>('all');

  const [journalText, setJournalText] = useState('');
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');
  const [selectedPixelDate, setSelectedPixelDate] = useState<string | null>(null);
  const [openEntryId, setOpenEntryId] = useState<string | null>(null);
  const [moodBounceIdx, setMoodBounceIdx] = useState<number | null>(null);

  // Letters sanctuary modal state
  const [lettersOpen, setLettersOpen] = useState(false);
  const [activeLetterId, setActiveLetterId] = useState<string | 'new' | null>(null);
  const [draftKind, setDraftKind] = useState<LetterKind>('future');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftRecipient, setDraftRecipient] = useState('');
  const [draftUnlockDate, setDraftUnlockDate] = useState('2027-12-31');
  const [draftOpenWhen, setDraftOpenWhen] = useState(OPEN_WHEN_PRESETS[0]);
  const [draftText, setDraftText] = useState('');
  const [waxBurst, setWaxBurst] = useState(0);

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
  const shuffledPrompt =
    JOURNAL_PROMPTS[(dayIndex + promptOffset) % JOURNAL_PROMPTS.length];
  const currentPrompt = freeWrite
    ? 'Free reflection'
    : selectedPrompt || shuffledPrompt;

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

  // Month options derived from journal entries
  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    for (const e of state.journal) {
      if (e.date?.length >= 7) set.add(e.date.slice(0, 7));
    }
    const list = Array.from(set).sort().reverse();
    return [
      { value: 'all', label: 'All months' },
      ...list.map((ym) => {
        const [y, m] = ym.split('-').map(Number);
        return {
          value: ym,
          label: `${MONTH_SHORT[(m || 1) - 1]} ${y}`,
        };
      }),
    ];
  }, [state.journal]);

  // Dual search (keyword/context + ISO date + formatted date) + month filter + Year in Pixels click filter
  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.journal.filter((e) => {
      if (selectedPixelDate && e.date !== selectedPixelDate) return false;
      if (monthFilter !== 'all' && !e.date.startsWith(monthFilter)) return false;
      if (!q) return true;
      const formatted = formatFullDate(parseDateKey(e.date)).toLowerCase();
      return (
        e.text.toLowerCase().includes(q) ||
        e.prompt.toLowerCase().includes(q) ||
        e.date.toLowerCase().includes(q) ||
        formatted.includes(q)
      );
    });
  }, [state.journal, search, monthFilter, selectedPixelDate]);

  // Letters helpers
  const letters = state.letters ?? [];
  const activeLetter =
    activeLetterId && activeLetterId !== 'new'
      ? letters.find((l) => l.id === activeLetterId) ?? null
      : null;

  const isLetterLocked = (l: PersonalLetter) => {
    if (!l.sealed) return false;
    if (l.kind === 'future' && l.unlockDate) {
      return tk < l.unlockDate;
    }
    return true;
  };

  const startNewLetter = (kind: LetterKind = 'future') => {
    setActiveLetterId('new');
    setDraftKind(kind);
    setDraftTitle(
      kind === 'future'
        ? 'Dear me, December 2027'
        : kind === 'open_when'
        ? OPEN_WHEN_PRESETS[0]
        : kind === 'to_someone'
        ? ''
        : 'What I am releasing'
    );
    setDraftRecipient('');
    setDraftUnlockDate('2027-12-31');
    setDraftOpenWhen(OPEN_WHEN_PRESETS[0]);
    setDraftText('');
  };

  const openLetter = (l: PersonalLetter) => {
    setActiveLetterId(l.id);
    setDraftKind(l.kind);
    setDraftTitle(l.title);
    setDraftRecipient(l.recipient || '');
    setDraftUnlockDate(l.unlockDate || '2027-12-31');
    setDraftOpenWhen(l.openWhen || OPEN_WHEN_PRESETS[0]);
    setDraftText(l.text);
  };

  const saveLetter = (opts: { seal?: boolean; release?: boolean }) => {
    if (!draftText.trim()) {
      toast('Write your letter first.');
      return;
    }
    const finalTitle =
      draftTitle.trim() ||
      (draftKind === 'open_when'
        ? draftOpenWhen
        : draftKind === 'to_someone' && draftRecipient.trim()
        ? `To ${draftRecipient.trim()}`
        : draftKind === 'letting_go'
        ? 'Letting go'
        : 'Letter to my future self');

    const nowIso = new Date().toISOString();
    const record: PersonalLetter = {
      id: activeLetter ? activeLetter.id : createId(),
      kind: draftKind,
      title: finalTitle,
      recipient: draftKind === 'to_someone' ? draftRecipient.trim() : undefined,
      unlockDate: draftKind === 'future' ? draftUnlockDate || '2027-12-31' : undefined,
      openWhen: draftKind === 'open_when' ? draftOpenWhen : undefined,
      text: draftText.trim(),
      sealed: Boolean(opts.seal),
      sealedAt: opts.seal ? nowIso : activeLetter?.sealedAt,
      released: Boolean(opts.release || activeLetter?.released),
      createdAt: activeLetter?.createdAt || nowIso,
    };

    updateState((prev) => {
      const exists = (prev.letters ?? []).some((x) => x.id === record.id);
      const nextLetters = exists
        ? prev.letters.map((x) => (x.id === record.id ? record : x))
        : [record, ...(prev.letters ?? [])];
      return {
        ...prev,
        letters: nextLetters,
        // Keep legacy field synced for the primary future letter
        letter:
          record.kind === 'future'
            ? { text: record.text, sealed: record.sealed, sealedAt: record.sealedAt }
            : prev.letter,
      };
    });

    if (opts.seal) {
      setWaxBurst(Date.now());
      setTimeout(() => setWaxBurst(0), 1200);
      toast(
        record.kind === 'future' && record.unlockDate
          ? `Sealed until ${formatFullDate(parseDateKey(record.unlockDate))}.`
          : 'Letter gently sealed.'
      );
    } else if (opts.release) {
      toast('Released with kindness. You do not have to carry that tonight.');
    } else {
      toast('Draft saved.');
    }
    setActiveLetterId(record.id);
  };

  // Year in pixels
  const pixelEnd = addDays(mondayOf(today), 6);
  const pixelStart = addDays(pixelEnd, -7 * 52 + 1);
  const selectedPixelMood = selectedPixelDate
    ? state.checkins[selectedPixelDate]?.mood
    : undefined;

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

        {/* Letters Sanctuary trigger */}
        <button
          type="button"
          onClick={() => {
            setActiveLetterId(null);
            setLettersOpen(true);
          }}
          className="pg-btn flex items-center gap-2 rounded-full px-5 py-2.5 text-[13.5px] font-medium"
        >
          <Lock className="h-4 w-4 text-[var(--gold)]" />
          {letters.length > 0 ? `Letters (${letters.length})` : 'Write a letter'}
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
                      setMoodBounceIdx(idx);
                      setTimeout(() => setMoodBounceIdx(null), 420);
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
                    } ${moodBounceIdx === idx ? 'anim-mood-pop' : ''}`}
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
              className="w-full"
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

          {/* Prompt controls + editor */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPromptBrowserOpen(true)}
                  className="glass-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] text-[var(--ink)]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[var(--gold)]" />
                  Browse all prompts ({JOURNAL_PROMPTS.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFreeWrite((f) => !f);
                    setSelectedPrompt(null);
                  }}
                  className={`rounded-full px-3 py-1.5 text-[12px] transition-all ${
                    freeWrite ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
                  }`}
                >
                  Free write
                </button>
              </div>
              {!freeWrite && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPrompt(null);
                    setPromptOffset((o) => o + 1);
                  }}
                  className="glass-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                  title="Shuffle another prompt"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <p className="font-serif-display text-2xl leading-snug text-[var(--ink)]">
              {currentPrompt}
            </p>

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
                {filteredEntries.length}
                {filteredEntries.length !== state.journal.length
                  ? ` of ${state.journal.length}`
                  : ''}
              </span>
            </div>

            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mute)]" />
                <input
                  className="input-field w-full !pl-9 py-2 text-[13.5px]"
                  placeholder="Search keyword or date (e.g. March)…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              {monthOptions.length > 1 && (
                <ThemedSelect
                  value={monthFilter}
                  onChange={(v) => {
                    setMonthFilter(v);
                    setSelectedPixelDate(null);
                  }}
                  ariaLabel="Filter entries by month"
                  className="w-auto min-w-[116px] py-2 text-[13px]"
                  options={monthOptions}
                />
              )}
            </div>

            {selectedPixelDate && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--gold)]/40 bg-[var(--card2)] px-3 py-2 text-[12px]">
                <span className="inline-flex items-center gap-1.5 text-[var(--ink)]">
                  <CalendarDays className="h-3.5 w-3.5 text-[var(--gold)]" />
                  <span>
                    {formatFullDate(parseDateKey(selectedPixelDate))}
                    {selectedPixelMood !== undefined
                      ? ` · ${CHECKIN_MOODS[selectedPixelMood]?.label}`
                      : ''}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedPixelDate(null)}
                  className="text-[var(--gold)] hover:underline"
                >
                  Clear
                </button>
              </div>
            )}

            <div className="custom-scrollbar max-h-[340px] divide-y divide-[var(--line)] overflow-y-auto pr-1">
              {filteredEntries.length === 0 ? (
                <p className="py-6 text-[13.5px] text-[var(--mute)]">
                  {selectedPixelDate || search || monthFilter !== 'all'
                    ? 'No entries match that filter.'
                    : 'Your saved reflections will gather here.'}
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

      {/* Interactive Year in Pixels */}
      <div className="bento-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="bento-label">Your year in pixels</h2>
            <p className="mt-0.5 text-[11.5px] text-[var(--mute)]">
              Tap any square to see that day’s mood and journal entries.
            </p>
          </div>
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
        <div className="overflow-x-auto pb-1 custom-scrollbar">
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
              const isSelected = selectedPixelDate === dk;
              if (future) {
                return <div key={dk} className="rounded-[3.5px]" />;
              }
              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() =>
                    setSelectedPixelDate((prev) => (prev === dk ? null : dk))
                  }
                  title={
                    m !== undefined
                      ? `${dk}: ${CHECKIN_MOODS[m]?.label}`
                      : `${dk}: Click to view`
                  }
                  aria-label={`View ${dk}`}
                  className="rounded-[3.5px] transition-transform hover:scale-125 focus:outline-none"
                  style={{
                    backgroundColor:
                      m !== undefined ? CHECKIN_MOODS[m]?.color : 'var(--card2)',
                    border: isSelected
                      ? '2px solid var(--gold)'
                      : dk === tk
                      ? '1.5px solid var(--ink)'
                      : undefined,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Browse All Prompts Modal */}
      {promptBrowserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setPromptBrowserOpen(false)}
          />
          <div
            className="anim-fade-in relative z-10 flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] border border-[var(--glass-b)] shadow-2xl"
            style={{ background: 'var(--card-solid)' }}
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
              <div>
                <h2 className="font-serif-display text-2xl text-[var(--ink)]">
                  Prompt library
                </h2>
                <p className="text-[12.5px] text-[var(--mute)]">
                  Pick any question that speaks to you right now.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPromptBrowserOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-[var(--line)] px-6 py-3 no-scrollbar">
              <button
                type="button"
                onClick={() => setPromptCategory('all')}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] ${
                  promptCategory === 'all' ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
                }`}
              >
                All ({JOURNAL_PROMPTS.length})
              </button>
              {JOURNAL_PROMPT_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setPromptCategory(g.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] ${
                    promptCategory === g.id ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
                  }`}
                >
                  {g.label} ({g.prompts.length})
                </button>
              ))}
            </div>

            <div className="custom-scrollbar flex-1 overflow-y-auto p-6 space-y-5">
              {JOURNAL_PROMPT_GROUPS.filter(
                (g) => promptCategory === 'all' || g.id === promptCategory
              ).map((group) => (
                <div key={group.id} className="space-y-2.5">
                  <div className="bento-label text-[var(--gold)]">{group.label}</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {group.prompts.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setFreeWrite(false);
                          setSelectedPrompt(p);
                          setPromptBrowserOpen(false);
                        }}
                        className="rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-3.5 text-left text-[13.5px] leading-snug text-[var(--ink)] transition-all hover:-translate-y-0.5 hover:border-[var(--gold)]/60"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Multi-Type Letters Sanctuary Modal */}
      {lettersOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setLettersOpen(false)}
          />
          <div
            className="anim-fade-in relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-[var(--gold)]/35 shadow-2xl"
            style={{
              background: 'linear-gradient(160deg, var(--p2), var(--deep))',
              color: '#f5eee6',
            }}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                {waxBurst > 0 && (
                  <Sparkles
                    key={waxBurst}
                    className="h-5 w-5 text-[var(--gold)] anim-wax-seal"
                  />
                )}
                <div>
                  <h2 className="font-serif-display text-2xl">
                    {activeLetterId === null
                      ? 'Your letters'
                      : activeLetter && isLetterLocked(activeLetter)
                      ? activeLetter.title
                      : 'Write a letter'}
                  </h2>
                  <p className="text-[12px] text-white/70">
                    Time capsules, Open When notes, unsent letters & letting go.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLettersOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="custom-scrollbar flex-1 overflow-y-auto p-6 space-y-5">
              {activeLetterId === null ? (
                <>
                  {/* Quick create cards for all 4 letter types */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {LETTER_KINDS.map(({ id, label, desc, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => startNewLetter(id)}
                        className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/5 p-3.5 text-left transition-all hover:border-[var(--gold)]/60 hover:bg-white/10"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--gold-soft)] text-[var(--gold)]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block font-medium text-[14px] text-white">
                            {label}
                          </span>
                          <span className="block text-[12px] text-white/65">
                            {desc}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Saved letters list */}
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--gold)]">
                        Saved letters ({letters.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => startNewLetter('future')}
                        className="inline-flex items-center gap-1 text-[12px] text-white/80 hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" /> New letter
                      </button>
                    </div>
                    {letters.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-white/15 p-5 text-center text-[13.5px] text-white/65">
                        Pick any letter type above to begin your first keepsake letter.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {letters.map((l) => {
                          const meta = LETTER_KINDS.find((k) => k.id === l.kind) ?? LETTER_KINDS[0];
                          const locked = isLetterLocked(l);
                          return (
                            <div
                              key={l.id}
                              className="flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/5 px-4 py-3"
                            >
                              <button
                                type="button"
                                onClick={() => openLetter(l)}
                                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                              >
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--gold-soft)] text-[var(--gold)]">
                                  {locked ? (
                                    <Lock className="h-3.5 w-3.5" />
                                  ) : (
                                    <meta.icon className="h-3.5 w-3.5" />
                                  )}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate font-serif-display text-[17px] text-white">
                                    {l.title}
                                  </span>
                                  <span className="block truncate text-[11.5px] text-white/65">
                                    {meta.label}
                                    {l.unlockDate ? ` · Opens ${l.unlockDate}` : ''}
                                    {l.recipient ? ` · For ${l.recipient}` : ''}
                                    {l.released ? ' · Released' : locked ? ' · Sealed' : ' · Draft'}
                                  </span>
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateState((prev) => ({
                                    ...prev,
                                    letters: (prev.letters ?? []).filter((x) => x.id !== l.id),
                                  }))
                                }
                                className="text-white/45 hover:text-rose-300"
                                aria-label="Delete letter"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              ) : activeLetter && isLetterLocked(activeLetter) ? (
                <div className="space-y-5 py-6 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[var(--gold)]/60 bg-[var(--gold-soft)] text-[var(--gold)] anim-wax-seal">
                    <Lock className="h-7 w-7" />
                  </div>
                  <div className="space-y-2 max-w-md mx-auto">
                    <p className="font-serif-display text-2xl text-white">
                      {activeLetter.title}
                    </p>
                    <p className="text-[14px] leading-relaxed text-white/75">
                      {activeLetter.kind === 'future' && activeLetter.unlockDate
                        ? `This letter is gently sealed until ${formatFullDate(
                            parseDateKey(activeLetter.unlockDate)
                          )}.`
                        : activeLetter.kind === 'open_when'
                        ? `Kept sealed until you truly need it: "${activeLetter.openWhen || activeLetter.title}".`
                        : 'Your letter is sealed with care.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveLetterId(null)}
                      className="rounded-full border border-white/25 px-4 py-2 text-[13px] text-white/85 hover:bg-white/10"
                    >
                      Back to letters
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateState((prev) => ({
                          ...prev,
                          letters: (prev.letters ?? []).map((x) =>
                            x.id === activeLetter.id ? { ...x, sealed: false } : x
                          ),
                        }));
                        toast('Seal opened.');
                      }}
                      className="rounded-full border border-white/25 px-4 py-2 text-[13px] text-white/85 hover:bg-white/10"
                    >
                      Open seal now
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveLetterId(null)}
                      className="gold-btn rounded-full px-5 py-2 text-[13.5px] font-medium"
                    >
                      Keep it sealed
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Switch letter kind when creating new */}
                  {activeLetterId === 'new' && (
                    <div className="flex flex-wrap gap-1.5">
                      {LETTER_KINDS.map(({ id, label }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setDraftKind(id);
                            if (id === 'open_when') setDraftTitle(OPEN_WHEN_PRESETS[0]);
                            else if (id === 'future') setDraftTitle('Dear me, December 2027');
                            else if (id === 'letting_go') setDraftTitle('What I am releasing');
                            else setDraftTitle('');
                          }}
                          className={`rounded-full px-3 py-1 text-[12px] ${
                            draftKind === id
                              ? 'gold-btn font-medium'
                              : 'border border-white/20 text-white/75 hover:bg-white/10'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  {draftKind === 'open_when' && (
                    <div className="flex flex-wrap gap-1.5">
                      {OPEN_WHEN_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setDraftOpenWhen(preset);
                            setDraftTitle(preset);
                          }}
                          className={`rounded-full border px-2.5 py-1 text-[11.5px] ${
                            draftOpenWhen === preset
                              ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-white'
                              : 'border-white/15 text-white/70 hover:bg-white/10'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block space-y-1 text-[12px] text-white/75">
                      Letter title
                      <input
                        className="w-full rounded-xl border border-white/20 bg-black/20 px-3 py-2 text-[14px] text-white outline-none focus:border-[var(--gold)]"
                        placeholder="Give this letter a title…"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                      />
                    </label>

                    {draftKind === 'future' && (
                      <label className="block space-y-1 text-[12px] text-white/75">
                        Unlock date
                        <input
                          type="date"
                          className="w-full rounded-xl border border-white/20 bg-black/20 px-3 py-2 text-[14px] text-white outline-none focus:border-[var(--gold)]"
                          value={draftUnlockDate}
                          onChange={(e) => setDraftUnlockDate(e.target.value)}
                        />
                      </label>
                    )}

                    {draftKind === 'to_someone' && (
                      <label className="block space-y-1 text-[12px] text-white/75">
                        Recipient
                        <input
                          className="w-full rounded-xl border border-white/20 bg-black/20 px-3 py-2 text-[14px] text-white outline-none focus:border-[var(--gold)]"
                          placeholder="Name (kept private)"
                          value={draftRecipient}
                          onChange={(e) => setDraftRecipient(e.target.value)}
                        />
                      </label>
                    )}
                  </div>

                  <textarea
                    className="min-h-[200px] w-full rounded-2xl border border-white/20 bg-black/20 p-4 text-[15px] leading-relaxed text-[#faf5ef] placeholder:text-white/40 outline-none focus:border-[var(--gold)]"
                    placeholder={
                      draftKind === 'letting_go'
                        ? 'Write everything that feels heavy, then seal or release it…'
                        : draftKind === 'to_someone'
                        ? 'Say what your heart wants to say — nobody else will see this…'
                        : 'Dear future me…'
                    }
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveLetterId(null)}
                      className="text-[13px] text-white/70 hover:text-white"
                    >
                      ← Back to letters
                    </button>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => saveLetter({ seal: false })}
                        className="rounded-full border border-white/25 px-4 py-2 text-[13px] text-white/90 hover:bg-white/10"
                      >
                        Save draft
                      </button>
                      {draftKind === 'letting_go' && (
                        <button
                          type="button"
                          onClick={() => saveLetter({ seal: false, release: true })}
                          className="rounded-full border border-[var(--gold)]/55 bg-[var(--gold-soft)] px-4 py-2 text-[13px] text-white hover:brightness-110"
                        >
                          Release it
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => saveLetter({ seal: true })}
                        className="gold-btn rounded-full px-5 py-2 text-[13.5px] font-medium"
                      >
                        Seal letter
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
