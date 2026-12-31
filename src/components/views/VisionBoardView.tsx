'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Monitor, Plus, Smartphone, Trash2, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';

export function VisionBoardView() {
  const {
    state,
    updateState,
    uploadVisionPhoto,
    resolveVisionPhoto,
    removeVisionPhoto,
    toast,
  } = usePlanner();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingSlot, setPendingSlot] = useState<number>(0);
  const [resolvedUrls, setResolvedUrls] = useState<(string | null)[]>([
    null,
    null,
    null,
    null,
    null,
    null,
  ]);
  const [wallpaperMode, setWallpaperMode] = useState<'desk' | 'phone' | null>(null);

  const activeKey = state.vision.activeArea || 'all';
  const board = state.vision.boards[activeKey] ?? {
    affirmation: '',
    images: [null, null, null, null, null, null],
  };

  useEffect(() => {
    let mounted = true;
    Promise.all(
      [0, 1, 2, 3, 4, 5].map((i) => resolveVisionPhoto(board.images[i] ?? null))
    ).then((urls) => {
      if (mounted) setResolvedUrls(urls);
    });
    return () => {
      mounted = false;
    };
  }, [board.images, resolveVisionPhoto]);

  const pickFile = (slot: number) => {
    setPendingSlot(slot);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const oldRef = board.images[pendingSlot];
      const newRef = await uploadVisionPhoto(file);
      if (oldRef) await removeVisionPhoto(oldRef);
      const nextImages = [...board.images];
      nextImages[pendingSlot] = newRef;
      updateState((prev) => ({
        ...prev,
        vision: {
          ...prev.vision,
          boards: {
            ...prev.vision.boards,
            [activeKey]: { ...board, images: nextImages },
          },
        },
      }));
      toast('Added to your vision board.');
    } catch {
      toast('Could not open that image.');
    }
  };

  const clearSlot = async (slot: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const oldRef = board.images[slot];
    if (oldRef) await removeVisionPhoto(oldRef);
    const nextImages = [...board.images];
    nextImages[slot] = null;
    updateState((prev) => ({
      ...prev,
      vision: {
        ...prev.vision,
        boards: {
          ...prev.vision.boards,
          [activeKey]: { ...board, images: nextImages },
        },
      },
    }));
  };

  return (
    <div className="space-y-5 anim-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="bento-label text-[var(--gold)]">2027 Planner · Vision</div>
          <h1 className="font-serif-display mt-1 text-3xl sm:text-4xl text-[var(--ink)]">
            Vision boards
          </h1>
          <p className="mt-1 text-[14.5px] text-[var(--mute)]">
            One board for every part of your life. Tap any frame to place an image.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setWallpaperMode('desk')}
          className="gold-btn rounded-full px-5 py-2.5 text-[13.5px] font-medium"
        >
          Make a wallpaper
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            updateState((s) => ({ ...s, vision: { ...s.vision, activeArea: 'all' } }))
          }
          className={`rounded-full px-4 py-1.5 text-[13.5px] ${
            activeKey === 'all' ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
          }`}
        >
          All 2027
        </button>
        {state.lifeAreas.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() =>
              updateState((s) => ({ ...s, vision: { ...s.vision, activeArea: a.id } }))
            }
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] ${
              activeKey === a.id ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
            }`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: a.color }}
            />
            {a.name}
          </button>
        ))}
      </div>

      {/* Collage Card */}
      <div className="bento-card p-6 space-y-5">
        <input
          className="font-serif-display w-full bg-transparent text-center text-2xl sm:text-4xl text-[var(--ink)] placeholder:text-[var(--mute)]/50 outline-none"
          placeholder="Write the sentence this board makes you feel"
          value={board.affirmation}
          onChange={(e) =>
            updateState((prev) => ({
              ...prev,
              vision: {
                ...prev.vision,
                boards: {
                  ...prev.vision.boards,
                  [activeKey]: { ...board, affirmation: e.target.value },
                },
              },
            }))
          }
        />

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 auto-rows-[155px] sm:auto-rows-[185px]">
          {[0, 1, 2, 3, 4, 5].map((idx) => {
            const url = resolvedUrls[idx];
            const spanClass =
              idx === 0
                ? 'col-span-2 row-span-2'
                : idx === 3
                ? 'md:row-span-2'
                : idx === 5
                ? 'col-span-2'
                : '';
            return (
              <div
                key={idx}
                role="button"
                tabIndex={0}
                onClick={() => pickFile(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    pickFile(idx);
                  }
                }}
                className={`group relative overflow-hidden rounded-2xl border transition-all cursor-pointer flex items-center justify-center ${
                  url
                    ? 'border-transparent'
                    : 'border-dashed border-[var(--gold)]/40 bg-[var(--card2)] hover:border-[var(--gold)]'
                } ${spanClass}`}
              >
                {url ? (
                  <>
                    <img
                      src={url}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <button
                      type="button"
                      onClick={(e) => clearSlot(idx, e)}
                      className="absolute right-2 top-2 hidden h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white group-hover:flex"
                      aria-label="Remove image"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-1 text-[var(--mute)]">
                    <Plus className="h-5 w-5 text-[var(--gold)]" />
                    <span className="text-[12.5px]">Add photo</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-[12px] text-[var(--mute)]">
          Photos upload securely to Supabase Storage when signed in, or stay privately in this browser’s IndexedDB.
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFileChange}
      />

      {/* Wallpaper Preview Modal */}
      {wallpaperMode && (
        <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#090b16]/95 p-4 backdrop-blur-md">
          <div className="mb-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWallpaperMode('desk')}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] ${
                wallpaperMode === 'desk' ? 'pg-btn' : 'glass-btn'
              }`}
            >
              <Monitor className="h-4 w-4" /> Desktop
            </button>
            <button
              type="button"
              onClick={() => setWallpaperMode('phone')}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] ${
                wallpaperMode === 'phone' ? 'pg-btn' : 'glass-btn'
              }`}
            >
              <Smartphone className="h-4 w-4" /> Phone
            </button>
            <button
              type="button"
              onClick={() => setWallpaperMode(null)}
              className="glass-btn flex h-9 w-9 items-center justify-center rounded-full"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className={`relative flex flex-col justify-between gap-4 overflow-hidden rounded-3xl border border-white/20 p-6 text-[#f5efe8] shadow-2xl ${
              wallpaperMode === 'desk'
                ? 'w-[min(92vw,960px)] aspect-video'
                : 'h-[min(78vh,640px)] aspect-[9/19.5]'
            }`}
            style={{ background: 'linear-gradient(150deg, var(--p1), var(--deep))' }}
          >
            <p className="text-center text-[11px] uppercase tracking-[0.28em] text-[#f3dfb0]">
              {(state.word || '2027').toUpperCase()} · 2027
            </p>
            <div
              className={`grid flex-1 gap-2 min-h-0 ${
                wallpaperMode === 'desk' ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              {resolvedUrls.map((u, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-xl border border-white/10"
                  style={{
                    background: u
                      ? undefined
                      : state.lifeAreas[i % state.lifeAreas.length]?.color ?? '#33467a',
                    opacity: u ? 1 : 0.35,
                  }}
                >
                  {u && <img src={u} alt="" className="h-full w-full object-cover" />}
                </div>
              ))}
            </div>
            <h2 className="font-serif-display text-center text-xl sm:text-3xl">
              {board.affirmation || state.intention || 'A new year, beautifully lived'}
            </h2>
          </div>
          <p className="mt-3 text-[12px] text-[var(--mute)]">
            Take a screenshot to save this layout as your wallpaper.
          </p>
        </div>
      )}
    </div>
  );
}
