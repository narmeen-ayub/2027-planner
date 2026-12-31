'use client';

import React from 'react';
import { usePlanner } from '@/context/PlannerContext';

export function LifeBalanceWidget() {
  const { state, setActiveView } = usePlanner();
  const areas = state.lifeAreas;
  const avgPct = areas.length
    ? Math.round(
        (areas.reduce((sum, a) => sum + (state.rates[a.id] ?? 5), 0) /
          (areas.length * 10)) *
          100
      )
    : 0;

  return (
    <div className="bento-card flex h-full flex-col justify-between p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
            Life balance
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            How fulfilled you feel
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveView('goals')}
          className="text-[12.5px] text-[var(--mute)] hover:text-[var(--ink)]"
        >
          Adjust
        </button>
      </div>

      <div className="grid grid-cols-[150px_1fr] items-center gap-4">
        <svg viewBox="0 0 160 160" className="h-[146px] w-[146px] mx-auto">
          {areas.slice(0, 6).map((a, i) => {
            const radius = 68 - i * 9.5;
            const len = 2 * Math.PI * radius;
            const val = Math.max(0.03, Math.min(1, (state.rates[a.id] ?? 5) / 10));
            return (
              <g key={a.id}>
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="var(--line)"
                  strokeWidth="6.5"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={a.color}
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={`${(len * val).toFixed(1)} ${len.toFixed(1)}`}
                  transform="rotate(-90 80 80)"
                  style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(0.2, 0.8, 0.2, 1)' }}
                />
              </g>
            );
          })}
          <text
            x="80"
            y="87"
            textAnchor="middle"
            className="font-serif-display"
            fontSize="24"
            fill="var(--ink)"
          >
            {avgPct}%
          </text>
        </svg>

        <div className="space-y-2 min-w-0">
          {areas.map((a) => {
            const pct = Math.round(((state.rates[a.id] ?? 5) / 10) * 100);
            return (
              <div key={a.id} className="flex items-center justify-between gap-2 text-[13.5px]">
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: a.color }}
                  />
                  <span className="truncate text-[var(--ink)]">{a.name}</span>
                </span>
                <span className="tabular-nums text-[var(--mute)]">{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
