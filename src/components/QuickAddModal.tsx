'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { createId } from '@/lib/defaults';
import { dateKey, todayDate } from '@/lib/dates';
import { ThemedSelect } from './ThemedSelect';

export function QuickAddModal() {
  const { state, updateState, quickAddOpen, setQuickAddOpen, toast } =
    usePlanner();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [areaId, setAreaId] = useState(state.lifeAreas[0]?.id ?? 'work');

  if (!quickAddOpen) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const tk = dateKey(todayDate());
    updateState((prev) => ({
      ...prev,
      items: {
        ...prev.items,
        [tk]: [
          ...(prev.items[tk] ?? []),
          {
            id: createId(),
            time,
            title: title.trim(),
            areaId: prev.lifeAreas.some((a) => a.id === areaId)
              ? areaId
              : prev.lifeAreas[0]?.id ?? 'work',
            done: false,
          },
        ],
      },
    }));
    setTitle('');
    setTime('');
    setQuickAddOpen(false);
    toast('Added to today.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-sm"
        onClick={() => setQuickAddOpen(false)}
      />
      <form
        onSubmit={submit}
        className="anim-fade-in relative z-10 w-full max-w-md rounded-[26px] border border-[var(--glass-b)] p-6 shadow-2xl space-y-4"
        style={{ background: 'var(--card-solid)' }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif-display text-2xl text-[var(--ink)]">
            Add to today
          </h2>
          <button
            type="button"
            onClick={() => setQuickAddOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <label className="block space-y-1">
          <span className="text-[12.5px] text-[var(--mute)]">What</span>
          <input
            className="input-field w-full"
            placeholder="e.g. Deep work on proposal"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[12.5px] text-[var(--mute)]">Time (optional)</span>
            <input
              type="time"
              className="input-field w-full"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </label>
          <div className="space-y-1">
            <span className="block text-[12.5px] text-[var(--mute)]">Life area</span>
            <ThemedSelect
              value={areaId}
              onChange={setAreaId}
              ariaLabel="Life area"
              className="w-full"
              options={state.lifeAreas.map((a) => ({
                value: a.id,
                label: a.name,
                dotColor: a.color,
              }))}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setQuickAddOpen(false)}
            className="glass-btn rounded-full px-5 py-2 text-[13.5px]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="pg-btn rounded-full px-6 py-2 text-[13.5px] font-medium"
          >
            Add
          </button>
        </div>
      </form>
    </div>
  );
}
