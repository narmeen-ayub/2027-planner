'use client';

import React from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, RotateCcw, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { DEFAULT_OVERVIEW_CARDS } from '@/lib/defaults';

export function CustomizeOverviewModal() {
  const { state, updateState, customizeOpen, setCustomizeOpen, toast } =
    usePlanner();

  if (!customizeOpen) return null;

  const move = (index: number, delta: number) => {
    updateState((prev) => {
      const next = [...prev.overviewCards];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, overviewCards: next };
    });
  };

  const toggle = (id: string) => {
    updateState((prev) => ({
      ...prev,
      overviewCards: prev.overviewCards.map((c) =>
        c.id === id ? { ...c, visible: !c.visible } : c
      ),
    }));
  };

  const resetLayout = () => {
    updateState((prev) => ({
      ...prev,
      overviewCards: DEFAULT_OVERVIEW_CARDS.map((c) => ({ ...c })),
    }));
    toast('Overview layout reset to default.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-sm"
        onClick={() => setCustomizeOpen(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Customize Overview"
        className="anim-fade-in relative z-10 w-full max-w-md rounded-[26px] border border-[var(--glass-b)] p-6 shadow-2xl"
        style={{ background: 'var(--card-solid)' }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif-display text-2xl text-[var(--ink)]">
              Customize Overview
            </h2>
            <p className="text-[13px] text-[var(--mute)]">
              Show, hide, or reorder bento cards to fit your rhythm.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCustomizeOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
          {state.overviewCards.map((card, i) => (
            <div
              key={card.id}
              className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--card2)] px-3 py-2.5"
            >
              <button
                type="button"
                onClick={() => toggle(card.id)}
                className="flex flex-1 items-center gap-2.5 text-left"
              >
                {card.visible ? (
                  <Eye className="h-4 w-4 text-[var(--gold)]" />
                ) : (
                  <EyeOff className="h-4 w-4 text-[var(--mute)] opacity-60" />
                )}
                <span
                  className={`text-[14px] ${
                    card.visible ? 'text-[var(--ink)]' : 'text-[var(--mute)] line-through'
                  }`}
                >
                  {card.label}
                </span>
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--mute)] hover:bg-[var(--card)] hover:text-[var(--ink)] disabled:opacity-30"
                  aria-label="Move up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={i === state.overviewCards.length - 1}
                  onClick={() => move(i, 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--mute)] hover:bg-[var(--card)] hover:text-[var(--ink)] disabled:opacity-30"
                  aria-label="Move down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[var(--line)] pt-4">
          <button
            type="button"
            onClick={resetLayout}
            className="flex items-center gap-1.5 text-[13px] text-[var(--mute)] hover:text-[var(--ink)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset order
          </button>
          <button
            type="button"
            onClick={() => setCustomizeOpen(false)}
            className="pg-btn rounded-full px-5 py-2 text-[13.5px] font-medium"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
