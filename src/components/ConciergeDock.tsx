'use client';

import React, { useState } from 'react';
import { Brain, Pause, Play, Plus, Sparkles } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { pad2 } from '@/lib/dates';

export function ConciergeDock() {
  const {
    state,
    openCoach,
    setQuickAddOpen,
    setBrainDumpOpen,
    focus,
    toggleFocus,
    setActiveView,
  } = usePlanner();
  const [query, setQuery] = useState('');

  const displaySecs = focus.mode === 'stop' ? focus.elapsed : focus.left;
  const mm = Math.floor(displaySecs / 60);
  const ss = Math.floor(displaySecs % 60);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    setQuery('');
    openCoach(q || undefined);
  };

  return (
    <div
      className="fixed bottom-4 left-1/2 z-40 flex w-[min(600px,calc(100vw-20px))] -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--glass-b)] py-1.5 pl-4 pr-1.5 shadow-2xl"
      style={{
        background: 'color-mix(in srgb, var(--card-solid) 80%, transparent)',
        backdropFilter: 'blur(24px) saturate(160%)',
        WebkitBackdropFilter: 'blur(24px) saturate(160%)',
      }}
    >
      <Sparkles className="h-4 w-4 shrink-0 text-[var(--gold)]" />
      <form onSubmit={onSubmit} className="min-w-0 flex-1">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask your concierge anything…"
          aria-label="Ask your concierge"
          className="h-10 w-full bg-transparent text-[14.5px] text-[var(--ink)] placeholder:text-[var(--mute)] outline-none"
        />
      </form>

      <div
        className={`pg-btn flex h-10 shrink-0 items-center gap-1.5 rounded-full pl-3 pr-1 transition-all ${
          focus.running ? 'ring-2 ring-[var(--gold)]/50' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => setActiveView('today')}
          className="flex flex-col items-start leading-none"
          title="Open focus timer"
        >
          <span className="hidden text-[9px] uppercase tracking-[0.12em] opacity-75 sm:block">
            {focus.mode === 'stop'
              ? 'Watch'
              : focus.mode === 'loop'
              ? focus.phase === 'work'
                ? 'Work'
                : 'Rest'
              : 'Focus'}
          </span>
          <span className="font-mono text-[13px] tabular-nums">
            {pad2(mm)}:{pad2(ss)}
          </span>
        </button>
        <button
          type="button"
          onClick={toggleFocus}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
          aria-label={focus.running ? 'Pause timer' : 'Start timer'}
        >
          {focus.running ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5 ml-0.5" />
          )}
        </button>
      </div>

      <button
        type="button"
        onClick={() => setBrainDumpOpen(true)}
        className="glass-btn relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:scale-105"
        aria-label="Open Brain Dump"
        title="Brain Dump"
      >
        <Brain className="h-4 w-4 text-[var(--gold)]" />
        {state.brainDump.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--gold)] px-1 text-[10px] font-semibold text-[#1a1410]">
            {state.brainDump.length}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => setQuickAddOpen(true)}
        className="glass-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:scale-105"
        aria-label="Quick add task"
        title="Add to today"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
