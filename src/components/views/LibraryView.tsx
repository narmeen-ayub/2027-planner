'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Plus, Search, Star, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { BOOK_GENRES, BOOK_SPINE_COLORS, createId } from '@/lib/defaults';
import { dateKey, todayDate } from '@/lib/dates';
import type { Book } from '@/types/planner';
import { BookshelfWidget } from '../widgets/BookshelfWidget';
import { ThemedSelect } from '../ThemedSelect';

interface LookupBook {
  title: string;
  author: string;
  pages?: number;
  coverUrl?: string;
  description?: string;
  publishedYear?: string;
  genre?: string;
}

function BookCover({
  title,
  color,
  coverUrl,
  size = 'md',
  className = '',
}: {
  title: string;
  color: string;
  coverUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [coverUrl]);

  const sizeClass =
    size === 'lg'
      ? 'h-24 w-16'
      : size === 'sm'
      ? 'h-14 w-10'
      : 'h-20 w-14';

  const initials = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (coverUrl && !broken) {
    return (
      <img
        src={coverUrl}
        alt={`Cover of ${title}`}
        onError={() => setBroken(true)}
        className={`${sizeClass} shrink-0 rounded-[5px] border border-white/15 object-cover shadow-md ${className}`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} relative flex shrink-0 items-center justify-center overflow-hidden rounded-[5px] border border-white/15 font-serif-display text-[#f7ede2] shadow-md ${className}`}
      style={{
        backgroundColor: color,
        boxShadow:
          'inset 4px 0 0 rgba(255,255,255,0.14), inset -2px 0 0 rgba(0,0,0,0.22)',
      }}
      aria-hidden="true"
    >
      <span className="text-sm opacity-85">{initials || 'B'}</span>
    </span>
  );
}

const CUSTOM_GENRE_VAL = '__custom__';

export function LibraryView() {
  const { state, updateState, emitXp, toast } = usePlanner();
  const [editing, setEditing] = useState<Book | 'new' | null>(null);
  const [genreFilter, setGenreFilter] = useState<string>('all');

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState(280);
  const [currentPage, setCurrentPage] = useState(0);
  const [status, setStatus] = useState<Book['status']>('reading');
  const [rating, setRating] = useState(0);
  const [genre, setGenre] = useState('');
  const [customGenre, setCustomGenre] = useState('');
  const [coverUrl, setCoverUrl] = useState<string | undefined>(undefined);
  const [description, setDescription] = useState<string | undefined>(undefined);
  const [publishedYear, setPublishedYear] = useState<string | undefined>(undefined);

  const [lookupResults, setLookupResults] = useState<LookupBook[]>([]);
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupTouched, setLookupTouched] = useState(false);
  const skipNextAutoRef = useRef(false);

  const openModal = (b: Book | 'new') => {
    setLookupResults([]);
    setLookingUp(false);
    setLookupTouched(false);
    if (b === 'new') {
      skipNextAutoRef.current = false;
      setTitle('');
      setAuthor('');
      setPages(280);
      setCurrentPage(0);
      setStatus('reading');
      setRating(0);
      setGenre('');
      setCustomGenre('');
      setCoverUrl(undefined);
      setDescription(undefined);
      setPublishedYear(undefined);
    } else {
      skipNextAutoRef.current = true;
      setTitle(b.title);
      setAuthor(b.author);
      setPages(b.pages);
      setCurrentPage(b.currentPage);
      setStatus(b.status);
      setRating(b.rating);
      if (b.genre && !BOOK_GENRES.includes(b.genre)) {
        setGenre(CUSTOM_GENRE_VAL);
        setCustomGenre(b.genre);
      } else {
        setGenre(b.genre || '');
        setCustomGenre('');
      }
      setCoverUrl(b.coverUrl);
      setDescription(b.description);
      setPublishedYear(b.publishedYear);
    }
    setEditing(b);
  };

  const runLookup = async (queryText: string) => {
    const q = queryText.trim();
    if (q.length < 2) return;
    setLookingUp(true);
    setLookupTouched(true);
    try {
      const res = await fetch(`/api/books/lookup?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error('Lookup failed');
      const data = (await res.json()) as { results?: LookupBook[] };
      setLookupResults(data.results ?? []);
    } catch {
      setLookupResults([]);
    } finally {
      setLookingUp(false);
    }
  };

  useEffect(() => {
    if (!editing) return;
    if (skipNextAutoRef.current) {
      skipNextAutoRef.current = false;
      return;
    }
    const q = title.trim();
    if (q.length < 3) {
      setLookupResults([]);
      setLookupTouched(false);
      return;
    }
    const timer = setTimeout(() => {
      void runLookup(author.trim() ? `${q} ${author.trim()}` : q);
    }, 450);
    return () => clearTimeout(timer);
  }, [title, author, editing]);

  const applyLookup = (item: LookupBook) => {
    skipNextAutoRef.current = true;
    setTitle(item.title);
    if (item.author) setAuthor(item.author);
    if (item.pages) setPages(item.pages);
    if (item.genre) {
      if (BOOK_GENRES.includes(item.genre)) {
        setGenre(item.genre);
        setCustomGenre('');
      } else {
        setGenre(CUSTOM_GENRE_VAL);
        setCustomGenre(item.genre);
      }
    }
    setCoverUrl(item.coverUrl);
    setDescription(item.description);
    setPublishedYear(item.publishedYear);
    setLookupResults([]);
    setLookupTouched(false);
  };

  const autoPullCoverInBackground = async (bookId: string, q: string) => {
    try {
      const res = await fetch(`/api/books/lookup?q=${encodeURIComponent(q)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { results?: LookupBook[] };
      const best = (data.results ?? []).find((r) => r.coverUrl) ?? data.results?.[0];
      if (!best) return;
      updateState((prev) => ({
        ...prev,
        books: prev.books.map((b) =>
          b.id === bookId
            ? {
                ...b,
                coverUrl: b.coverUrl || best.coverUrl,
                author: b.author || best.author,
                pages: b.pages === 280 && best.pages ? best.pages : b.pages,
                description: b.description || best.description,
                publishedYear: b.publishedYear || best.publishedYear,
                genre: b.genre || best.genre,
              }
            : b
        ),
      }));
    } catch {
      // Silently keep the styled spine
    }
  };

  const saveBook = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const pg = Math.max(1, Number(pages) || 280);
    const cur = status === 'done' ? pg : Math.min(pg, Math.max(0, Number(currentPage) || 0));
    const finalGenre =
      genre === CUSTOM_GENRE_VAL ? customGenre.trim() || undefined : genre.trim() || undefined;

    if (editing === 'new') {
      const newId = createId();
      updateState((prev) => ({
        ...prev,
        books: [
          ...prev.books,
          {
            id: newId,
            title: cleanTitle,
            author: author.trim(),
            pages: pg,
            currentPage: cur,
            status,
            rating,
            color: BOOK_SPINE_COLORS[prev.books.length % BOOK_SPINE_COLORS.length],
            finishedAt: status === 'done' ? dateKey(todayDate()) : undefined,
            coverUrl,
            description,
            publishedYear,
            genre: finalGenre,
          },
        ],
      }));
      if (!coverUrl || !finalGenre) {
        const q = author.trim() ? `${cleanTitle} ${author.trim()}` : cleanTitle;
        void autoPullCoverInBackground(newId, q);
      }
    } else if (editing) {
      updateState((prev) => ({
        ...prev,
        books: prev.books.map((b) =>
          b.id === editing.id
            ? {
                ...b,
                title: cleanTitle,
                author: author.trim(),
                pages: pg,
                currentPage: cur,
                status,
                rating,
                finishedAt:
                  status === 'done' ? b.finishedAt || dateKey(todayDate()) : undefined,
                coverUrl,
                description,
                publishedYear,
                genre: finalGenre,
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

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    for (const b of state.books) {
      if (b.genre?.trim()) set.add(b.genre.trim());
    }
    return Array.from(set).sort();
  }, [state.books]);

  const filteredBooks = useMemo(() => {
    if (genreFilter === 'all') return state.books;
    return state.books.filter((b) => b.genre === genreFilter);
  }, [state.books, genreFilter]);

  const reading = filteredBooks.filter((b) => b.status === 'reading');
  const want = filteredBooks.filter((b) => b.status === 'want');
  const done = filteredBooks.filter((b) => b.status === 'done');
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
            Hover any spine to preview its cover, or tap to update your page & rating.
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
          [state.books.filter((b) => b.status === 'done').length, 'finished'],
          [state.books.filter((b) => b.status === 'reading').length, 'reading now'],
          [totalPages.toLocaleString(), 'pages read'],
          [state.books.filter((b) => b.status === 'want').length, 'on the pile'],
        ].map(([v, l]) => (
          <div key={String(l)} className="bento-card flex items-baseline gap-2.5 px-5 py-4">
            <span className="font-serif-display text-3xl text-[var(--ink)]">{v}</span>
            <span className="text-[13px] text-[var(--mute)]">{l}</span>
          </div>
        ))}
      </div>

      {/* Genre filter pills */}
      {availableGenres.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGenreFilter('all')}
            className={`rounded-full px-3.5 py-1.5 text-[12.5px] transition-all ${
              genreFilter === 'all' ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
            }`}
          >
            All ({state.books.length})
          </button>
          {availableGenres.map((g) => {
            const count = state.books.filter((b) => b.genre === g).length;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGenreFilter(g)}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] transition-all ${
                  genreFilter === g ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
                }`}
              >
                {g} ({count})
              </button>
            );
          })}
        </div>
      )}

      <BookshelfWidget
        fullWidth
        booksOverride={filteredBooks}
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
              Nothing on the nightstand yet{genreFilter !== 'all' ? ` in ${genreFilter}` : ''}. Add a book or start one from your pile.
            </p>
          ) : (
            <div className="space-y-4">
              {reading.map((b) => {
                const pct = Math.min(100, Math.round((b.currentPage / Math.max(1, b.pages)) * 100));
                return (
                  <div key={b.id} className="flex items-start gap-4">
                    <button
                      type="button"
                      onClick={() => openModal(b)}
                      className="shrink-0 transition-transform hover:-translate-y-0.5"
                      aria-label={`Edit ${b.title}`}
                    >
                      <BookCover
                        title={b.title}
                        color={b.color}
                        coverUrl={b.coverUrl}
                        size="lg"
                      />
                    </button>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => openModal(b)}
                        className="block max-w-full text-left"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-serif-display truncate text-xl text-[var(--ink)] leading-tight">
                            {b.title}
                          </span>
                          {b.genre && (
                            <span className="rounded-full border border-[var(--line)] bg-[var(--card2)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--gold)]">
                              {b.genre}
                            </span>
                          )}
                        </div>
                        <div className="text-[12.5px] text-[var(--mute)]">
                          {b.author || 'Unknown author'}
                          {b.publishedYear ? ` · ${b.publishedYear}` : ''} · page {b.currentPage} of{' '}
                          {b.pages} ({pct}%)
                        </div>
                      </button>
                      {b.description && (
                        <p className="line-clamp-2 text-[12px] leading-relaxed text-[var(--mute)]/90">
                          {b.description}
                        </p>
                      )}
                      <div className="flex items-center gap-3 pt-0.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--card2)]">
                          <div
                            className="h-full rounded-full bg-[var(--gold)] transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={(e) => add10(b, e)}
                          className="pg-btn shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium"
                        >
                          +10 pages
                        </button>
                      </div>
                    </div>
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
                <div key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => openModal(b)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <BookCover
                      title={b.title}
                      color={b.color}
                      coverUrl={b.coverUrl}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="font-serif-display block truncate text-[16.5px] text-[var(--ink)]">
                        {b.title}
                      </span>
                      <span className="block truncate text-[12px] text-[var(--mute)]">
                        {b.author || 'Unknown author'}
                        {b.publishedYear ? ` · ${b.publishedYear}` : ''}
                      </span>
                      {b.genre && (
                        <span className="mt-0.5 inline-block rounded-full border border-[var(--line)] bg-[var(--card2)] px-2 py-0.2 text-[10px] text-[var(--gold)]">
                          {b.genre}
                        </span>
                      )}
                    </span>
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
                <BookCover
                  title={b.title}
                  color={b.color}
                  coverUrl={b.coverUrl}
                  size="sm"
                />
                <span className="min-w-0 flex-1">
                  <span className="font-serif-display block truncate text-[16px] text-[var(--ink)]">
                    {b.title}
                  </span>
                  <span className="block truncate text-[12px] text-[var(--mute)]">
                    {b.author}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    {b.genre && (
                      <span className="rounded-full border border-[var(--line)] px-1.5 text-[10px] text-[var(--gold)]">
                        {b.genre}
                      </span>
                    )}
                    {b.rating > 0 && (
                      <span className="flex gap-0.5 text-[var(--gold)]">
                        {Array.from({ length: b.rating }, (_, i) => (
                          <Star key={i} className="h-3 w-3 fill-current" />
                        ))}
                      </span>
                    )}
                  </span>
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
            className="anim-fade-in custom-scrollbar relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[26px] border border-[var(--glass-b)] p-6 shadow-2xl space-y-3.5"
            style={{ background: 'var(--card-solid)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-2xl text-[var(--ink)]">
                {editing === 'new' ? 'Add a book' : 'Edit book'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(coverUrl || description) && (
              <div className="flex items-start gap-3.5 rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-3">
                <BookCover
                  title={title || 'Book'}
                  color={
                    editing === 'new'
                      ? BOOK_SPINE_COLORS[state.books.length % BOOK_SPINE_COLORS.length]
                      : editing.color
                  }
                  coverUrl={coverUrl}
                  size="md"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--gold)]">
                      {publishedYear ? `Published ${publishedYear}` : 'Cover ready'}
                    </span>
                    {coverUrl && (
                      <button
                        type="button"
                        onClick={() => setCoverUrl(undefined)}
                        className="text-[11.5px] text-[var(--mute)] hover:text-[var(--ink)] hover:underline"
                      >
                        Remove cover
                      </button>
                    )}
                  </div>
                  {description && (
                    <p className="line-clamp-3 text-[12px] leading-relaxed text-[var(--mute)]">
                      {description}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1 text-[12.5px] text-[var(--mute)]">
              <label htmlFor="book-title-input" className="block">
                Title
              </label>
              <div className="flex gap-2">
                <input
                  id="book-title-input"
                  className="input-field min-w-0 flex-1"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Atomic Habits"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() =>
                    void runLookup(author.trim() ? `${title} ${author}` : title)
                  }
                  disabled={lookingUp || title.trim().length < 2}
                  className="glass-btn inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 text-[12.5px] disabled:opacity-45"
                  title="Search cover & details"
                >
                  {lookingUp ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">Find cover</span>
                </button>
              </div>
            </div>

            {lookupResults.length > 0 && (
              <div className="space-y-1.5 rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-2">
                <div className="px-1.5 text-[10.5px] uppercase tracking-[0.16em] text-[var(--gold)]">
                  Tap to auto-fill cover & details
                </div>
                <div className="space-y-1">
                  {lookupResults.slice(0, 4).map((item, idx) => (
                    <button
                      key={`${item.title}-${idx}`}
                      type="button"
                      onClick={() => applyLookup(item)}
                      className="flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-[var(--card-hover)]"
                    >
                      <BookCover
                        title={item.title}
                        color={BOOK_SPINE_COLORS[idx % BOOK_SPINE_COLORS.length]}
                        coverUrl={item.coverUrl}
                        size="sm"
                        className="!h-12 !w-8"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium text-[var(--ink)]">
                          {item.title}
                        </span>
                        <span className="block truncate text-[11.5px] text-[var(--mute)]">
                          {[
                            item.author || 'Unknown author',
                            item.genre || null,
                            item.pages ? `${item.pages}p` : null,
                            item.publishedYear || null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!lookingUp && lookupTouched && lookupResults.length === 0 && title.trim().length >= 3 && (
              <p className="text-[11.5px] text-[var(--mute)]">
                No automatic cover match yet — you can still save and it’ll appear as a crisp printed spine.
              </p>
            )}

            <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
              Author
              <input
                className="input-field w-full"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </label>

            <div className="space-y-1 text-[12.5px] text-[var(--mute)]">
              <span className="block">Genre</span>
              <ThemedSelect
                value={genre}
                onChange={setGenre}
                ariaLabel="Book genre"
                placeholder="Auto-detect or pick a genre"
                className="w-full"
                options={[
                  { value: '', label: 'None / Auto-detect' },
                  ...BOOK_GENRES.map((g) => ({ value: g, label: g })),
                  { value: CUSTOM_GENRE_VAL, label: 'Other / Custom…' },
                ]}
              />
              {genre === CUSTOM_GENRE_VAL && (
                <input
                  className="input-field mt-1.5 w-full"
                  placeholder="Type custom genre…"
                  value={customGenre}
                  onChange={(e) => setCustomGenre(e.target.value)}
                />
              )}
            </div>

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
              <div className="space-y-1 text-[12.5px] text-[var(--mute)]">
                <span className="block">Status</span>
                <ThemedSelect
                  value={status}
                  onChange={(v) => setStatus(v as Book['status'])}
                  ariaLabel="Book status"
                  className="w-full"
                  options={[
                    { value: 'reading', label: 'Reading' },
                    { value: 'want', label: 'Next on the pile' },
                    { value: 'done', label: 'Finished' },
                  ]}
                />
              </div>
              <div className="space-y-1 text-[12.5px] text-[var(--mute)]">
                <span className="block">Rating</span>
                <ThemedSelect
                  value={String(rating)}
                  onChange={(v) => setRating(Number(v))}
                  ariaLabel="Book rating"
                  className="w-full"
                  options={[0, 1, 2, 3, 4, 5].map((n) => ({
                    value: String(n),
                    label: n === 0 ? 'Not rated' : `${n} of 5`,
                  }))}
                />
              </div>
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
