'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePlanner } from '@/context/PlannerContext';
import { PRINTED_SPINE_STYLES } from '@/lib/defaults';
import { get2027Status } from '@/lib/dates';
import type { Book } from '@/types/planner';

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

function shortAuthorSurname(author?: string): string {
  const cleaned = (author || '').split(',')[0]?.trim();
  if (!cleaned) return '';
  const parts = cleaned.split(/\s+/);
  return parts[parts.length - 1] || cleaned;
}

function ShelfBook({
  book,
  idx,
  onClick,
}: {
  book: Book;
  idx: number;
  onClick: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [previewPos, setPreviewPos] = useState<{ left: number; bottom: number } | null>(null);
  const [mounted, setMounted] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setImgError(false);
  }, [book.coverUrl]);

  const seed = hashStr(book.id || book.title || String(idx));
  const style = PRINTED_SPINE_STYLES[(seed + idx) % PRINTED_SPINE_STYLES.length];
  const height = 114 + ((seed * 3 + idx * 13) % 24);
  const width = Math.max(30, Math.min(42, Math.round((book.pages || 280) / 9)));
  const surname = shortAuthorSurname(book.author);
  const titleFontClass =
    idx % 3 === 0
      ? 'font-serif-display font-medium tracking-[0.02em]'
      : idx % 3 === 1
      ? 'font-sans font-bold tracking-[0.05em] uppercase text-[9.5px]'
      : 'font-serif-display italic font-medium tracking-[0.015em]';

  const label = `${book.title}${book.author ? ` by ${book.author}` : ''}`;

  const showPreview = () => {
    const el = btnRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const cardW = 232;
      const shelfRect = el.closest('[data-shelf-bounds]')?.getBoundingClientRect();
      const minLeft = shelfRect ? shelfRect.left : 10;
      const maxLeft = shelfRect
        ? shelfRect.right - cardW
        : window.innerWidth - cardW - 10;
      const aligned = rect.left + rect.width / 2 - cardW / 2;
      const left = Math.max(minLeft, Math.min(maxLeft, aligned));
      const bottom = window.innerHeight - rect.top + 12;
      setPreviewPos({ left, bottom });
    }
    setHovered(true);
  };

  const hidePreview = () => setHovered(false);

  const statusText =
    book.status === 'done'
      ? 'Finished'
      : book.status === 'reading'
      ? `Page ${book.currentPage} of ${book.pages}`
      : 'Next on the pile';

  return (
    <div
      className="relative shrink-0 transition-transform duration-200 hover:-translate-y-2.5"
      style={{ width, height }}
    >
      {/* Theme-matched bookmark ribbon peeking on top of currently reading books */}
      {book.status === 'reading' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 left-1/2 z-20 h-3.5 w-2 -translate-x-1/2 rounded-t-[2px] shadow-sm"
          style={{
            background: 'linear-gradient(180deg, var(--gold-btn-1), var(--gold))',
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
          }}
        />
      )}

      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          hidePreview();
          onClick();
        }}
        onMouseEnter={showPreview}
        onMouseLeave={hidePreview}
        onFocus={showPreview}
        onBlur={hidePreview}
        title={label}
        aria-label={label}
        className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-t-[3px] py-2 shadow-md ${
          book.status === 'reading' ? 'ring-1 ring-[var(--gold)]/85' : ''
        } ${book.status === 'want' ? 'opacity-90 hover:opacity-100' : ''}`}
        style={{
          backgroundColor: style.bg,
          color: style.ink,
          boxShadow: '2px 4px 10px rgba(0,0,0,0.32)',
        }}
      >
        {/* Optional cream center band (like classic printed paperbacks) */}
        {style.band && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[26%] bottom-[22%]"
            style={{ backgroundColor: style.band }}
          />
        )}

        {/* Subtle 3D paper spine rounding & matte edge shading */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 14%, transparent 45%, rgba(0,0,0,0.16) 90%, rgba(0,0,0,0.28) 100%)',
          }}
        />

        {/* Author surname at top (reads top-to-bottom like a real printed spine) */}
        <span
          className="relative z-10 max-h-[24%] truncate text-[8px] font-medium uppercase tracking-[0.08em] opacity-85"
          style={{
            writingMode: 'vertical-rl',
            color: style.band ? style.ink : style.accent,
          }}
        >
          {surname}
        </span>

        {/* Crisp readable title running top-to-bottom down the spine */}
        <span
          className={`relative z-10 block max-h-[60%] overflow-hidden text-ellipsis whitespace-nowrap text-[10.5px] leading-none ${titleFontClass}`}
          style={{
            writingMode: 'vertical-rl',
            color: style.band ? '#1f232c' : style.ink,
          }}
        >
          {book.title}
        </span>

        {/* Tiny minimal colophon / library sticker mark at foot */}
        <span
          aria-hidden="true"
          className="relative z-10 flex flex-col items-center gap-[2px]"
        >
          <span
            className="h-[1.5px] w-3 rounded-full opacity-75"
            style={{ backgroundColor: style.accent }}
          />
          <span
            className="h-[4px] w-[4px] rotate-45 rounded-[1px] opacity-80"
            style={{ backgroundColor: style.accent }}
          />
        </span>
      </button>

      {/* Floating real front-cover preview card on hover */}
      {mounted &&
        hovered &&
        previewPos &&
        createPortal(
          <div
            role="tooltip"
            className="pointer-events-none fixed z-[90] flex w-[232px] items-center gap-3 rounded-2xl border p-2.5 shadow-2xl"
            style={{
              left: previewPos.left,
              bottom: previewPos.bottom,
              background: 'color-mix(in srgb, var(--card-solid) 94%, transparent)',
              backdropFilter: 'blur(20px) saturate(150%)',
              WebkitBackdropFilter: 'blur(20px) saturate(150%)',
              borderColor: 'var(--glass-b)',
              boxShadow: 'inset 0 1px 0 var(--hi), 0 18px 38px -14px var(--shadow)',
            }}
          >
            {book.coverUrl && !imgError ? (
              <img
                src={book.coverUrl}
                alt={book.title}
                onError={() => setImgError(true)}
                className="h-16 w-11 shrink-0 rounded-[4px] border border-white/15 object-cover shadow-md"
              />
            ) : (
              <span
                className="flex h-16 w-11 shrink-0 items-center justify-center rounded-[4px] border border-white/15 font-serif-display text-xs"
                style={{ backgroundColor: style.bg, color: style.ink }}
              >
                {book.title.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="font-serif-display truncate text-[14.5px] leading-tight text-[var(--ink)]">
                {book.title}
              </div>
              {book.author && (
                <div className="mt-0.5 truncate text-[11.5px] text-[var(--mute)]">
                  {book.author}
                </div>
              )}
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                <span className="font-medium text-[var(--gold)]">{statusText}</span>
                {book.genre && (
                  <span className="rounded-full border border-[var(--line)] bg-[var(--card2)] px-1.5 py-0.2 text-[var(--mute)]">
                    {book.genre}
                  </span>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export function BookshelfWidget({
  fullWidth = false,
  onSelectBook,
  booksOverride,
}: {
  fullWidth?: boolean;
  onSelectBook?: (bookId: string) => void;
  booksOverride?: Book[];
}) {
  const { state, setActiveView } = usePlanner();
  const isLight = state.theme === 'light';
  const status = get2027Status();
  const books = booksOverride ?? state.books;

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

      {/* Illustrated Cozy Wooden Shelf with Candle, Flip Calendar & Peeking Black Cat */}
      <div
        data-shelf-bounds="true"
        className="relative rounded-2xl border border-[var(--line)] px-4 pt-3"
        style={{
          background: isLight
            ? 'linear-gradient(180deg, color-mix(in srgb, var(--a1) 34%, var(--card-solid)), color-mix(in srgb, var(--a2) 32%, var(--bg)))'
            : 'linear-gradient(180deg, color-mix(in srgb, var(--p2) 48%, var(--deep)), var(--deep2))',
        }}
      >
        <div className="flex items-end justify-between gap-2 pb-0.5">
          {/* Clean matte printed-book spines standing neatly side-by-side */}
          <div
            className={`flex flex-1 items-end gap-1.5 min-h-[148px] pt-4 pb-0.5 px-0.5 ${
              fullWidth ? 'overflow-x-auto custom-scrollbar' : 'overflow-x-auto no-scrollbar'
            }`}
          >
            {displayed.length === 0 ? (
              <div className="flex items-end gap-1.5 pb-1 opacity-75">
                {PRINTED_SPINE_STYLES.slice(0, 5).map((st, i) => (
                  <div
                    key={i}
                    className="relative flex flex-col items-center justify-between overflow-hidden rounded-t-[3px] py-2"
                    style={{
                      backgroundColor: st.bg,
                      width: 24 + (i % 2) * 5,
                      height: 88 + ((i * 11) % 30),
                      boxShadow: 'inset 2px 0 0 rgba(255,255,255,0.2), inset -2px 0 0 rgba(0,0,0,0.2)',
                    }}
                  >
                    <span className="h-[1.5px] w-3 rounded-full opacity-70" style={{ backgroundColor: st.accent }} />
                    <span className="h-7 w-[1.5px] rounded-full opacity-55" style={{ backgroundColor: st.ink }} />
                    <span className="h-1.5 w-1.5 rotate-45 opacity-75" style={{ backgroundColor: st.accent }} />
                  </div>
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
              displayed.map((b, i) => (
                <ShelfBook
                  key={b.id}
                  book={b}
                  idx={i}
                  onClick={() =>
                    onSelectBook ? onSelectBook(b.id) : setActiveView('library')
                  }
                />
              ))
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
