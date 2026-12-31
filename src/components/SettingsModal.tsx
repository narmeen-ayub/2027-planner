'use client';

import React, { useState } from 'react';
import { Cloud, Copy, LogOut, Plus, Trash2, Upload, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import {
  AI_PROVIDER_META,
  AREA_COLOR_SWATCHES,
  createId,
  mergeWithDefaults,
} from '@/lib/defaults';
import type { AIProviderId, PlannerState } from '@/types/planner';

type SettingsTab = 'profile' | 'areas' | 'ai' | 'cloud' | 'backup';

export function SettingsModal() {
  const {
    state,
    updateState,
    settingsOpen,
    setSettingsOpen,
    resetAll,
    replayIntro,
    toast,
    supabaseEnabled,
    user,
    signInWithGoogle,
    signOut,
    calendarConnected,
    gmailConnected,
    refreshGoogle,
    disconnectGoogle,
  } = usePlanner();

  const [tab, setTab] = useState<SettingsTab>('profile');
  const [newAreaName, setNewAreaName] = useState('');
  const [restoreText, setRestoreText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  if (!settingsOpen) return null;

  const addLifeArea = () => {
    const trimmed = newAreaName.trim();
    if (!trimmed) return;
    const color =
      AREA_COLOR_SWATCHES[state.lifeAreas.length % AREA_COLOR_SWATCHES.length];
    const id =
      trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '_') +
      '_' +
      createId().slice(0, 3);
    updateState((prev) => ({
      ...prev,
      lifeAreas: [...prev.lifeAreas, { id, name: trimmed, color }],
      rates: { ...prev.rates, [id]: 6 },
      vision: {
        ...prev.vision,
        boards: {
          ...prev.vision.boards,
          [id]: { affirmation: '', images: [null, null, null, null, null, null] },
        },
      },
    }));
    setNewAreaName('');
    toast(`Added life area: ${trimmed}`);
  };

  const removeArea = (id: string) => {
    if (state.lifeAreas.length <= 1) {
      toast('Keep at least one life area.');
      return;
    }
    updateState((prev) => ({
      ...prev,
      lifeAreas: prev.lifeAreas.filter((a) => a.id !== id),
    }));
  };

  const copyBackup = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(state));
      toast('Backup JSON copied to clipboard.');
    } catch {
      toast('Copy blocked by browser.');
    }
  };

  const restoreBackup = () => {
    try {
      const parsed = JSON.parse(restoreText) as Partial<PlannerState>;
      const merged = mergeWithDefaults(parsed);
      updateState(() => merged);
      setRestoreText('');
      toast('Backup restored.');
    } catch {
      toast('Invalid JSON backup.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-sm"
        onClick={() => setSettingsOpen(false)}
      />
      <div
        className="anim-fade-in relative z-10 flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-[26px] border border-[var(--glass-b)] shadow-2xl"
        style={{ background: 'var(--card-solid)' }}
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
          <h2 className="font-serif-display text-2xl text-[var(--ink)]">Settings</h2>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1 overflow-x-auto border-b border-[var(--line)] px-6 py-2.5 no-scrollbar">
          {(
            [
              ['profile', 'Profile'],
              ['areas', 'Life areas'],
              ['ai', 'AI Concierge'],
              ['cloud', 'Cloud & Google'],
              ['backup', 'Backup'],
            ] as [SettingsTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] transition-colors ${
                tab === id
                  ? 'pg-btn font-medium'
                  : 'text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {tab === 'profile' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-[12.5px] text-[var(--mute)]">First name</span>
                  <input
                    className="input-field w-full"
                    value={state.name}
                    onChange={(e) =>
                      updateState((s) => ({ ...s, name: e.target.value }))
                    }
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12.5px] text-[var(--mute)]">Word of 2027</span>
                  <input
                    className="input-field w-full"
                    value={state.word}
                    onChange={(e) =>
                      updateState((s) => ({ ...s, word: e.target.value }))
                    }
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-[12.5px] text-[var(--mute)]">Intention</span>
                <textarea
                  className="input-field min-h-[76px] w-full resize-none"
                  value={state.intention}
                  onChange={(e) =>
                    updateState((s) => ({ ...s, intention: e.target.value }))
                  }
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-[12.5px] text-[var(--mute)]">
                    Daily water goal (glasses)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    className="input-field w-full"
                    value={state.waterGoal}
                    onChange={(e) =>
                      updateState((s) => ({
                        ...s,
                        waterGoal: Math.max(1, Number(e.target.value) || 8),
                      }))
                    }
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12.5px] text-[var(--mute)]">Currency</span>
                  <select
                    className="input-field w-full"
                    value={state.currency}
                    onChange={(e) =>
                      updateState((s) => ({ ...s, currency: e.target.value }))
                    }
                  >
                    {['$', '€', '£', 'PKR', 'AED', 'CHF'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="border-t border-[var(--line)] pt-4 space-y-3">
                <div className="bento-label">Gentle daily nudges</div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--card2)] px-3 py-2 text-[13px]">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={state.nudges.morningEnabled}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          if (checked && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
                            Notification.requestPermission().catch(() => {});
                          }
                          updateState((s) => ({
                            ...s,
                            nudges: { ...s.nudges, morningEnabled: checked },
                          }));
                        }}
                        className="accent-[var(--gold)]"
                      />
                      Morning
                    </span>
                    <input
                      type="time"
                      value={state.nudges.morningTime}
                      onChange={(e) =>
                        updateState((s) => ({
                          ...s,
                          nudges: { ...s.nudges, morningTime: e.target.value },
                        }))
                      }
                      className="bg-transparent text-[13px] outline-none"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--card2)] px-3 py-2 text-[13px]">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={state.nudges.eveningEnabled}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          if (checked && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
                            Notification.requestPermission().catch(() => {});
                          }
                          updateState((s) => ({
                            ...s,
                            nudges: { ...s.nudges, eveningEnabled: checked },
                          }));
                        }}
                        className="accent-[var(--gold)]"
                      />
                      Evening
                    </span>
                    <input
                      type="time"
                      value={state.nudges.eveningTime}
                      onChange={(e) =>
                        updateState((s) => ({
                          ...s,
                          nudges: { ...s.nudges, eveningTime: e.target.value },
                        }))
                      }
                      className="bg-transparent text-[13px] outline-none"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    replayIntro();
                  }}
                  className="glass-btn rounded-full px-4 py-2 text-[13.5px]"
                >
                  Play opening animation
                </button>
              </div>
            </>
          )}

          {tab === 'areas' && (
            <div className="space-y-3">
              <p className="text-[13px] text-[var(--mute)]">
                Customize your life pillars. Changes apply to Habits, Goals, Vision Board, and Life Balance rings.
              </p>
              <div className="space-y-2">
                {state.lifeAreas.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--card2)] px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const idx = AREA_COLOR_SWATCHES.indexOf(a.color);
                        const nextColor =
                          AREA_COLOR_SWATCHES[(idx + 1) % AREA_COLOR_SWATCHES.length];
                        updateState((s) => ({
                          ...s,
                          lifeAreas: s.lifeAreas.map((x) =>
                            x.id === a.id ? { ...x, color: nextColor } : x
                          ),
                        }));
                      }}
                      className="h-5 w-5 shrink-0 rounded-full ring-2 ring-white/20"
                      style={{ backgroundColor: a.color }}
                      title="Cycle color"
                    />
                    <input
                      className="flex-1 bg-transparent text-[14.5px] text-[var(--ink)] outline-none"
                      value={a.name}
                      onChange={(e) =>
                        updateState((s) => ({
                          ...s,
                          lifeAreas: s.lifeAreas.map((x) =>
                            x.id === a.id ? { ...x, name: e.target.value } : x
                          ),
                        }))
                      }
                    />
                    <button
                      type="button"
                      onClick={() => removeArea(a.id)}
                      className="text-[var(--mute)] hover:text-rose-400"
                      aria-label={`Remove ${a.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  className="input-field flex-1"
                  placeholder="Add new area (e.g. Creativity)"
                  value={newAreaName}
                  onChange={(e) => setNewAreaName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addLifeArea();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={addLifeArea}
                  className="pg-btn flex items-center gap-1 rounded-xl px-4 text-[13.5px]"
                >
                  <Plus className="h-4 w-4" /> Add
                </button>
              </div>
            </div>
          )}

          {tab === 'ai' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <span className="text-[12.5px] text-[var(--mute)]">Provider</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['gemini', 'claude', 'openai'] as AIProviderId[]).map((pid) => (
                    <button
                      key={pid}
                      type="button"
                      onClick={() =>
                        updateState((s) => ({
                          ...s,
                          ai: {
                            ...s.ai,
                            provider: pid,
                            model: AI_PROVIDER_META[pid].defaultModel,
                          },
                        }))
                      }
                      className={`rounded-xl border px-3 py-2.5 text-[13.5px] font-medium transition-all ${
                        state.ai.provider === pid
                          ? 'border-[var(--gold)] bg-[var(--card2)] text-[var(--ink)]'
                          : 'border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {AI_PROVIDER_META[pid].name.split(' ').slice(-1)[0]}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-[12.5px] text-[var(--mute)]">Model</span>
                <select
                  className="input-field w-full"
                  value={state.ai.model}
                  onChange={(e) =>
                    updateState((s) => ({
                      ...s,
                      ai: { ...s.ai, model: e.target.value },
                    }))
                  }
                >
                  {AI_PROVIDER_META[state.ai.provider].models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[12.5px] text-[var(--mute)]">
                  Personal API key (optional — overrides server env key)
                </span>
                <input
                  type="password"
                  className="input-field w-full font-mono text-[13px]"
                  placeholder={AI_PROVIDER_META[state.ai.provider].keyPlaceholder}
                  value={state.ai.apiKey}
                  onChange={(e) =>
                    updateState((s) => ({
                      ...s,
                      ai: { ...s.ai, apiKey: e.target.value },
                    }))
                  }
                />
              </label>

              <div className="space-y-2 pt-1">
                <span className="text-[12.5px] text-[var(--mute)]">
                  Include in Concierge context
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateState((s) => ({
                        ...s,
                        ai: { ...s.ai, includeCalendar: !s.ai.includeCalendar },
                      }))
                    }
                    className={`rounded-full px-4 py-1.5 text-[13px] ${
                      state.ai.includeCalendar ? 'pg-btn' : 'glass-btn text-[var(--mute)]'
                    }`}
                  >
                    Google Calendar {state.ai.includeCalendar ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((s) => ({
                        ...s,
                        ai: { ...s.ai, includeGmail: !s.ai.includeGmail },
                      }))
                    }
                    className={`rounded-full px-4 py-1.5 text-[13px] ${
                      state.ai.includeGmail ? 'pg-btn' : 'glass-btn text-[var(--mute)]'
                    }`}
                  >
                    Gmail summary {state.ai.includeGmail ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'cloud' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-4 space-y-2">
                <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--ink)]">
                  <Cloud className="h-4 w-4 text-[var(--accent)]" />
                  <span>Supabase Cloud Sync & Google OAuth</span>
                </div>
                {!supabaseEnabled ? (
                  <p className="text-[13px] leading-relaxed text-[var(--mute)]">
                    Currently running in <strong>local-first mode</strong>. Add{' '}
                    <code className="rounded bg-black/20 px-1.5 py-0.5 text-[12px]">
                      NEXT_PUBLIC_SUPABASE_URL
                    </code>{' '}
                    and{' '}
                    <code className="rounded bg-black/20 px-1.5 py-0.5 text-[12px]">
                      NEXT_PUBLIC_SUPABASE_ANON_KEY
                    </code>{' '}
                    to <code className="text-[12px]">.env.local</code> and run{' '}
                    <code className="text-[12px]">supabase/schema.sql</code> to enable cloud sync,
                    Google Calendar, and Gmail.
                  </p>
                ) : user ? (
                  <div className="space-y-3">
                    <p className="text-[13px] text-[var(--mute)]">
                      Signed in as <strong className="text-[var(--ink)]">{user.email}</strong>
                    </p>
                    <div className="flex flex-wrap gap-2 text-[12.5px]">
                      <span
                        className={`rounded-full px-3 py-1 ${
                          calendarConnected
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-[var(--card)] text-[var(--mute)]'
                        }`}
                      >
                        Calendar: {calendarConnected ? 'Connected' : 'Not linked'}
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 ${
                          gmailConnected
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-[var(--card)] text-[var(--mute)]'
                        }`}
                      >
                        Gmail: {gmailConnected ? 'Connected' : 'Not linked'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={refreshGoogle}
                        className="glass-btn rounded-full px-4 py-1.5 text-[13px]"
                      >
                        Refresh Google
                      </button>
                      {(calendarConnected || gmailConnected) && (
                        <button
                          type="button"
                          onClick={disconnectGoogle}
                          className="glass-btn rounded-full px-4 py-1.5 text-[13px]"
                        >
                          Disconnect Calendar/Gmail
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={signOut}
                        className="glass-btn flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] text-rose-300"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Sign out
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    <p className="text-[13px] text-[var(--mute)]">
                      Sign in with Google to sync your planner across laptop & phone and enable
                      read-only Calendar & Gmail widgets.
                    </p>
                    <button
                      type="button"
                      onClick={signInWithGoogle}
                      className="gold-btn rounded-full px-5 py-2 text-[13.5px] font-medium"
                    >
                      Sign in with Google
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'backup' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyBackup}
                  className="pg-btn flex items-center gap-2 rounded-full px-4 py-2 text-[13.5px]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy JSON backup
                </button>
              </div>
              <div className="space-y-2">
                <span className="text-[12.5px] text-[var(--mute)]">
                  Restore from JSON backup
                </span>
                <textarea
                  className="input-field min-h-[100px] w-full font-mono text-[12px]"
                  placeholder="Paste your copied backup JSON here…"
                  value={restoreText}
                  onChange={(e) => setRestoreText(e.target.value)}
                />
                <button
                  type="button"
                  onClick={restoreBackup}
                  disabled={!restoreText.trim()}
                  className="glass-btn flex items-center gap-2 rounded-full px-4 py-2 text-[13px] disabled:opacity-40"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Restore backup
                </button>
              </div>
              <div className="border-t border-[var(--line)] pt-4">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="text-[13px] text-rose-400 hover:underline"
                  >
                    Erase everything & restart onboarding
                  </button>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="text-[13px] text-rose-300">
                      This clears all local planner data.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        setSettingsOpen(false);
                        resetAll();
                      }}
                      className="rounded-full bg-rose-600 px-4 py-1.5 text-[12.5px] font-medium text-white"
                    >
                      Confirm reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="text-[12.5px] text-[var(--mute)]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
