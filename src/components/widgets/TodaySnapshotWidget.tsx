'use client';

import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { createId } from '@/lib/defaults';
import { dateKey, todayDate } from '@/lib/dates';

export function TodaySnapshotWidget() {
  const {
    state,
    updateState,
    areaMap,
    calendarEvents,
    setActiveView,
    emitXp,
  } = usePlanner();
  const [text, setText] = useState('');
  const tk = dateKey(todayDate());
  const items = state.items[tk] ?? [];

  const merged = [
    ...calendarEvents.map((e) => ({
      id: `cal_${e.id}`,
      time: e.start?.dateTime
        ? new Date(e.start.dateTime).toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'All day',
      title: e.summary,
      kind: 'cal' as const,
      done: false,
      areaId: '',
    })),
    ...items.map((i) => ({ ...i, kind: 'task' as const })),
  ].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    updateState((prev) => ({
      ...prev,
      items: {
        ...prev.items,
        [tk]: [
          ...(prev.items[tk] ?? []),
          {
            id: createId(),
            time: '',
            title: text.trim(),
            areaId: prev.lifeAreas[0]?.id ?? 'work',
            done: false,
          },
        ],
      },
    }));
    setText('');
  };

  const toggle = (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    const item = items.find((i) => i.id === id);
    updateState((prev) => ({
      ...prev,
      items: {
        ...prev.items,
        [tk]: (prev.items[tk] ?? []).map((i) =>
          i.id === id ? { ...i, done: !i.done } : i
        ),
      },
    }));
    if (item && !item.done) {
      emitXp(e.currentTarget, '+10 XP', areaMap[item.areaId]?.color);
    }
  };

  return (
    <div className="bento-card flex h-full flex-col justify-between p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
            Today&apos;s plan
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            {items.filter((i) => i.done).length} of {items.length} tasks done
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveView('today')}
          className="text-[12.5px] text-[var(--mute)] hover:text-[var(--ink)]"
        >
          Full day
        </button>
      </div>

      <div className="flex-1 divide-y divide-[var(--line)] max-h-[210px] overflow-y-auto pr-1">
        {merged.length === 0 ? (
          <p className="py-5 text-[13.5px] text-[var(--mute)]">
            A clear day ahead. Add the one thing that would make today feel complete.
          </p>
        ) : (
          merged.slice(0, 6).map((item) => {
            const area = areaMap[item.areaId];
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 py-2.5 text-[14px]"
              >
                {item.kind === 'cal' ? (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[var(--gold)]/50 text-[10px] text-[var(--gold)]">
                    C
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => toggle(item.id, e)}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                      item.done
                        ? 'border-[var(--gold)] bg-[var(--gold)] text-[#1a1410]'
                        : 'border-[var(--gold)]/70'
                    }`}
                    aria-label="Toggle done"
                  >
                    {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                  </button>
                )}
                <span className="w-12 shrink-0 text-[12px] tabular-nums text-[var(--mute)]">
                  {item.time || '—'}
                </span>
                <span
                  className={`min-w-0 flex-1 truncate ${
                    item.done
                      ? 'text-[var(--mute)] line-through'
                      : 'text-[var(--ink)]'
                  }`}
                >
                  {item.title}
                </span>
                {item.kind === 'cal' ? (
                  <span className="shrink-0 rounded-full border border-[var(--gold)]/40 px-2 py-0.5 text-[10.5px] text-[var(--gold)]">
                    Calendar
                  </span>
                ) : (
                  area && (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: area.color }}
                      title={area.name}
                    />
                  )
                )}
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={add} className="mt-3 flex gap-2">
        <input
          className="input-field flex-1 py-2 text-[14px]"
          placeholder="Add to today…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          type="submit"
          className="pg-btn flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl"
          aria-label="Add task"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
