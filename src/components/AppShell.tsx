'use client';

import React, { useState } from 'react';
import { Menu, Sparkles } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { Sidebar } from './Sidebar';
import { SnowCanvas } from './SnowCanvas';
import { IntroOverlay } from './IntroOverlay';
import { OnboardingModal } from './OnboardingModal';
import { ConciergeDock } from './ConciergeDock';
import { ConciergeDrawer } from './ConciergeDrawer';
import { CustomizeOverviewModal } from './CustomizeOverviewModal';
import { SettingsModal } from './SettingsModal';
import { QuickAddModal } from './QuickAddModal';
import { BrainDumpDrawer } from './BrainDumpDrawer';
import { GuidedResetModal } from './GuidedResetModal';
import { MonthlyWrappedModal } from './MonthlyWrappedModal';
import { OverviewView } from './views/OverviewView';
import { TodayWeekView } from './views/TodayWeekView';
import { HabitsView } from './views/HabitsView';
import { GoalsView } from './views/GoalsView';
import { WealthView } from './views/WealthView';
import { TimeAuditView } from './views/TimeAuditView';
import { LifeCareView } from './views/LifeCareView';
import { SpiritualView } from './views/SpiritualView';
import { VisionBoardView } from './views/VisionBoardView';
import { LibraryView } from './views/LibraryView';
import { JournalView } from './views/JournalView';

export function AppShell() {
  const {
    state,
    hydrated,
    activeView,
    toastMessage,
    xpPops,
    openCoach,
  } = usePlanner();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-3 text-[var(--mute)]">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl font-serif-display text-2xl text-[#f5dfb0]"
            style={{ background: 'linear-gradient(155deg, var(--p1), var(--p2))' }}
          >
            27
          </div>
          <span className="text-[13px] tracking-[0.18em] uppercase">
            Opening 2027…
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen bg-transparent">
      <SnowCanvas />

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="relative z-20 flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header
          className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--line)] px-4 py-3 lg:hidden"
          style={{
            background: 'var(--sidebar-bg)',
            backdropFilter: 'blur(20px)',
          }}
        >
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink)] hover:bg-[var(--card2)]"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-serif-display text-xl text-[var(--ink)]">
            2027 Planner
          </span>
          <button
            type="button"
            onClick={() => openCoach()}
            className="gold-btn flex h-9 w-9 items-center justify-center rounded-full"
            aria-label="Open concierge"
          >
            <Sparkles className="h-4 w-4" />
          </button>
        </header>

        {/* Main view */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pt-7">
          {activeView === 'overview' && <OverviewView />}
          {activeView === 'today' && <TodayWeekView />}
          {activeView === 'habits' && <HabitsView />}
          {activeView === 'goals' && <GoalsView />}
          {activeView === 'wealth' && <WealthView />}
          {activeView === 'time' && <TimeAuditView />}
          {activeView === 'life' && <LifeCareView />}
          {activeView === 'spiritual' && <SpiritualView />}
          {activeView === 'vision' && <VisionBoardView />}
          {activeView === 'library' && <LibraryView />}
          {activeView === 'journal' && <JournalView />}
        </main>
      </div>

      {/* Persistent floating dock, drawers & modals */}
      {state.onboardingComplete && <ConciergeDock />}
      <ConciergeDrawer />
      <CustomizeOverviewModal />
      <SettingsModal />
      <QuickAddModal />
      <BrainDumpDrawer />
      <GuidedResetModal />
      <MonthlyWrappedModal />
      {!state.onboardingComplete && <OnboardingModal />}
      <IntroOverlay />

      {/* Floating +XP popups */}
      {xpPops.map((p) => (
        <span
          key={p.id}
          className="anim-xp pointer-events-none fixed z-[90] font-serif-display text-lg font-medium tracking-wide whitespace-nowrap"
          style={{
            left: p.x,
            top: p.y,
            color: p.color || 'var(--gold)',
            textShadow: '0 2px 10px rgba(0,0,0,0.45)',
          }}
        >
          {p.label}
        </span>
      ))}

      {/* Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-[85] -translate-x-1/2 rounded-full border border-[var(--glass-b)] px-5 py-2.5 text-[13.5px] text-[var(--ink)] shadow-2xl whitespace-nowrap"
          style={{
            background: 'color-mix(in srgb, var(--card-solid) 92%, transparent)',
            backdropFilter: 'blur(18px)',
          }}
        >
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[var(--gold)]" />
          {toastMessage}
        </div>
      )}
    </div>
  );
}
