'use client';

import React from 'react';
import { CloudRain, Flame, Volume2, VolumeX, Waves } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import type { SoundscapeKind } from '@/types/planner';

const SOUNDS: { id: SoundscapeKind; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'rain', label: 'Rain', icon: CloudRain },
  { id: 'fireplace', label: 'Fireplace', icon: Flame },
  { id: 'brown', label: 'Brown', icon: Waves },
];

export function SoundscapeBar() {
  const { soundscape, soundVolume, setSoundscape, setSoundVolume } = usePlanner();

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 border-t border-[var(--line)]">
      {SOUNDS.map(({ id, label, icon: Icon }) => {
        const active = soundscape === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setSoundscape(active ? 'off' : id)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] transition-all ${
              active
                ? 'bg-[var(--gold)]/20 border border-[var(--gold)]/70 text-[var(--ink)]'
                : 'border border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)]'
            }`}
            title={`Toggle ${label} soundscape`}
          >
            <Icon className="h-3 w-3" />
            <span>{label}</span>
          </button>
        );
      })}
      {soundscape !== 'off' && (
        <div className="flex items-center gap-1.5 pl-1">
          <button
            type="button"
            onClick={() => setSoundscape('off')}
            className="text-[var(--mute)] hover:text-[var(--ink)]"
            aria-label="Mute soundscape"
          >
            {soundVolume <= 0.01 ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={soundVolume}
            onChange={(e) => setSoundVolume(Number(e.target.value))}
            aria-label="Soundscape volume"
            className="w-16 accent-[var(--gold)]"
          />
        </div>
      )}
    </div>
  );
}
