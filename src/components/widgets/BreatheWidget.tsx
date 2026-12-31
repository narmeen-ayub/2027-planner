'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePlanner } from '@/context/PlannerContext';
import { dateKey, todayDate } from '@/lib/dates';
import { SoundscapeBar } from './SoundscapeBar';

const DURATIONS = [1, 3, 5, 10];
const PHASES: { label: string; scale: number; sec: number }[] = [
  { label: 'Breathe in', scale: 1.18, sec: 4 },
  { label: 'Hold', scale: 1.18, sec: 4 },
  { label: 'Breathe out', scale: 0.82, sec: 6 },
];

export function BreatheWidget() {
  const { updateState, emitXp, toast } = usePlanner();
  const [mins, setMins] = useState(1);
  const [active, setActive] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secsLeft, setSecsLeft] = useState(60);
  const orbRef = useRef<HTMLButtonElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endRef = useRef<number>(0);

  const stop = (completed = false) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActive(false);
    setPhaseIdx(0);
    setSecsLeft(mins * 60);
    if (completed) {
      const tk = dateKey(todayDate());
      updateState((prev) => ({
        ...prev,
        calm: { ...prev.calm, [tk]: (prev.calm[tk] ?? 0) + 1 },
      }));
      emitXp(orbRef.current, '+10 XP · Calm', '#b5d6dc');
      toast('Well breathed.');
    }
  };

  const runStep = (idx: number) => {
    if (Date.now() >= endRef.current) {
      stop(true);
      return;
    }
    setPhaseIdx(idx % 3);
    const dur = PHASES[idx % 3].sec * 1000;
    timerRef.current = setTimeout(() => runStep(idx + 1), dur);
  };

  const toggle = () => {
    if (active) {
      stop(false);
      return;
    }
    setActive(true);
    setSecsLeft(mins * 60);
    endRef.current = Date.now() + mins * 60 * 1000;
    runStep(0);
  };

  useEffect(() => {
    if (!active) return;
    const iv = setInterval(() => {
      setSecsLeft(Math.max(0, Math.ceil((endRef.current - Date.now()) / 1000)));
    }, 300);
    return () => clearInterval(iv);
  }, [active]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const curPhase = PHASES[phaseIdx];
  const mm = Math.floor(secsLeft / 60);
  const ss = String(secsLeft % 60).padStart(2, '0');

  return (
    <div className="bento-card flex h-full flex-col justify-between p-5">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
            Breathe
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            A minute is enough
          </p>
        </div>
        <span className="font-mono text-[12.5px] tabular-nums text-[var(--mute)]">
          {active ? `${mm}:${ss}` : `${mins}:00`}
        </span>
      </div>

      {/* Scalloped translucent glass flower orb */}
      <div className="my-4 flex items-center justify-center">
        <div className={`relative flex h-36 w-36 items-center justify-center ${active ? 'orb-ripple' : ''}`}>
          <button
            ref={orbRef}
            type="button"
            onClick={toggle}
            className="relative flex h-28 w-28 items-center justify-center rounded-full focus:outline-none"
            style={{
              transform: `scale(${active ? curPhase.scale : 0.94})`,
              transition: `transform ${active ? curPhase.sec : 0.8}s ease-in-out`,
            }}
            aria-label={active ? 'Stop breathing session' : 'Begin breathing session'}
          >
            <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full">
              <defs>
                <radialGradient id="orbGrad" cx="0.35" cy="0.3" r="0.72">
                  <stop offset="0" stopColor="var(--gold)" stopOpacity="0.6" />
                  <stop offset="0.55" stopColor="var(--accent)" stopOpacity="0.58" />
                  <stop offset="1" stopColor="var(--p1)" stopOpacity="0.48" />
                </radialGradient>
              </defs>
              {/* Scalloped flower petals */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((ang) => (
                <circle
                  key={ang}
                  cx="60"
                  cy="34"
                  r="24"
                  fill="url(#orbGrad)"
                  opacity="0.48"
                  transform={`rotate(${ang} 60 60)`}
                />
              ))}
              <circle
                cx="60"
                cy="60"
                r="34"
                fill="url(#orbGrad)"
                stroke="var(--glass-b)"
                strokeWidth="1.2"
              />
              <circle
                cx="60"
                cy="60"
                r="26"
                fill="var(--card-solid)"
                fillOpacity="0.45"
              />
            </svg>
            <span className="relative z-10 font-serif-display text-[17px] text-[var(--ink)]">
              {active ? curPhase.label : 'Begin'}
            </span>
          </button>
        </div>
      </div>

      {/* Duration chips */}
      <div className="space-y-3">
        <div className="flex items-center justify-center gap-2">
          {DURATIONS.map((m) => (
            <button
              key={m}
              type="button"
              disabled={active}
              onClick={() => {
                setMins(m);
                setSecsLeft(m * 60);
              }}
              className={`rounded-full px-3.5 py-1.5 text-[12.5px] transition-all disabled:opacity-50 ${
                mins === m ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
              }`}
            >
              {m} min
            </button>
          ))}
        </div>
        <SoundscapeBar />
      </div>
    </div>
  );
}
