'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { createId } from '@/lib/defaults';
import { addDays, dateKey, todayDate } from '@/lib/dates';

interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function BrainDumpDrawer() {
  const {
    state,
    updateState,
    brainDumpOpen,
    setBrainDumpOpen,
    openCoach,
    toast,
  } = usePlanner();

  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const recRef = useRef<SpeechRecLike | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {}
    };
  }, []);

  const toggleVoice = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      toast('Voice input is not supported in this browser.');
      return;
    }
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';
    const base = text;
    rec.onresult = (ev) => {
      let transcript = '';
      for (let i = 0; i < ev.results.length; i++) {
        transcript += ev.results[i][0]?.transcript ?? '';
      }
      setText(base ? `${base} ${transcript}`.trim() : transcript.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const addItem = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    updateState((prev) => ({
      ...prev,
      brainDump: [
        { id: createId(), text: cleaned, createdAt: new Date().toISOString() },
        ...prev.brainDump,
      ],
    }));
    setText('');
  };

  const moveToDay = (id: string, offsetDays: number) => {
    const item = state.brainDump.find((b) => b.id === id);
    if (!item) return;
    const dk = dateKey(addDays(todayDate(), offsetDays));
    updateState((prev) => ({
      ...prev,
      brainDump: prev.brainDump.filter((b) => b.id !== id),
      items: {
        ...prev.items,
        [dk]: [
          ...(prev.items[dk] ?? []),
          {
            id: createId(),
            time: '',
            title: item.text,
            areaId: prev.lifeAreas[0]?.id ?? 'work',
            done: false,
          },
        ],
      },
    }));
    toast(offsetDays === 0 ? 'Moved to Today.' : 'Moved to Tomorrow.');
  };

  const remove = (id: string) => {
    updateState((prev) => ({
      ...prev,
      brainDump: prev.brainDump.filter((b) => b.id !== id),
    }));
  };

  const sortWithAi = () => {
    if (state.brainDump.length === 0) {
      toast('Add a few thoughts first.');
      return;
    }
    const raw = state.brainDump.map((b, i) => `${i + 1}. ${b.text}`).join('\n');
    const tk = dateKey(todayDate());
    const tmr = dateKey(addDays(todayDate(), 1));
    setBrainDumpOpen(false);
    openCoach(
      `Sort these messy thoughts from my Brain Dump into Today (${tk}), Tomorrow/This Week (${tmr}), or Later. Keep the list calm and realistic — suggest 1 to 3 items for Today and propose concrete add_tasks actions so I can approve them in one click:\n\n${raw}`
    );
  };

  if (!brainDumpOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => setBrainDumpOpen(false)}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Brain Dump"
        className="relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-[var(--glass-b)] shadow-2xl"
        style={{
          background: 'color-mix(in srgb, var(--card-solid) 94%, transparent)',
          backdropFilter: 'blur(28px)',
        }}
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
          <div>
            <h2 className="font-serif-display text-2xl text-[var(--ink)]">
              Brain Dump
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[var(--mute)]">
              Empty your head here — sort it gently whenever you’re ready.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBrainDumpOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]"
            aria-label="Close brain dump"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Capture box */}
        <form onSubmit={addItem} className="border-b border-[var(--line)] p-4 space-y-2.5">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Drop a messy thought, task, reminder, or idea…"
            className="input-field min-h-[82px] w-full resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                addItem();
              }
            }}
            autoFocus
          />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleVoice}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] transition-all ${
                    listening
                      ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/60'
                      : 'glass-btn text-[var(--ink)]'
                  }`}
                >
                  {listening ? (
                    <>
                      <MicOff className="h-3.5 w-3.5" />
                      Listening…
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5 text-[var(--gold)]" />
                      Voice note
                    </>
                  )}
                </button>
              )}
            </div>
            <button
              type="submit"
              className="pg-btn flex items-center gap-1.5 rounded-full px-5 py-2 text-[13.5px] font-medium"
            >
              <Plus className="h-4 w-4" />
              Catch it
            </button>
          </div>
        </form>

        {/* Inbox list */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
          {state.brainDump.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--glass-b)] p-6 text-center text-[14px] text-[var(--mute)]">
              Your head is clear. Anything floating around can land here safely.
            </div>
          ) : (
            state.brainDump.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-3.5 space-y-2.5"
              >
                <p className="text-[14.5px] leading-snug text-[var(--ink)]">
                  {item.text}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveToDay(item.id, 0)}
                      className="glass-btn rounded-full px-3 py-1 text-[11.5px] text-[var(--ink)] hover:border-[var(--gold)]/60"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => moveToDay(item.id, 1)}
                      className="glass-btn rounded-full px-3 py-1 text-[11.5px] text-[var(--mute)] hover:text-[var(--ink)]"
                    >
                      Tomorrow
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    className="text-[var(--mute)] hover:text-rose-400"
                    aria-label="Remove thought"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Sort with AI footer */}
        <div className="border-t border-[var(--line)] p-4">
          <button
            type="button"
            onClick={sortWithAi}
            disabled={state.brainDump.length === 0}
            className="gold-btn flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[14px] font-medium disabled:opacity-45"
          >
            <Sparkles className="h-4 w-4" />
            Sort {state.brainDump.length > 0 ? `${state.brainDump.length} ` : ''}with AI
          </button>
        </div>
      </aside>
    </div>
  );
}
