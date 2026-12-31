'use client';

import React, { useRef, useState } from 'react';
import { usePlanner } from '@/context/PlannerContext';
import { DOW_SHORT, dateKey, lastNDays, todayDate } from '@/lib/dates';

export function SleepDialWidget() {
  const { state, updateState } = usePlanner();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const isLight = state.theme === 'light';

  const tk = dateKey(todayDate());
  const hrs = state.sleep[tk] ?? 7;

  const cx = 130;
  const cy = 122;
  const r = 92;
  const clamped = Math.min(12, Math.max(4, hrs));
  const angle = Math.PI - ((clamped - 4) / 8) * Math.PI;
  const px = cx + r * Math.cos(angle);
  const py = cy - r * Math.sin(angle);

  const formatHrs = (v: number) => {
    const h = Math.floor(v);
    const m = Math.round((v - h) * 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const setFromPointer = (clientX: number, clientY: number) => {
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 260;
    const y = ((clientY - rect.top) / rect.height) * 140;
    let a = Math.atan2(cy - y, x - cx);
    if (a < 0) a = x < cx ? Math.PI : 0;
    const nextHrs = Math.round((4 + ((Math.PI - a) / Math.PI) * 8) * 4) / 4;
    updateState((prev) => ({
      ...prev,
      sleep: { ...prev.sleep, [tk]: nextHrs },
    }));
  };

  const last7 = lastNDays(7);

  return (
    <div
      className="bento-card flex h-full flex-col justify-between p-5 text-[var(--ink)]"
      style={{
        background: isLight
          ? 'linear-gradient(160deg, color-mix(in srgb, var(--a1) 52%, var(--card)), var(--card))'
          : 'linear-gradient(160deg, color-mix(in srgb, var(--p2) 60%, var(--card-solid)), color-mix(in srgb, var(--deep) 88%, var(--card-solid)))',
      }}
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
            Sleep
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            {hrs >= 7.5
              ? 'Well rested'
              : `${(8 - hrs).toFixed(2).replace(/\.?0+$/, '')}h short of 8h`}
          </p>
        </div>
        <span className="text-[12px] text-[var(--gold)]">Drag the moon</span>
      </div>

      {/* Draggable Moon Dial */}
      <div className="flex justify-center py-2">
        <svg
          ref={svgRef}
          viewBox="0 0 260 140"
          className="w-full max-w-[300px] touch-none select-none cursor-grab active:cursor-grabbing outline-none"
          tabIndex={0}
          role="slider"
          aria-label="Hours slept last night"
          aria-valuemin={4}
          aria-valuemax={12}
          aria-valuenow={hrs}
          onPointerDown={(e) => {
            setDragging(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            setFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (dragging) setFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => setDragging(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
              e.preventDefault();
              updateState((prev) => ({
                ...prev,
                sleep: { ...prev.sleep, [tk]: Math.min(12, hrs + 0.25) },
              }));
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
              e.preventDefault();
              updateState((prev) => ({
                ...prev,
                sleep: { ...prev.sleep, [tk]: Math.max(4, hrs - 0.25) },
              }));
            }
          }}
        >
          <defs>
            <linearGradient id="sleepArcGrad" x1="0" x2="1">
              <stop offset="0" stopColor="var(--p1)" />
              <stop offset="1" stopColor="var(--gold)" />
            </linearGradient>
            <radialGradient id="moonHalo">
              <stop
                offset="0"
                stopColor={isLight ? 'var(--p1)' : '#fff3d6'}
                stopOpacity={isLight ? '0.28' : '0.6'}
              />
              <stop
                offset="1"
                stopColor={isLight ? 'var(--p1)' : '#fff3d6'}
                stopOpacity="0"
              />
            </radialGradient>
            <mask id="sleepMoonCut">
              <rect width="260" height="140" fill="black" />
              <circle cx={px} cy={py} r="15" fill="white" />
              <circle cx={px + 5.5} cy={py - 3.5} r="12" fill="black" />
            </mask>
          </defs>

          {[
            [28, 26],
            [74, 16],
            [188, 18],
            [226, 40],
            [132, 12],
            [44, 72],
            [236, 82],
          ].map(([sx, sy], i) => (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={i % 2 === 0 ? 1.5 : 1}
              fill={isLight ? 'var(--accent)' : '#fff'}
              className="anim-twinkle"
              style={{
                opacity: isLight ? 0.5 : 0.85,
                animationDelay: `${i * 0.45}s`,
              }}
            />
          ))}

          <path
            d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="var(--line)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${px.toFixed(1)} ${py.toFixed(1)}`}
            fill="none"
            stroke="url(#sleepArcGrad)"
            strokeWidth="10"
            strokeLinecap="round"
          />

          <text
            x={cx}
            y={cy - 24}
            textAnchor="middle"
            className="font-serif-display"
            fontSize="36"
            fill="var(--ink)"
          >
            {formatHrs(hrs)}
          </text>
          <text
            x={cx}
            y={cy - 3}
            textAnchor="middle"
            fontSize="12"
            fill="var(--mute)"
          >
            last night
          </text>

          <circle cx={px} cy={py} r="28" fill="url(#moonHalo)" />
          <circle
            cx={px}
            cy={py}
            r="15"
            fill={isLight ? 'var(--p1)' : '#f7ebd2'}
            mask="url(#sleepMoonCut)"
          />
        </svg>
      </div>

      {/* 7-night capsule bars */}
      <div className="grid grid-cols-7 gap-2 pt-1">
        {last7.map((d) => {
          const dk = dateKey(d);
          const v = state.sleep[dk];
          const pct = v ? Math.max(12, Math.min(100, (v / 12) * 100)) : 8;
          return (
            <div key={dk} className="flex flex-col items-center gap-1.5">
              <div className="flex h-12 w-full items-end justify-center">
                <div
                  className="w-3 rounded-full transition-all duration-500"
                  style={{
                    height: `${pct}%`,
                    background: v
                      ? 'linear-gradient(180deg, var(--accent), var(--p1))'
                      : 'var(--line)',
                  }}
                  title={v ? `${formatHrs(v)}` : 'No sleep logged'}
                />
              </div>
              <span className="text-[11px] text-[var(--mute)]">
                {DOW_SHORT[(d.getDay() + 6) % 7][0]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
