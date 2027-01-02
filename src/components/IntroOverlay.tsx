'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePlanner } from '@/context/PlannerContext';

const RESUME_AFTER_MS = 2 * 60 * 1000;
const WORDS = ['Visions', 'Goals', 'Habits', 'Wealth', 'Rituals', 'Journal'];
const RINGS = [
  { rot: -20, rx: 335, ry: 92, rd: 0.2, od: 4.2 },
  { rot: 7, rx: 300, ry: 72, rd: 0.42, od: 5.1 },
  { rot: 30, rx: 262, ry: 96, rd: 0.64, od: 6.0 },
];
const CAPTION = 'A new year, beautifully planned';

export function IntroOverlay() {
  const { introReplayKey } = usePlanner();
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [runId, setRunId] = useState(0);
  const exitingRef = useRef(false);
  const hiddenAtRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      setVisible(false);
      setExiting(false);
      exitingRef.current = false;
    }, 950);
  }, []);

  // Play on every app open / page load (respecting prefers-reduced-motion)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    exitingRef.current = false;
    setExiting(false);
    setVisible(true);
  }, []);

  // Replay when resuming installed phone PWA / tab after being away 2+ minutes
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        return;
      }
      if (
        document.visibilityState === 'visible' &&
        hiddenAtRef.current !== null &&
        Date.now() - hiddenAtRef.current >= RESUME_AFTER_MS
      ) {
        hiddenAtRef.current = null;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced) return;
        exitingRef.current = false;
        setExiting(false);
        setRunId((r) => r + 1);
        setVisible(true);
      } else {
        hiddenAtRef.current = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Replay whenever requested from Settings
  useEffect(() => {
    if (introReplayKey === 0) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    exitingRef.current = false;
    setExiting(false);
    setRunId((r) => r + 1);
    setVisible(true);
  }, [introReplayKey]);

  // Auto-dismiss after ~6.8s and support Escape
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(dismiss, 6800);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dismiss();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [visible, runId, dismiss]);

  // Deterministic sparkle & floating pearl positions (stable per run)
  const sparkles = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => {
        const ang = (i / 26) * Math.PI * 2 + (i % 3) * 0.14;
        const dist = 125 + ((i * 37) % 210);
        return {
          s: 3.5 + ((i * 19) % 7),
          dx: Math.round(Math.cos(ang) * dist),
          dy: Math.round(Math.sin(ang) * dist),
        };
      }),
    []
  );

  const floatingPearls = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: `${((i * 17.3) % 96 + 2).toFixed(1)}%`,
        s: `${(4.5 + ((i * 2.1) % 6.5)).toFixed(1)}px`,
        dur: `${(9 + ((i * 1.7) % 7)).toFixed(1)}s`,
        delay: `${(-((i * 2.3) % 9)).toFixed(1)}s`,
        dx: `${(((i % 5) - 2) * 28).toFixed(0)}px`,
      })),
    []
  );

  if (!visible) return null;

  return (
    <div
      key={runId}
      role="dialog"
      aria-label="2027 Planner opening"
      onClick={dismiss}
      className={`intro-overlay ${exiting ? 'out' : ''}`}
      style={{ ['--ow' as string]: 'min(94vw, 900px)' }}
    >
      {/* Ambient aura blobs */}
      <div
        className="intro-aur"
        style={{
          left: '-25vmax',
          top: '-30vmax',
          background: 'radial-gradient(circle, var(--a1) 0, transparent 62%)',
        }}
      />
      <div
        className="intro-aur"
        style={{
          right: '-28vmax',
          top: '-10vmax',
          animationDuration: '11s',
          background: 'radial-gradient(circle, var(--a2) 0, transparent 62%)',
        }}
      />
      <div
        className="intro-aur"
        style={{
          left: '10vmax',
          bottom: '-40vmax',
          animationDuration: '13s',
          background: 'radial-gradient(circle, var(--a3) 0, transparent 62%)',
        }}
      />

      {/* Rotating subtle rays */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[150vmax] w-[150vmax] -ml-[75vmax] -mt-[75vmax] opacity-0"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(217,189,143,0.14) 0deg 4deg, transparent 4deg 15deg)',
          WebkitMask: 'radial-gradient(circle, #000 0, transparent 40%)',
          mask: 'radial-gradient(circle, #000 0, transparent 40%)',
          animation: 'introRays 14s linear infinite, introFadeIn 2s ease 0.4s forwards',
        }}
      />

      {/* Breathing center core */}
      <div
        className="pointer-events-none absolute left-1/2 top-[46%] aspect-square rounded-full opacity-0"
        style={{
          width: 'min(54vmin, 380px)',
          marginLeft: 'calc(min(54vmin, 380px) / -2)',
          marginTop: 'calc(min(54vmin, 380px) / -2)',
          background:
            'radial-gradient(circle, rgba(255,250,242,0.85) 0, rgba(217,182,122,0.45) 28%, rgba(140,95,120,0.22) 52%, transparent 72%)',
          animation: 'introFadeIn 1.4s ease 0.2s forwards, introBreathe 3.2s ease-in-out infinite alternate',
        }}
      />

      {/* Expanding ring flash */}
      <div
        className="pointer-events-none absolute left-1/2 top-[46%] h-[200px] w-[200px] -ml-[100px] -mt-[100px] rounded-full border-2 border-[#fff0d2]/90 opacity-0"
        style={{ animation: 'introFlash 1.4s ease-out 3.5s forwards' }}
      />

      {/* Burst sparkles */}
      {sparkles.map((sp, i) => (
        <i
          key={i}
          className="pointer-events-none absolute left-1/2 top-[46%] rounded-full opacity-0"
          style={
            {
              width: `${sp.s}px`,
              height: `${sp.s}px`,
              margin: `${-sp.s / 2}px`,
              background: 'radial-gradient(circle at 35% 30%, #fff, var(--accent) 55%, var(--gold))',
              ['--dx']: `${sp.dx}px`,
              ['--dy']: `${sp.dy}px`,
              animation: 'introSparkBurst 1.8s cubic-bezier(0.1, 0.7, 0.2, 1) 3.55s forwards',
            } as React.CSSProperties
          }
        />
      ))}

      {/* Rising ambient pearls */}
      {floatingPearls.map((pf, i) => (
        <i
          key={i}
          className="pointer-events-none absolute -bottom-5 rounded-full opacity-65"
          style={
            {
              left: pf.left,
              width: pf.s,
              height: pf.s,
              background: 'radial-gradient(circle at 35% 30%, #fff, #efe3d8 60%, #c9b4a4)',
              ['--dx']: pf.dx,
              animation: `introPearlFloat ${pf.dur} linear ${pf.delay} infinite`,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Orbital rings + 40-pearl circular halo */}
      <svg
        viewBox="-400 -300 800 600"
        className="pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 overflow-visible"
        style={{ width: 'var(--ow)', aspectRatio: '4/3' }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ogold" x1="0" x2="1">
            <stop offset="0" stopColor="var(--gold-btn-1)" stopOpacity="0.22" />
            <stop offset="0.5" stopColor="var(--gold)" />
            <stop offset="1" stopColor="var(--gold-btn-1)" stopOpacity="0.22" />
          </linearGradient>
          <radialGradient id="opp" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.6" stopColor="#f1e7dd" />
            <stop offset="1" stopColor="#c9b4a4" />
          </radialGradient>
        </defs>

        {RINGS.map((ring, i) => {
          const d = `M${-ring.rx} 0 A${ring.rx} ${ring.ry} 0 1 1 ${ring.rx} 0 A${ring.rx} ${ring.ry} 0 1 1 ${-ring.rx} 0`;
          return (
            <g
              key={i}
              className="intro-ring"
              style={{ ['--rot' as string]: `${ring.rot}deg` }}
            >
              <path
                pathLength="1"
                d={d}
                style={{ ['--rd' as string]: `${ring.rd}s` }}
              />
              <circle
                r="6"
                fill="url(#opp)"
                style={
                  {
                    ['--rd']: `${ring.rd}s`,
                    ['--od']: `${ring.od}s`,
                    offsetPath: `path('${d}')`,
                    offsetRotate: '0deg',
                  } as React.CSSProperties
                }
              />
            </g>
          );
        })}

        <g className="intro-halo">
          <circle className="intro-hl" r="150" pathLength="1" />
          {Array.from({ length: 40 }, (_, k) => {
            const ang = -Math.PI / 2 + (k / 40) * Math.PI * 2;
            return (
              <circle
                key={k}
                cx={(150 * Math.cos(ang)).toFixed(1)}
                cy={(150 * Math.sin(ang)).toFixed(1)}
                r={k % 5 === 0 ? 7 : 5.2}
                fill="url(#opp)"
                style={{ ['--hd' as string]: `${(3.3 + k * 0.028).toFixed(2)}s` }}
              />
            );
          })}
        </g>
      </svg>

      {/* Sequential words */}
      <div className="pointer-events-none absolute left-0 right-0 top-[46%] h-0">
        {WORDS.map((w, i) => (
          <span
            key={w}
            className="font-serif-display absolute left-0 right-0 top-0 -mt-[0.5em] text-center leading-none text-[var(--ink)] opacity-0"
            style={{
              fontSize: 'calc(var(--ow) * 0.075)',
              animation: `introWordSeq 0.5s cubic-bezier(0.3, 0.7, 0.3, 1) ${(0.4 + i * 0.5).toFixed(2)}s both`,
            }}
          >
            {w}
          </span>
        ))}
      </div>

      {/* Shimmering 2027 PLANNER centerpiece */}
      <div className="pointer-events-none absolute left-0 right-0 top-[46%] -translate-y-1/2 text-center">
        <b
          className="font-serif-display intro-gold-title block leading-none"
          style={{ fontSize: 'calc(var(--ow) * 0.1)' }}
        >
          2027
        </b>
        <span
          className="mt-2 block pl-[0.46em] uppercase tracking-[0.46em] text-[var(--gold)] opacity-0"
          style={{
            fontSize: 'max(11px, calc(var(--ow) * 0.014))',
            animation: 'introFadeIn 0.9s ease 4.25s forwards',
          }}
        >
          Planner
        </span>
      </div>

      {/* Letter-by-letter caption */}
      <div
        className="font-serif-display pointer-events-none absolute left-0 right-0 text-center text-[var(--ink)] opacity-90"
        style={{
          top: 'calc(46% + var(--ow) * 0.195 + 24px)',
          fontSize: 'clamp(19px, 3vmin, 27px)',
        }}
      >
        {[...CAPTION].map((ch, i) => (
          <i
            key={i}
            className="inline-block not-italic opacity-0"
            style={{
              transform: 'translateY(10px)',
              animation: `introLetterIn 0.65s ease ${(4.55 + i * 0.03).toFixed(2)}s forwards`,
            }}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </i>
        ))}
      </div>

      {/* Expanding gold hairline */}
      <span
        className="pointer-events-none absolute left-1/2 block h-px w-0 -translate-x-1/2"
        style={{
          top: 'calc(46% + var(--ow) * 0.195 + 70px)',
          background: 'linear-gradient(90deg, transparent, var(--gold), transparent)',
          animation: 'introLineExpand 1.2s ease 5.05s forwards',
        }}
      />

      {/* Tap hint */}
      <small
        className="pointer-events-none absolute bottom-8 left-0 right-0 text-center text-[14px] text-[var(--mute)] opacity-0"
        style={{ animation: 'introFadeIn 0.9s ease 1.1s forwards' }}
      >
        Tap anywhere to enter
      </small>
    </div>
  );
}
