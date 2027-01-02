'use client';

import React, { useState } from 'react';
import { Sparkles, Trash2 } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { createId } from '@/lib/defaults';
import type { TimeAuditMode } from '@/types/planner';
import { ThemedSelect } from '../ThemedSelect';

const MODES: { id: TimeAuditMode; label: string; color: string }[] = [
  { id: 'keep', label: 'Keep', color: 'var(--mute)' },
  { id: 'delegate', label: 'Delegate', color: '#7db896' },
  { id: 'automate', label: 'Give to AI', color: 'var(--gold)' },
  { id: 'drop', label: 'Drop', color: '#d47a8e' },
];

const nf = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const nfInt = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });

export function TimeAuditView() {
  const { state, updateState, openCoach } = usePlanner();
  const ta = state.timeAudit;
  const cur = state.currency || '$';

  const [newName, setNewName] = useState('');
  const [newHours, setNewHours] = useState('');

  const totalHours = ta.items.reduce((s, i) => s + (Number(i.hours) || 0), 0);
  const sumMode = (mode: TimeAuditMode) =>
    ta.items
      .filter((i) => i.mode === mode)
      .reduce((s, i) => s + (Number(i.hours) || 0), 0);

  const reclaimedWeekly = Math.max(0, totalHours - sumMode('keep'));
  const reclaimedYearly = reclaimedWeekly * 48;
  const annualValue = reclaimedYearly * (Number(ta.hourlyRate) || 0);

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    updateState((prev) => ({
      ...prev,
      timeAudit: {
        ...prev.timeAudit,
        items: [
          ...prev.timeAudit.items,
          {
            id: createId(),
            name: newName.trim(),
            hours: Math.max(0, Number(newHours) || 1),
            mode: 'automate',
          },
        ],
      },
    }));
    setNewName('');
    setNewHours('');
  };

  const updateItem = (
    id: string,
    patch: Partial<{ name: string; hours: number; mode: TimeAuditMode }>
  ) => {
    updateState((prev) => ({
      ...prev,
      timeAudit: {
        ...prev.timeAudit,
        items: prev.timeAudit.items.map((item) =>
          item.id === id ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const removeItem = (id: string) => {
    updateState((prev) => ({
      ...prev,
      timeAudit: {
        ...prev.timeAudit,
        items: prev.timeAudit.items.filter((item) => item.id !== id),
      },
    }));
  };

  return (
    <div className="space-y-5 anim-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="bento-label text-[var(--gold)]">2027 Planner · Time &amp; AI</div>
          <h1 className="font-serif-display mt-1 text-3xl sm:text-4xl text-[var(--ink)]">
            Buy back your time
          </h1>
          <p className="mt-1 text-[14.5px] text-[var(--mute)]">
            List what fills your week. Decide what you keep, hand off, give to AI, or drop — then watch the hours return.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            openCoach(
              'Audit my time list. For each task marked delegate or give to AI, give me the specific tool or type of helper, the setup in three steps, and a ready-to-paste instruction. Then tell me which task marked keep I should question.'
            )
          }
          className="gold-btn flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[13.5px] font-medium"
        >
          <Sparkles className="h-4 w-4" />
          Ask AI what to automate
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Task Audit List */}
        <div className="bento-card lg:col-span-8 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="bento-label">My week, task by task</h2>
            <span className="text-[12.5px] text-[var(--mute)]">
              {nf.format(totalHours)} hrs/week total
            </span>
          </div>

          <div className="divide-y divide-[var(--line)]">
            {ta.items.length === 0 ? (
              <p className="py-6 text-[14px] text-[var(--mute)]">
                Add what fills a normal week, with rough hours.
              </p>
            ) : (
              ta.items.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 items-center gap-2 py-3 sm:grid-cols-[1fr_84px_142px_40px_32px]"
                >
                  <input
                    className="input-field py-2 text-[14px]"
                    value={item.name}
                    aria-label="Task name"
                    onChange={(e) => updateItem(item.id, { name: e.target.value })}
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    className="input-field py-2 text-[14px] tabular-nums"
                    value={item.hours}
                    aria-label="Hours per week"
                    onChange={(e) =>
                      updateItem(item.id, { hours: Math.max(0, Number(e.target.value) || 0) })
                    }
                  />
                  <ThemedSelect
                    className="min-w-[126px] py-2 text-[13.5px]"
                    value={item.mode}
                    ariaLabel="Decision"
                    onChange={(v) =>
                      updateItem(item.id, { mode: v as TimeAuditMode })
                    }
                    options={MODES.map((m) => ({
                      value: m.id,
                      label: m.label,
                      dotColor: m.color,
                    }))}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const modeLabel =
                        MODES.find((m) => m.id === item.mode)?.label.toLowerCase() ??
                        item.mode;
                      openCoach(
                        `I spend about ${item.hours} hours a week on "${item.name}". I decided to ${modeLabel} it. Tell me exactly how: which AI tools or kind of helper, the setup steps in order, a ready-to-use instruction or prompt I can hand over, and how to keep quality high.`
                      );
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gold)]/40 text-[var(--gold)] hover:bg-[var(--card2)]"
                    title="Ask AI how to handle this task"
                    aria-label={`Ask AI about ${item.name}`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="flex h-8 w-8 items-center justify-center text-[var(--mute)] hover:text-rose-400"
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={addTask} className="flex flex-wrap gap-2 pt-2">
            <input
              className="input-field min-w-[180px] flex-1"
              placeholder="e.g. Answering client emails"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <input
              type="number"
              min={0}
              step="0.5"
              className="input-field w-28"
              placeholder="Hours"
              value={newHours}
              onChange={(e) => setNewHours(e.target.value)}
            />
            <button
              type="submit"
              className="pg-btn rounded-xl px-5 py-2 text-[14px] font-medium"
            >
              Add
            </button>
          </form>
        </div>

        {/* Hours You Get Back Card */}
        <div
          className="lg:col-span-4 flex flex-col justify-between rounded-[24px] border border-white/15 p-6 text-[#f5efe8] shadow-2xl"
          style={{
            background:
              'radial-gradient(80% 70% at 85% 0%, rgba(217,189,143,0.22), transparent 65%), linear-gradient(160deg, var(--p1), var(--p2))',
          }}
        >
          <div>
            <div className="bento-label text-[#f3dfb0]">Hours you get back</div>
            <div className="font-serif-display mt-3 text-6xl leading-none">
              {nf.format(reclaimedWeekly)}
            </div>
            <p className="mt-2 text-[14px] text-white/80">
              hours a week · about {nfInt.format(reclaimedYearly)} in 2027
            </p>
          </div>

          <div className="my-6 h-px bg-white/20" />

          <div className="space-y-2">
            <label className="block text-[13px] text-white/80">
              What one hour of your time is worth ({cur})
              <input
                type="number"
                min={0}
                className="mt-2 w-full rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-[16px] text-white placeholder:text-white/40 outline-none focus:border-[#f3dfb0]"
                placeholder="e.g. 100"
                value={ta.hourlyRate || ''}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    timeAudit: {
                      ...prev.timeAudit,
                      hourlyRate: Math.max(0, Number(e.target.value) || 0),
                    },
                  }))
                }
              />
            </label>
            <div className="pt-2">
              <div className="font-serif-display text-3xl text-[#f3dfb0]">
                {ta.hourlyRate > 0
                  ? `${cur}${cur.length > 1 ? ' ' : ''}${nfInt.format(annualValue)}`
                  : 'Add your hourly worth'}
              </div>
              <div className="text-[12.5px] text-white/75">
                of your time returned in 2027
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Where Your Hours Go */}
      <div className="bento-card p-5 space-y-4">
        <h2 className="bento-label">Where your hours go</h2>
        <div className="space-y-3">
          {MODES.map((m) => {
            const v = sumMode(m.id);
            const pct = totalHours > 0 ? (v / totalHours) * 100 : 0;
            return (
              <div
                key={m.id}
                className="grid grid-cols-[100px_1fr_54px] items-center gap-3 text-[14px]"
              >
                <span className="text-[var(--ink)]">{m.label}</span>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--card2)]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: m.color }}
                  />
                </div>
                <span className="text-right tabular-nums text-[var(--mute)]">
                  {nf.format(v)} h
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
