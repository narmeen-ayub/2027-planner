'use client';

import React, { useState } from 'react';
import { Plus, Star, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { BOOK_SPINE_COLORS, createId } from '@/lib/defaults';
import { dateKey, todayDate } from '@/lib/dates';
import type { Book } from '@/types/planner';
import { BookshelfWidget } from '../widgets/BookshelfWidget';

export function LibraryView() {
  const { state, updateState, emitXp, toast } = usePlanner();
  const [editing, setEditing] = useState<Book | 'new' | null>(null);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState(280);
  const [currentPage, setCurrentPage] = useState(0);
  const [status, setStatus] = useState<Book['status']>('reading');
  const [rating, setRating] = useState(0);

  const openModal = (b: Book | 'new') => {
    if (b === 'new') {
      setTitle('');
      setAuthor('');
      setPages(280);
      setCurrentPage(0);
      setStatus('reading');
      setRating(0);
    } else {
      setTitle(b.title);
      setAuthor(b.author);
      setPages(b.pages);
      setCurrentPage(b.currentPage);
      setStatus(b.status);
      setRating(b.rating);
    }
    setEditing(b);
  };

  const saveBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const pg = Math.max(1, Number(pages) || 280);
    const cur = status === 'done' ? pg : Math.min(pg, Math.max(0, Number(currentPage) || 0));
    if (editing === 'new') {
      updateState((prev) => ({
        ...prev,
        books: [
          ...prev.books,
          {
            id: createId(),
            title: title.trim(),
            author: author.trim(),
            pages: pg,
            currentPage: cur,
            status,
            rating,
            color: BOOK_SPINE_COLORS[prev.books.length % BOOK_SPINE_COLORS.length],
            finishedAt: status === 'done' ? dateKey(todayDate()) : undefined,
          },
        ],
      }));
    } else if (editing) {
      updateState((prev) => ({
        ...prev,
        books: prev.books.map((b) =>
          b.id === editing.id
            ? {
                ...b,
                title: title.trim(),
                author: author.trim(),
                pages: pg,
                currentPage: cur,
                status,
                rating,
                finishedAt:
                  status === 'done' ? b.finishedAt || dateKey(todayDate()) : undefined,
              }
            : b
        ),
      }));
    }
    setEditing(null);
  };

  const add10 = (book: Book, e: React.MouseEvent<HTMLButtonElement>) => {
    const next = Math.min(book.pages, book.currentPage + 10);
    const finished = next >= book.pages;
    updateState((prev) => ({
      ...prev,
      books: prev.books.map((b) =>
        b.id === book.id
          ? {
              ...b,
              currentPage: next,
              status: finished ? 'done' : b.status,
              finishedAt: finished ? dateKey(todayDate()) : b.finishedAt,
            }
          : b
      ),
    }));
    if (finished) {
      emitXp(e.currentTarget, '+60 XP · Finished!');
      toast(`Finished ${book.title}!`);
    } else {
      emitXp(e.currentTarget, '+10 pages', 'var(--accent)');
    }
  };

  const reading = state.books.filter((b) => b.status === 'reading');
  const want = state.books.filter((b) => b.status === 'want');
  const done = state.books.filter((b) => b.status === 'done');
  const totalPages = state.books.reduce((s, b) => s + (b.currentPage || 0), 0);

  return (
    <div className="space-y-5 anim-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="bento-label text-[var(--gold)]">2027 Planner · Library</div>
          <h1 className="font-serif-display mt-1 text-3xl sm:text-4xl text-[var(--ink)]">
            Your bookshelf
          </h1>
          <p className="mt-1 text-[14.5px] text-[var(--mute)]">
            Tap any spine to update your page, rate it, or mark it finished.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal('new')}
          className="gold-btn flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[13.5px] font-medium"
        >
          <Plus className="h-4 w-4" /> Add a book
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [done.length, 'finished'],
          [reading.length, 'reading now'],
          [totalPages.toLocaleString(), 'pages read'],
          [want.length, 'on the pile'],
        ].map(([v, l]) => (
          <div key={String(l)} className="bento-card flex items-baseline gap-2.5 px-5 py-4">
            <span className="font-serif-display text-3xl text-[var(--ink)]">{v}</span>
            <span className="text-[13px] text-[var(--mute)]">{l}</span>
          </div>
        ))}
      </div>

      <BookshelfWidget
        fullWidth
        onSelectBook={(id) => {
          const found = state.books.find((b) => b.id === id);
          if (found) openModal(found);
        }}
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="bento-card lg:col-span-7 p-5 space-y-4">
          <h2 className="bento-label">Reading now</h2>
          {reading.length === 0 ? (
            <p className="py-4 text-[14px] text-[var(--mute)]">
              Nothing on the nightstand yet. Add a book or start one from your pile.
            </p>
          ) : (
            <div className="space-y-4">
              {reading.map((b) => {
                const pct = Math.min(100, Math.round((b.currentPage / Math.max(1, b.pages)) * 100));
                return (
                  <div key={b.id} className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => openModal(b)}
                      className="h-16 w-11 shrink-0 rounded-[4px] shadow-md"
                      style={{ backgroundColor: b.color }}
                      aria-label={`Edit ${b.title}`}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-serif-display truncate text-xl text-[var(--ink)]">
                        {b.title}
                      </div>
                      <div className="text-[12.5px] text-[var(--mute)]">
                        {b.author || 'Unknown author'} · page {b.currentPage} of {b.pages} ({pct}%)
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--card2)]">
                        <div
                          className="h-full rounded-full bg-[var(--gold)] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => add10(b, e)}
                      className="pg-btn shrink-0 rounded-full px-4 py-2 text-[12.5px] font-medium"
                    >
                      +10 pages
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bento-card lg:col-span-5 p-5 space-y-3">
          <h2 className="bento-label">Next on the pile</h2>
          {want.length === 0 ? (
            <p className="py-4 text-[14px] text-[var(--mute)]">
              Add books you’re excited to read in 2027.
            </p>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {want.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-2 py-2.5">
                  <button
                    type="button"
                    onClick={() => openModal(b)}
                    className="min-w-0 text-left"
                  >
                    <div className="font-serif-display truncate text-[17px] text-[var(--ink)]">
                      {b.title}
                    </div>
                    <div className="truncate text-[12px] text-[var(--mute)]">{b.author}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        books: prev.books.map((x) =>
                          x.id === b.id ? { ...x, status: 'reading' } : x
                        ),
                      }))
                    }
                    className="glass-btn shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px]"
                  >
                    Start
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Finished books */}
      {done.length > 0 && (
        <div className="bento-card p-5 space-y-3">
          <h2 className="bento-label">Finished</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {done.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => openModal(b)}
                className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--card2)] p-3 text-left hover:border-[var(--gold)]/50"
              >
                <span
                  className="h-12 w-8 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: b.color }}
                />
                <span className="min-w-0 flex-1">
                  <span className="font-serif-display block truncate text-[16px] text-[var(--ink)]">
                    {b.title}
                  </span>
                  <span className="block truncate text-[12px] text-[var(--mute)]">
                    {b.author}
                  </span>
                  {b.rating > 0 && (
                    <span className="mt-0.5 flex gap-0.5 text-[var(--gold)]">
                      {Array.from({ length: b.rating }, (_, i) => (
                        <Star key={i} className="h-3 w-3 fill-current" />
                      ))}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Add/Edit Book Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setEditing(null)}
          />
          <form
            onSubmit={saveBook}
            className="anim-fade-in relative z-10 w-full max-w-md rounded-[26px] border border-[var(--glass-b)] p-6 shadow-2xl space-y-3.5"
            style={{ background: 'var(--card-solid)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-2xl text-[var(--ink)]">
                {editing === 'new' ? 'Add a book' : 'Edit book'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
              Title
              <input
                className="input-field w-full"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </label>
            <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
              Author
              <input
                className="input-field w-full"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Total pages
                <input
                  type="number"
                  min={1}
                  className="input-field w-full"
                  value={pages}
                  onChange={(e) => setPages(Number(e.target.value) || 280)}
                />
              </label>
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Current page
                <input
                  type="number"
                  min={0}
                  className="input-field w-full"
                  value={currentPage}
                  onChange={(e) => setCurrentPage(Number(e.target.value) || 0)}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Status
                <select
                  className="input-field w-full"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Book['status'])}
                >
                  <option value="reading">Reading</option>
                  <option value="want">Next on the pile</option>
                  <option value="done">Finished</option>
                </select>
              </label>
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Rating
                <select
                  className="input-field w-full"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                >
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n === 0 ? 'Not rated' : `${n} of 5`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex items-center justify-between pt-2">
              {editing !== 'new' ? (
                <button
                  type="button"
                  onClick={() => {
                    updateState((prev) => ({
                      ...prev,
                      books: prev.books.filter((b) => b.id !== editing.id),
                    }));
                    setEditing(null);
                  }}
                  className="text-[13px] text-rose-400 hover:underline"
                >
                  Remove book
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="glass-btn rounded-full px-4 py-2 text-[13.5px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="pg-btn rounded-full px-5 py-2 text-[13.5px] font-medium"
                >
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
