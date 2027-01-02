'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  Heart,
  Home,
  Image as ImageIcon,
  MoonStar,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Snowflake,
  Sparkles,
  Sun,
  Moon,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { MOODS } from '@/lib/defaults';
import type { ViewId } from '@/types/planner';

const NAV_ITEMS: { id: ViewId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'today', label: 'Today & Week', icon: CalendarDays },
  { id: 'habits', label: 'Habits', icon: CheckCircle2 },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'wealth', label: 'Wealth', icon: Wallet },
  { id: 'time', label: 'Time & AI', icon: Clock },
  { id: 'life', label: 'Life & Care', icon: Heart },
  { id: 'spiritual', label: 'Spiritual', icon: MoonStar },
  { id: 'vision', label: 'Vision Board', icon: ImageIcon },
  { id: 'library', label: 'Library', icon: BookOpen },
  { id: 'journal', label: 'Journal & Letter', icon: NotebookPen },
];

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const {
    state,
    updateState,
    activeView,
    setActiveView,
    setSettingsOpen,
    openCoach,
    syncStatus,
    supabaseEnabled,
    user,
  } = usePlanner();
  const [moodOpen, setMoodOpen] = useState(false);

  const handleNav = (id: ViewId) => {
    setActiveView(id);
    onCloseMobile();
  };

  const sidebarContent = (isMobile = false) => {
    const isNarrow = !isMobile && collapsed;
    return (
      <div
        className={`flex h-full flex-col overflow-hidden border-r border-[var(--line)] transition-all duration-300 ${
          isNarrow ? 'w-[76px]' : 'w-[248px]'
        }`}
        style={{
          background: 'var(--sidebar-bg)',
          backdropFilter: 'blur(26px) saturate(150%)',
          WebkitBackdropFilter: 'blur(26px) saturate(150%)',
        }}
      >
        {/* Top brand header (pinned) */}
        <div className="shrink-0 px-3 pb-3 pt-4">
          <div
            className={`flex items-center ${
              isNarrow ? 'justify-center' : 'justify-between px-2'
            }`}
          >
            <button
              type="button"
              onClick={() => handleNav('overview')}
              className="flex items-center gap-2.5 text-left"
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-b)] font-serif-display text-lg font-medium text-[var(--on-p)]"
                style={{
                  background: 'linear-gradient(155deg, var(--p1), var(--p2))',
                }}
              >
                27
              </span>
              {!isNarrow && (
                <span className="leading-tight">
                  <span className="font-serif-display block text-xl tracking-tight text-[var(--ink)]">
                    2027 Planner
                  </span>
                  {state.word && (
                    <span className="block text-[10.5px] uppercase tracking-[0.2em] text-[var(--gold)]">
                      {state.word}
                    </span>
                  )}
                </span>
              )}
            </button>
            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              !isNarrow && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]"
                  aria-label="Collapse sidebar"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )
            )}
          </div>

          {isNarrow && !isMobile && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="mx-auto mt-3 flex h-9 w-9 items-center justify-center rounded-xl text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Middle navigation list (scrollable) */}
        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          <nav className="space-y-1" aria-label="Primary">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNav(id)}
                  title={isNarrow ? label : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[14px] transition-all ${
                    isNarrow ? 'justify-center px-0' : ''
                  } ${
                    active
                      ? 'pg-btn font-medium text-[var(--on-p)]'
                      : 'text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!isNarrow && <span className="truncate">{label}</span>}
                </button>
              );
            })}
          </nav>

          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                openCoach();
              }}
              title={isNarrow ? 'Concierge' : undefined}
              className={`gold-btn flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-transform hover:-translate-y-0.5 ${
                isNarrow ? 'justify-center px-0' : ''
              }`}
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              {!isNarrow && <span>Your Concierge</span>}
            </button>
          </div>
        </div>

        {/* Bottom footer (pinned — Mood, Light/Dark, Snow, Settings always visible) */}
        <div className="shrink-0 space-y-1.5 border-t border-[var(--line)] px-3 py-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setMoodOpen((o) => !o)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)] ${
                isNarrow ? 'justify-center px-0' : ''
              }`}
              title="Color mood"
            >
              <span
                className="h-4 w-4 shrink-0 rounded-full ring-2 ring-[var(--glass-b)]"
                style={{
                  background:
                    MOODS.find((m) => m.id === state.mood)?.swatch ?? MOODS[0].swatch,
                }}
              />
              {!isNarrow && (
                <span className="truncate">
                  Mood · {MOODS.find((m) => m.id === state.mood)?.name}
                </span>
              )}
            </button>

            {moodOpen && (
              <div
                className={`absolute bottom-full z-40 mb-2 w-60 rounded-2xl border border-[var(--glass-b)] p-2 shadow-2xl ${
                  isNarrow ? 'left-12' : 'left-0'
                }`}
                style={{ background: 'var(--card-solid)' }}
              >
                <div className="px-2.5 pb-1.5 pt-1 text-[10.5px] uppercase tracking-[0.18em] text-[var(--mute)]">
                  Color mood
                </div>
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      updateState((s) => ({ ...s, mood: m.id }));
                      setMoodOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                      state.mood === m.id
                        ? 'bg-[var(--card2)] text-[var(--ink)]'
                        : 'text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full"
                      style={{ background: m.swatch }}
                    />
                    <span className="min-w-0">
                      <span className="block text-[13.5px] font-medium text-[var(--ink)]">
                        {m.name}
                      </span>
                      <span className="block truncate text-[11.5px] text-[var(--mute)]">
                        {m.desc}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            className={`flex items-center gap-1.5 ${
              isNarrow ? 'flex-col' : 'justify-between px-1'
            }`}
          >
            <button
              type="button"
              onClick={() =>
                updateState((s) => ({
                  ...s,
                  theme: s.theme === 'dark' ? 'light' : 'dark',
                }))
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]"
              title={`Switch to ${state.theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-label="Toggle light or dark mode"
            >
              {state.theme === 'dark' ? (
                <Sun className="h-[17px] w-[17px]" />
              ) : (
                <Moon className="h-[17px] w-[17px]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => updateState((s) => ({ ...s, snow: !s.snow }))}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                state.snow
                  ? 'bg-[var(--card2)] text-[var(--accent)]'
                  : 'text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]'
              }`}
              title={state.snow ? 'Turn off snowfall' : 'Turn on seasonal snowfall'}
              aria-label="Toggle snowfall"
            >
              <Snowflake className="h-[17px] w-[17px]" />
            </button>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                setSettingsOpen(true);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]"
              title="Settings"
              aria-label="Open settings"
            >
              <Settings className="h-[17px] w-[17px]" />
            </button>
          </div>

          {!isNarrow && (
            <div className="flex items-center gap-2 px-3 pt-1 text-[11.5px] text-[var(--mute)]">
              {supabaseEnabled && user ? (
                <Cloud className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <CloudOff className="h-3.5 w-3.5 opacity-70" />
              )}
              <span className="truncate">
                {supabaseEnabled && user
                  ? syncStatus === 'syncing'
                    ? 'Syncing to cloud…'
                    : syncStatus === 'error'
                    ? 'Sync issue'
                    : 'Synced across devices'
                  : 'Local mode (this browser)'}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh shrink-0 lg:block z-30">
        {sidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent(true)}</div>
        </div>
      )}
    </>
  );
}
