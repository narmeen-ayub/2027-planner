'use client';

import React, { useEffect, useRef } from 'react';
import { usePlanner } from '@/context/PlannerContext';
import { addDays, dateKey, isHabitDone, mondayOf, todayDate } from '@/lib/dates';

export function ConsistencyHeatmap({ weeks = 38 }: { weeks?: number }) {
  const { state } = usePlanner();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const today = todayDate();
  const start = addDays(mondayOf(today), -(weeks - 1) * 7);
  const totalDays = weeks * 7;

  let activeDays = 0;
  const cells = Array.from({ length: totalDays }, (_, i) => {
    const d = addDays(start, i);
    const dk = dateKey(d);
    const future = d > today;
    const done = state.habits.filter((h) => isHabitDone(state, h, dk)).length;
    const ratio = state.habits.length > 0 ? done / state.habits.length : 0;
    const hasCheckin = Boolean(state.checkins[dk]);
    const intensity = ratio > 0 ? ratio : hasCheckin ? 0.28 : 0;
    if (!future && intensity > 0) activeDays++;
    return { d, dk, future, intensity, done };
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, []);

  return (
    <div className="bento-card flex h-full flex-col justify-between p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
            Consistency, last {weeks} weeks
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            {activeDays} active day{activeDays === 1 ? '' : 's'} logged
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-1 text-[11px] text-[var(--mute)]">
          <span>Less</span>
          {[0.12, 0.35, 0.65, 1].map((v) => (
            <span
              key={v}
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{
                background: `color-mix(in srgb, var(--accent-strong) ${Math.round(
                  v * 100
                )}%, var(--card2))`,
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <div ref={scrollRef} className="overflow-x-auto pb-1 no-scrollbar">
        <div
          className="grid gap-[4px] w-max"
          style={{
            gridTemplateRows: 'repeat(7, 13px)',
            gridAutoFlow: 'column',
            gridAutoColumns: '13px',
          }}
        >
          {cells.map((c) => (
            <div
              key={c.dk}
              title={
                c.future
                  ? c.dk
                  : `${c.d.toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                    })}: ${c.done} habit${c.done === 1 ? '' : 's'}`
              }
              className="rounded-[3.5px] transition-colors"
              style={{
                background: c.future
                  ? 'transparent'
                  : c.intensity > 0
                  ? `color-mix(in srgb, var(--accent-strong) ${Math.round(
                      28 + c.intensity * 72
                    )}%, var(--card2))`
                  : 'var(--card2)',
                border:
                  c.dk === dateKey(today)
                    ? '1.5px solid var(--gold)'
                    : undefined,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
