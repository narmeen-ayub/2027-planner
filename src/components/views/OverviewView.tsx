'use client';

import React from 'react';
import { usePlanner } from '@/context/PlannerContext';
import type { OverviewCardId } from '@/types/planner';
import { SkyGardenHero } from '../widgets/SkyGardenHero';
import { HabitCardsWidget } from '../widgets/HabitCardsWidget';
import { WaterGlassWidget } from '../widgets/WaterGlassWidget';
import { SleepDialWidget } from '../widgets/SleepDialWidget';
import { ForestTreeWidget } from '../widgets/ForestTreeWidget';
import { BreatheWidget } from '../widgets/BreatheWidget';
import { BookshelfWidget } from '../widgets/BookshelfWidget';
import { LifeBalanceWidget } from '../widgets/LifeBalanceWidget';
import { ConsistencyHeatmap } from '../widgets/ConsistencyHeatmap';
import { WorldConnectedWidget } from '../widgets/WorldConnectedWidget';
import { NextPrayerWidget } from '../widgets/NextPrayerWidget';
import { VisionCountdownWidget } from '../widgets/VisionCountdownWidget';
import { TodaySnapshotWidget } from '../widgets/TodaySnapshotWidget';
import { LowEnergyView } from '../LowEnergyView';

const SPAN_CLASS: Record<number, string> = {
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  8: 'lg:col-span-8',
  12: 'lg:col-span-12',
};

function renderCard(id: OverviewCardId) {
  switch (id) {
    case 'habits':
      return <HabitCardsWidget compact />;
    case 'water':
      return <WaterGlassWidget />;
    case 'sleep':
      return <SleepDialWidget />;
    case 'forest':
      return <ForestTreeWidget />;
    case 'breathe':
      return <BreatheWidget />;
    case 'bookshelf':
      return <BookshelfWidget />;
    case 'balance':
      return <LifeBalanceWidget />;
    case 'heatmap':
      return <ConsistencyHeatmap weeks={38} />;
    case 'world':
      return <WorldConnectedWidget />;
    case 'nextPrayer':
      return <NextPrayerWidget />;
    case 'visionCountdown':
      return <VisionCountdownWidget />;
    case 'today':
      return <TodaySnapshotWidget />;
    default:
      return null;
  }
}

export function OverviewView() {
  const { state, setCustomizeOpen } = usePlanner();
  if (state.lowEnergyMode) return <LowEnergyView />;
  const visibleCards = state.overviewCards.filter((c) => c.visible);

  return (
    <div className="space-y-5 anim-fade-in">
      <SkyGardenHero />

      {visibleCards.length === 0 ? (
        <div className="bento-card p-10 text-center space-y-3">
          <p className="font-serif-display text-2xl text-[var(--ink)]">
            A calm, empty canvas
          </p>
          <p className="text-[14px] text-[var(--mute)]">
            All Overview cards are hidden. Turn any back on whenever you like.
          </p>
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="pg-btn rounded-full px-5 py-2 text-[13.5px]"
          >
            Customize Overview
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {visibleCards.map((card) => (
            <div
              key={card.id}
              className={`min-w-0 ${SPAN_CLASS[card.span] ?? 'lg:col-span-6'}`}
            >
              {renderCard(card.id)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
