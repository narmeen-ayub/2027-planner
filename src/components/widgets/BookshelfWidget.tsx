'use client';

import React from 'react';
import { usePlanner } from '@/context/PlannerContext';
import { get2027Status } from '@/lib/dates';

export function BookshelfWidget({
  fullWidth = false,
  onSelectBook,
}: {
  fullWidth?: boolean;
  onSelectBook?: (bookId: string) => void;
}) {
  const { state, setActiveView } = usePlanner();
  const isLight = state.theme === 'light';
  const status = get2027Status();
  const books = state.books;

  const displayed = fullWidth ? books : books.slice(0, 8);

  return (
    <div className="bento-card flex h-full flex-col justify-between overflow-hidden p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
            {fullWidth ? 'Your bookshelf' : 'Library'}
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            {books.filter((b) => b.status === 'done').length} finished ·{' '}
            {books.filter((b) => b.status === 'reading').length} reading
          </p>
        </div>
        {!fullWidth && (
          <button
            type="button"
            onClick={() => setActiveView('library')}
            className="text-[12.5px] text-[var(--mute)] hover:text-[var(--ink)]"
          >
            Open
          </button>
        )}
      </div>

      {/* Illustrated Cozy Wooden Shelf with Candle, Plant, Flip Calendar & Peeking Black Cat */}
      <div
        className="relative rounded-2xl border border-[var(--line)] px-4 pt-5"
        style={{
          background: isLight
            ? 'linear-gradient(180deg, color-mix(in srgb, var(--a1) 34%, var(--card-solid)), color-mix(in srgb, var(--a2) 32%, var(--bg)))'
            : 'linear-gradient(180deg, color-mix(in srgb, var(--p2) 48%, var(--deep)), var(--deep2))',
        }}
      >
        <div className="flex items-end justify-between gap-2 pb-1">
          {/* Book spines */}
          <div className="flex flex-1 items-end gap-1.5 overflow-x-auto no-scrollbar min-h-[126px]">
            {displayed.length === 0 ? (
              <div className="flex items-end gap-1.5 pb-1 opacity-45">
                {['#5a2a42', '#384f7d', '#9c7a49', '#486a59'].map((col, i) => (
                  <div
                    key={i}
                    className="rounded-t-[4px] border-l border-white/15"
                    style={{
                      backgroundColor: col,
                      width: 24 + (i % 2) * 6,
                      height: 82 + (i * 11) % 30,
                    }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setActiveView('library')}
                  className={`ml-2 self-center text-[12.5px] underline underline-offset-4 ${
                    isLight
                      ? 'text-[var(--ink)] hover:text-[var(--accent)]'
                      : 'text-[#e8d9c5] hover:text-white'
                  }`}
                >
                  Add your first book
                </button>
              </div>
            ) : (
              displayed.map((b, i) => {
                const height = 86 + (b.title.length * 7 + i * 11) % 38;
                const width = Math.max(24, Math.min(40, Math.round((b.pages || 280) / 11)));
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() =>
                      onSelectBook ? onSelectBook(b.id) : setActiveView('library')
                    }
                    title={`${b.title} by ${b.author}`}
                    className={`flex shrink-0 items-center justify-center rounded-t-[4px] px-0.5 py-2 text-[10.5px] font-serif-display text-[#f7ede2] shadow-md transition-transform hover:-translate-y-2 ${
                      b.status === 'reading' ? 'ring-1 ring-[#e5c589]' : ''
                    } ${b.status === 'want' ? 'opacity-65' : ''}`}
                    style={{
                      backgroundColor: b.color,
                      height,
                      width,
                      writingMode: 'vertical-rl',
                      transform: 'rotate(180deg)',
                      boxShadow:
                        'inset -3px 0 0 rgba(0,0,0,0.22), inset 2px 0 0 rgba(255,255,255,0.12)',
                    }}
                  >
                    <span className="truncate max-h-[85%]">{b.title}</span>
                  </button>
                );
              })
            )}
          </div>

          {/* Right cozy props: flip countdown tile, candle, peeking black cat */}
          <div className="flex shrink-0 items-end gap-2.5">
            {/* Flip Calendar tile */}
            <div className="mb-1 hidden sm:flex h-14 w-12 flex-col items-center justify-center rounded-lg border border-white/15 bg-[#f4eadc] text-[#261a1e] shadow-md">
              <span className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#7a3a4a]">
                2027
              </span>
              <span className="font-serif-display text-xl leading-none">
                {status.phase === 'before' ? status.daysLeft : status.dayOfYear}
              </span>
              <span className="text-[8px] text-[#7d6e66]">
                {status.phase === 'before' ? 'days' : 'day'}
              </span>
            </div>

            {/* Candle SVG */}
            <svg viewBox="0 0 34 64" className="h-14 w-8" aria-hidden="true">
              <ellipse cx="17" cy="18" rx="14" ry="18" fill="#ffc46b" opacity="0.22" />
              <path
                d="M17 6 Q11 16 17 22 Q23 16 17 6 Z"
                fill="#ffda82"
                className="anim-candle"
              />
              <rect x="16" y="21" width="2" height="5" fill="#2b1e1f" />
              <rect x="8" y="26" width="18" height="36" rx="3" fill="#f3e6d6" />
              <rect x="19" y="26" width="7" height="36" rx="2" fill="#d9c6b0" />
            </svg>

            {/* Peeking black cat */}
            <svg viewBox="0 0 48 44" className="h-11 w-12" aria-hidden="true">
              <path d="M10 18 L14 4 L22 14 Z" fill="#17141f" />
              <path d="M38 18 L34 4 L26 14 Z" fill="#17141f" />
              <ellipse cx="24" cy="28" rx="17" ry="16" fill="#17141f" />
              <g className="anim-cat-eye">
                <circle cx="18" cy="26" r="2.7" fill="#f2d68a" />
                <circle cx="30" cy="26" r="2.7" fill="#f2d68a" />
                <ellipse cx="18" cy="26" rx="1" ry="2.1" fill="#12101a" />
                <ellipse cx="30" cy="26" rx="1" ry="2.1" fill="#12101a" />
              </g>
              <path d="M22.5 31 L24 33 L25.5 31 Z" fill="#c98998" />
            </svg>
          </div>
        </div>

        {/* Wooden shelf plank */}
        <div
          className="mx-[-16px] h-3.5 border-t border-[#c4976b]/55"
          style={{
            background: 'linear-gradient(180deg, #9c724b, #5c3e28)',
          }}
        />
      </div>
    </div>
  );
}
