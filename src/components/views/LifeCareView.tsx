'use client';

import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Heart,
  Minus,
  Plane,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { ThemedSelect } from '../ThemedSelect';
import { SUPPLEMENT_COLORS, createId } from '@/lib/defaults';
import { dateKey, daysDiff, getCycleInfo, parseDateKey, todayDate } from '@/lib/dates';
import type { LifeAdminKind } from '@/types/planner';

type CareTab = 'all' | 'cycle' | 'admin' | 'people' | 'health';

const TRIP_GRADIENTS = [
  'linear-gradient(155deg, var(--p1), var(--p2))',
  'linear-gradient(155deg, #5d8494, #26434f)',
  'linear-gradient(155deg, #b88c52, #5e4124)',
  'linear-gradient(155deg, #7d5ca8, #372258)',
];

const ADMIN_KINDS: { id: LifeAdminKind; label: string }[] = [
  { id: 'bill', label: 'Bill' },
  { id: 'subscription', label: 'Subscription' },
  { id: 'appointment', label: 'Appointment' },
  { id: 'renewal', label: 'Renewal' },
];

export function LifeCareView() {
  const { state, updateState, emitXp, toast } = usePlanner();
  const lc = state.lifeCare;
  const cur = state.currency || '$';
  const today = todayDate();
  const tk = dateKey(today);
  const cycle = getCycleInfo(state, today);

  const [tab, setTab] = useState<CareTab>('all');

  // Admin forms
  const [adminKind, setAdminKind] = useState<LifeAdminKind>('bill');
  const [adminTitle, setAdminTitle] = useState('');
  const [adminDate, setAdminDate] = useState('');
  const [adminAmt, setAdminAmt] = useState('');
  const [adminRecur, setAdminRecur] = useState(false);

  // Birthday form & lit candles
  const [bdName, setBdName] = useState('');
  const [bdDate, setBdDate] = useState('');
  const [litIds, setLitIds] = useState<Set<string>>(new Set());

  // People form
  const [pplName, setPplName] = useState('');
  const [pplGesture, setPplGesture] = useState('');

  // Trips form & flip state
  const [trName, setTrName] = useState('');
  const [trDate, setTrDate] = useState('');
  const [flippedTrips, setFlippedTrips] = useState<Set<string>>(new Set());

  // Supplement modal & AI camera scan
  const [supModal, setSupModal] = useState(false);
  const [supName, setSupName] = useState('');
  const [supTime, setSupTime] = useState('08:00');
  const [supDose, setSupDose] = useState('');
  const [scanning, setScanning] = useState(false);
  const scanInputRef = useRef<HTMLInputElement | null>(null);

  const show = (section: Exclude<CareTab, 'all'>) => tab === 'all' || tab === section;

  const togglePeriodToday = () => {
    const nextVal = !cycle.isPeriod;
    updateState((prev) => ({
      ...prev,
      lifeCare: {
        ...prev.lifeCare,
        cycle: {
          ...prev.lifeCare.cycle,
          periodDays: {
            ...prev.lifeCare.cycle.periodDays,
            [tk]: nextVal,
          },
          lastPeriodStart:
            nextVal && !prev.lifeCare.cycle.lastPeriodStart
              ? tk
              : prev.lifeCare.cycle.lastPeriodStart,
        },
      },
    }));
    toast(
      nextVal
        ? 'Period day logged — Spiritual grace mode & gentle view synced.'
        : 'Period day cleared for today.'
    );
  };

  const daysUntilBirthday = (dateStr: string) => {
    const o = parseDateKey(dateStr);
    let next = new Date(today.getFullYear(), o.getMonth(), o.getDate());
    if (next < today) next = new Date(today.getFullYear() + 1, o.getMonth(), o.getDate());
    return daysDiff(today, next);
  };

  const addAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      lifeCare: {
        ...prev.lifeCare,
        adminItems: [
          ...prev.lifeCare.adminItems,
          {
            id: createId(),
            kind: adminKind,
            title: adminTitle.trim(),
            dueDate: adminDate || tk,
            amount: adminAmt ? Number(adminAmt) : undefined,
            recurring: adminRecur,
            done: false,
          },
        ],
      },
    }));
    setAdminTitle('');
    setAdminDate('');
    setAdminAmt('');
    setAdminRecur(false);
  };

  const addBirthday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bdName.trim() || !bdDate) return;
    updateState((prev) => ({
      ...prev,
      lifeCare: {
        ...prev.lifeCare,
        birthdays: [
          ...prev.lifeCare.birthdays,
          { id: createId(), name: bdName.trim(), date: bdDate },
        ],
      },
    }));
    setBdName('');
    setBdDate('');
  };

  const addPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pplName.trim()) return;
    updateState((prev) => ({
      ...prev,
      lifeCare: {
        ...prev.lifeCare,
        people: [
          ...prev.lifeCare.people,
          {
            id: createId(),
            name: pplName.trim(),
            gesture: pplGesture.trim() || 'Send a warm note',
            cadenceDays: 7,
            lastConnected: '',
          },
        ],
      },
    }));
    setPplName('');
    setPplGesture('');
  };

  const addTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trName.trim() || !trDate) return;
    updateState((prev) => ({
      ...prev,
      lifeCare: {
        ...prev.lifeCare,
        trips: [
          ...prev.lifeCare.trips,
          {
            id: createId(),
            name: trName.trim(),
            date: trDate,
            packing: [
              { id: createId(), text: 'Passport / ID', done: false },
              { id: createId(), text: 'Chargers', done: false },
              { id: createId(), text: 'Daily essentials', done: false },
            ],
          },
        ],
      },
    }));
    setTrName('');
    setTrDate('');
  };

  const saveSupplement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) return;
    const [c1, c2] = SUPPLEMENT_COLORS[lc.supplements.length % SUPPLEMENT_COLORS.length];
    updateState((prev) => ({
      ...prev,
      lifeCare: {
        ...prev.lifeCare,
        supplements: [
          ...prev.lifeCare.supplements,
          {
            id: createId(),
            name: supName.trim(),
            time: supTime,
            dose: supDose.trim(),
            c1,
            c2,
          },
        ],
      },
    }));
    setSupName('');
    setSupDose('');
    setSupModal(false);
  };

  const onScanLabel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    toast('Reading supplement label…');
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          resolve(result.includes(',') ? result.split(',')[1] : result);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (state.ai.apiKey?.trim()) headers['x-ai-api-key'] = state.ai.apiKey.trim();
      const res = await fetch('/api/ai/vision', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt:
            'Read this supplement label. Reply with JSON only: {"name":"product name","dose":"serving size as printed"}. Copy only what is printed, no medical advice.',
          imageBase64: base64,
          mimeType: file.type || 'image/jpeg',
          provider: state.ai.provider,
          model: state.ai.model,
        }),
      });
      if (!res.ok) throw new Error('Vision unavailable');
      const data = await res.json();
      const match = String(data.text || '').match(/\{[\s\S]*\}/);
      const parsed = match ? JSON.parse(match[0]) : {};
      setSupName(String(parsed.name || '').slice(0, 60));
      setSupDose(String(parsed.dose || '').slice(0, 60));
      setSupModal(true);
    } catch {
      toast('Add an AI key in Settings to scan labels — or type it in.');
      setSupModal(true);
    } finally {
      setScanning(false);
      if (scanInputRef.current) scanInputRef.current.value = '';
    }
  };

  // Cycle ring math
  const cyclePct = cycle.cycleDay
    ? Math.min(1, cycle.cycleDay / Math.max(20, lc.cycle.cycleLength || 28))
    : 0;
  const cycleLen = 2 * Math.PI * 56;
  const stepsToday = lc.steps[tk] ?? 0;
  const stepGoal = lc.stepGoal || 8000;
  const stepPct = Math.min(1, stepsToday / stepGoal);
  const stepLen = 2 * Math.PI * 52;
  const workoutDone = Boolean(lc.workouts[tk]);

  const sortedBirthdays = [...lc.birthdays].sort(
    (a, b) => daysUntilBirthday(a.date) - daysUntilBirthday(b.date)
  );
  const sortedAdmin = [...lc.adminItems].sort((a, b) =>
    a.done === b.done ? a.dueDate.localeCompare(b.dueDate) : a.done ? 1 : -1
  );

  return (
    <div className="space-y-5 anim-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="bento-label text-[var(--gold)]">2027 Planner · Life &amp; Care</div>
          <h1 className="font-serif-display mt-1 text-3xl sm:text-4xl text-[var(--ink)]">
            Life &amp; Care
          </h1>
          <p className="mt-1 text-[14.5px] text-[var(--mute)]">
            Everything personal tucked neatly in one calm sanctuary — keeping Overview peaceful.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-full border border-[var(--line)] bg-[var(--card2)] p-1">
          {(
            [
              ['all', 'All'],
              ['cycle', 'Cycle & Energy'],
              ['admin', 'Life Admin'],
              ['people', 'People & Trips'],
              ['health', 'Health & Supps'],
            ] as [CareTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-full px-3.5 py-1.5 text-[12.5px] transition-all ${
                tab === id ? 'pg-btn font-medium' : 'text-[var(--mute)] hover:text-[var(--ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* CYCLE & ENERGY SYNC */}
      {show('cycle') && (
        <div className="bento-card p-6 grid grid-cols-1 gap-6 md:grid-cols-[160px_1fr] items-center">
          <svg viewBox="0 0 140 140" className="mx-auto h-[142px] w-[142px]">
            <circle cx="70" cy="70" r="56" fill="none" stroke="var(--line)" strokeWidth="10" />
            <circle
              cx="70"
              cy="70"
              r="56"
              fill="none"
              stroke={cycle.isPeriod ? 'var(--accent)' : 'var(--gold)'}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${(cycleLen * Math.max(0.02, cyclePct)).toFixed(1)} ${cycleLen.toFixed(1)}`}
              transform="rotate(-90 70 70)"
            />
            <text
              x="70"
              y="66"
              textAnchor="middle"
              className="font-serif-display"
              fontSize="24"
              fill="var(--ink)"
            >
              {cycle.cycleDay ? `Day ${cycle.cycleDay}` : 'Cycle'}
            </text>
            <text x="70" y="87" textAnchor="middle" fontSize="11.5" fill="var(--mute)">
              {cycle.phase}
            </text>
          </svg>

          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-serif-display text-2xl text-[var(--ink)]">
                  Cycle &amp; Energy Sync
                </h2>
                <p className="mt-1 text-[14px] text-[var(--mute)]">{cycle.energyHint}</p>
              </div>
              <button
                type="button"
                onClick={togglePeriodToday}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium transition-all ${
                  cycle.isPeriod ? 'pg-btn' : 'glass-btn text-[var(--ink)]'
                }`}
              >
                <Heart className="h-3.5 w-3.5" />
                {cycle.isPeriod ? 'Period day logged today' : 'Log period day today'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block space-y-1 text-[12px] text-[var(--mute)]">
                Last period start
                <input
                  type="date"
                  className="input-field w-full py-2 text-[13.5px]"
                  value={lc.cycle.lastPeriodStart}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      lifeCare: {
                        ...prev.lifeCare,
                        cycle: { ...prev.lifeCare.cycle, lastPeriodStart: e.target.value },
                      },
                    }))
                  }
                />
              </label>
              <label className="block space-y-1 text-[12px] text-[var(--mute)]">
                Cycle length (days)
                <input
                  type="number"
                  min={20}
                  max={45}
                  className="input-field w-full py-2 text-[13.5px]"
                  value={lc.cycle.cycleLength}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      lifeCare: {
                        ...prev.lifeCare,
                        cycle: {
                          ...prev.lifeCare.cycle,
                          cycleLength: Number(e.target.value) || 28,
                        },
                      },
                    }))
                  }
                />
              </label>
              <label className="block space-y-1 text-[12px] text-[var(--mute)]">
                Period length (days)
                <input
                  type="number"
                  min={2}
                  max={10}
                  className="input-field w-full py-2 text-[13.5px]"
                  value={lc.cycle.periodLength}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      lifeCare: {
                        ...prev.lifeCare,
                        cycle: {
                          ...prev.lifeCare.cycle,
                          periodLength: Number(e.target.value) || 5,
                        },
                      },
                    }))
                  }
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* LIFE ADMIN & BIRTHDAYS */}
      {show('admin') && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="bento-card lg:col-span-7 p-5 space-y-4">
            <h2 className="bento-label">Bills, subscriptions &amp; renewals</h2>
            <div className="divide-y divide-[var(--line)] max-h-[280px] overflow-y-auto pr-1">
              {sortedAdmin.length === 0 ? (
                <p className="py-5 text-[14px] text-[var(--mute)]">
                  Keep bills, renewals, subscriptions, and appointments in one calm list.
                </p>
              ) : (
                sortedAdmin.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 py-2.5 text-[14px]">
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          lifeCare: {
                            ...prev.lifeCare,
                            adminItems: prev.lifeCare.adminItems.map((x) =>
                              x.id === item.id ? { ...x, done: !x.done } : x
                            ),
                          },
                        }))
                      }
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        item.done
                          ? 'border-[var(--gold)] bg-[var(--gold)] text-[#1a1410]'
                          : 'border-[var(--gold)]/70'
                      }`}
                    >
                      {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className={item.done ? 'line-through text-[var(--mute)]' : 'text-[var(--ink)]'}>
                        {item.title}
                      </div>
                      <div className="text-[11.5px] text-[var(--mute)] capitalize">
                        {item.kind} · {item.dueDate}
                        {item.recurring ? ' · recurring' : ''}
                      </div>
                    </div>
                    {item.amount ? (
                      <span className="tabular-nums text-[13.5px] text-[var(--gold)]">
                        {cur}
                        {item.amount.toLocaleString()}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          lifeCare: {
                            ...prev.lifeCare,
                            adminItems: prev.lifeCare.adminItems.filter((x) => x.id !== item.id),
                          },
                        }))
                      }
                      className="text-[var(--mute)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={addAdmin} className="flex flex-wrap gap-2">
              <ThemedSelect
                value={adminKind}
                onChange={(v) => setAdminKind(v as LifeAdminKind)}
                ariaLabel="Admin item type"
                className="w-auto min-w-[132px] py-2 text-[13px]"
                options={ADMIN_KINDS.map((k) => ({
                  value: k.id,
                  label: k.label,
                }))}
              />
              <input
                className="input-field min-w-[140px] flex-1 py-2 text-[13.5px]"
                placeholder="e.g. Cloud storage renewal"
                value={adminTitle}
                onChange={(e) => setAdminTitle(e.target.value)}
              />
              <input
                type="date"
                className="input-field w-auto py-2 text-[13px]"
                value={adminDate}
                onChange={(e) => setAdminDate(e.target.value)}
              />
              <input
                type="number"
                min={0}
                className="input-field w-24 py-2 text-[13px]"
                placeholder={cur}
                value={adminAmt}
                onChange={(e) => setAdminAmt(e.target.value)}
              />
              <label className="flex items-center gap-1.5 text-[12px] text-[var(--mute)] px-1">
                <input
                  type="checkbox"
                  checked={adminRecur}
                  onChange={(e) => setAdminRecur(e.target.checked)}
                  className="accent-[var(--gold)]"
                />
                Recur
              </label>
              <button type="submit" className="pg-btn rounded-xl px-4 py-2 text-[13.5px]">
                Add
              </button>
            </form>
          </div>

          {/* Birthdays with lightable cake */}
          <div className="bento-card lg:col-span-5 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="bento-label">Birthdays</h2>
              <span className="text-[11.5px] text-[var(--mute)]">Tap cake to light</span>
            </div>
            <div className="divide-y divide-[var(--line)] max-h-[260px] overflow-y-auto pr-1">
              {sortedBirthdays.length === 0 ? (
                <p className="py-5 text-[14px] text-[var(--mute)]">
                  Add the people you never want to forget.
                </p>
              ) : (
                sortedBirthdays.map((b) => {
                  const days = daysUntilBirthday(b.date);
                  const lit = litIds.has(b.id);
                  return (
                    <div key={b.id} className="flex items-center gap-3 py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setLitIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(b.id)) next.delete(b.id);
                            else next.add(b.id);
                            return next;
                          })
                        }
                        className="h-12 w-14 shrink-0"
                        aria-label={`Light ${b.name}'s cake`}
                      >
                        <svg viewBox="0 0 64 56" className="h-full w-full">
                          {[16, 26, 38, 48].map((x, i) => (
                            <g key={x}>
                              {lit && (
                                <path
                                  d={`M${x} 6q3 4 0 7q-3-3 0-7z`}
                                  fill="#ffcf6b"
                                  className="anim-candle"
                                />
                              )}
                              <rect
                                x={x - 1.4}
                                y="14"
                                width="2.8"
                                height="10"
                                rx="1"
                                fill={['#e398a6', '#e8c99a', '#a899e0', '#7db896'][i]}
                              />
                            </g>
                          ))}
                          <rect x="8" y="24" width="48" height="14" rx="4" fill="#f3e6d6" />
                          <rect x="4" y="36" width="56" height="12" rx="4" fill="var(--gold)" />
                        </svg>
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-[var(--ink)] truncate">{b.name}</div>
                        <div className="text-[12px] text-[var(--mute)]">
                          {parseDateKey(b.date).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'long',
                          })}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-serif-display text-2xl leading-none text-[var(--ink)]">
                          {days === 0 ? '✦' : days}
                        </div>
                        <div className="text-[11px] text-[var(--mute)]">
                          {days === 0 ? 'today' : days === 1 ? 'day' : 'days'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            lifeCare: {
                              ...prev.lifeCare,
                              birthdays: prev.lifeCare.birthdays.filter((x) => x.id !== b.id),
                            },
                          }))
                        }
                        className="text-[var(--mute)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
            <form onSubmit={addBirthday} className="flex flex-wrap gap-2">
              <input
                className="input-field min-w-[120px] flex-1 py-2 text-[13.5px]"
                placeholder="Name"
                value={bdName}
                onChange={(e) => setBdName(e.target.value)}
              />
              <input
                type="date"
                className="input-field w-auto py-2 text-[13px]"
                value={bdDate}
                onChange={(e) => setBdDate(e.target.value)}
              />
              <button type="submit" className="pg-btn rounded-xl px-4 py-2 text-[13.5px]">
                Add
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PEOPLE I LOVE & TRIPS */}
      {show('people') && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="bento-card lg:col-span-5 p-5 space-y-4">
            <h2 className="bento-label">People I love</h2>
            <div className="divide-y divide-[var(--line)]">
              {lc.people.length === 0 ? (
                <p className="py-5 text-[14px] text-[var(--mute)]">
                  Add close family or friends and one small gesture to stay connected.
                </p>
              ) : (
                lc.people.map((p) => {
                  const daysSince = p.lastConnected
                    ? daysDiff(parseDateKey(p.lastConnected), today)
                    : null;
                  const overdue = daysSince !== null && daysSince >= (p.cadenceDays || 7);
                  return (
                    <div key={p.id} className="flex items-center gap-3 py-3">
                      <span
                        className="font-serif-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg text-[#f7f0e6]"
                        style={{ background: 'linear-gradient(155deg, var(--p1), var(--p2))' }}
                      >
                        {(p.name || '?')[0].toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[14.5px] font-medium text-[var(--ink)] truncate">
                          {p.name}
                        </div>
                        <div className="text-[12px] text-[var(--mute)] truncate">
                          {p.gesture} ·{' '}
                          <span className={overdue ? 'text-[var(--gold)]' : ''}>
                            {daysSince === null
                              ? 'Not yet'
                              : daysSince === 0
                              ? 'Today'
                              : `${daysSince}d ago`}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          updateState((prev) => ({
                            ...prev,
                            lifeCare: {
                              ...prev.lifeCare,
                              people: prev.lifeCare.people.map((x) =>
                                x.id === p.id ? { ...x, lastConnected: tk } : x
                              ),
                            },
                            bonusXp: (prev.bonusXp || 0) + 10,
                          }));
                          emitXp(e.currentTarget, '+10 XP · Love');
                        }}
                        className="glass-btn shrink-0 rounded-full px-3 py-1.5 text-[12px]"
                      >
                        Done today
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            lifeCare: {
                              ...prev.lifeCare,
                              people: prev.lifeCare.people.filter((x) => x.id !== p.id),
                            },
                          }))
                        }
                        className="text-[var(--mute)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
            <form onSubmit={addPerson} className="flex flex-wrap gap-2">
              <input
                className="input-field min-w-[110px] flex-1 py-2 text-[13.5px]"
                placeholder="Name"
                value={pplName}
                onChange={(e) => setPplName(e.target.value)}
              />
              <input
                className="input-field min-w-[130px] flex-1 py-2 text-[13.5px]"
                placeholder="e.g. Call or coffee"
                value={pplGesture}
                onChange={(e) => setPplGesture(e.target.value)}
              />
              <button type="submit" className="pg-btn rounded-xl px-4 py-2 text-[13.5px]">
                Add
              </button>
            </form>
          </div>

          {/* Trips & 3D Flip Packing Lists */}
          <div className="bento-card lg:col-span-7 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="bento-label">Trips &amp; packing</h2>
              <span className="text-[11.5px] text-[var(--mute)]">Tap card to flip</span>
            </div>

            {lc.trips.length === 0 ? (
              <p className="py-5 text-[14px] text-[var(--mute)]">
                Add your next getaway for a countdown and flip-card packing checklist.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {lc.trips.map((trip, i) => {
                  const days = daysDiff(today, parseDateKey(trip.date));
                  const packed = trip.packing.filter((p) => p.done).length;
                  const flipped = flippedTrips.has(trip.id);
                  return (
                    <div
                      key={trip.id}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('input,label,button')) return;
                        setFlippedTrips((prev) => {
                          const next = new Set(prev);
                          if (next.has(trip.id)) next.delete(trip.id);
                          else next.add(trip.id);
                          return next;
                        });
                      }}
                      className={`flip-card min-h-[210px] cursor-pointer ${flipped ? 'flipped' : ''}`}
                    >
                      <div className="flip-inner min-h-[210px]">
                        <div
                          className="flip-front flex flex-col justify-between p-5 text-[#fff6ea]"
                          style={{ background: TRIP_GRADIENTS[i % TRIP_GRADIENTS.length] }}
                        >
                          <div className="flex items-center justify-between">
                            <Plane className="h-5 w-5 opacity-85" />
                            <span className="text-[11.5px] opacity-85">
                              {packed}/{trip.packing.length} packed
                            </span>
                          </div>
                          <div>
                            <div className="font-serif-display text-4xl leading-none">
                              {days < 0 ? 'Done' : days}
                            </div>
                            <div className="text-[12px] opacity-80">
                              {days < 0 ? '' : days === 1 ? 'day to go' : 'days to go'}
                            </div>
                            <div className="font-serif-display mt-2 text-2xl">
                              {trip.name}
                            </div>
                          </div>
                        </div>

                        <div className="flip-back flex flex-col justify-between p-4">
                          <div className="space-y-1.5 overflow-y-auto max-h-[140px]">
                            <div className="flex items-center justify-between pb-1">
                              <span className="font-medium text-[14px] text-[var(--ink)]">
                                {trip.name}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateState((prev) => ({
                                    ...prev,
                                    lifeCare: {
                                      ...prev.lifeCare,
                                      trips: prev.lifeCare.trips.filter((x) => x.id !== trip.id),
                                    },
                                  }))
                                }
                                className="text-[var(--mute)] hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            {trip.packing.map((item) => (
                              <label
                                key={item.id}
                                className="flex items-center gap-2 text-[13px] cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={item.done}
                                  className="accent-[var(--gold)]"
                                  onChange={(e) =>
                                    updateState((prev) => ({
                                      ...prev,
                                      lifeCare: {
                                        ...prev.lifeCare,
                                        trips: prev.lifeCare.trips.map((t) =>
                                          t.id === trip.id
                                            ? {
                                                ...t,
                                                packing: t.packing.map((pi) =>
                                                  pi.id === item.id
                                                    ? { ...pi, done: e.target.checked }
                                                    : pi
                                                ),
                                              }
                                            : t
                                        ),
                                      },
                                    }))
                                  }
                                />
                                <span
                                  className={
                                    item.done
                                      ? 'line-through text-[var(--mute)]'
                                      : 'text-[var(--ink)]'
                                  }
                                >
                                  {item.text}
                                </span>
                              </label>
                            ))}
                          </div>
                          <input
                            placeholder="+ Add item, Enter"
                            className="input-field mt-2 py-1.5 text-[12.5px]"
                            onKeyDown={(e) => {
                              if (e.key !== 'Enter') return;
                              e.preventDefault();
                              const v = e.currentTarget.value.trim();
                              if (!v) return;
                              e.currentTarget.value = '';
                              updateState((prev) => ({
                                ...prev,
                                lifeCare: {
                                  ...prev.lifeCare,
                                  trips: prev.lifeCare.trips.map((t) =>
                                    t.id === trip.id
                                      ? {
                                          ...t,
                                          packing: [
                                            ...t.packing,
                                            { id: createId(), text: v, done: false },
                                          ],
                                        }
                                      : t
                                  ),
                                },
                              }));
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={addTrip} className="flex flex-wrap gap-2">
              <input
                className="input-field min-w-[140px] flex-1 py-2 text-[13.5px]"
                placeholder="Where to?"
                value={trName}
                onChange={(e) => setTrName(e.target.value)}
              />
              <input
                type="date"
                className="input-field w-auto py-2 text-[13px]"
                value={trDate}
                onChange={(e) => setTrDate(e.target.value)}
              />
              <button type="submit" className="pg-btn rounded-xl px-4 py-2 text-[13.5px]">
                Add trip
              </button>
            </form>
          </div>
        </div>
      )}

      {/* HEALTH & SUPPLEMENTS */}
      {show('health') && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="bento-card lg:col-span-7 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="bento-label">Supplements &amp; daily meds</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => scanInputRef.current?.click()}
                  className="glass-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px]"
                >
                  <Camera className="h-3.5 w-3.5 text-[var(--gold)]" />
                  {scanning ? 'Scanning…' : 'Scan label with AI'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSupName('');
                    setSupDose('');
                    setSupModal(true);
                  }}
                  className="pg-btn inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[12.5px]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            </div>

            {lc.supplements.length === 0 ? (
              <p className="py-6 text-[14px] text-[var(--mute)]">
                Add vitamins or meds manually, or snap a photo of the bottle label.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {lc.supplements.map((s) => {
                  const key = `${tk}|${s.id}`;
                  const taken = Boolean(lc.supplementLog[key]);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={(e) => {
                        updateState((prev) => ({
                          ...prev,
                          lifeCare: {
                            ...prev.lifeCare,
                            supplementLog: {
                              ...prev.lifeCare.supplementLog,
                              [key]: !taken,
                            },
                          },
                        }));
                        if (!taken) emitXp(e.currentTarget, '+5 XP');
                      }}
                      className={`relative rounded-2xl border p-4 text-left transition-all ${
                        taken
                          ? 'border-[var(--gold)] bg-[var(--card2)]'
                          : 'border-[var(--line)] bg-[var(--card2)]/60 hover:border-[var(--glass-b)]'
                      }`}
                    >
                      <span
                        className="mb-3 block h-5 w-12 -rotate-12 rounded-full shadow-md"
                        style={{
                          background: `linear-gradient(90deg, ${s.c1} 50%, ${s.c2} 50%)`,
                        }}
                      />
                      <div className="font-medium text-[14px] text-[var(--ink)]">
                        {s.name}
                      </div>
                      <div className="text-[12px] text-[var(--mute)]">
                        {s.time || 'Any time'}
                        {s.dose ? ` · ${s.dose}` : ''}
                      </div>
                      {taken && (
                        <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--gold)] text-[#1a1410]">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <input
              ref={scanInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onScanLabel}
            />
          </div>

          {/* Steps Ring & Slide Workout */}
          <div className="bento-card lg:col-span-5 p-5 flex flex-col items-center justify-between space-y-4">
            <div className="flex w-full items-center justify-between">
              <h2 className="bento-label">Steps &amp; movement</h2>
              <span className="text-[12px] text-[var(--mute)]">
                {stepsToday >= stepGoal ? 'Goal met!' : `${(stepGoal - stepsToday).toLocaleString()} left`}
              </span>
            </div>

            <svg viewBox="0 0 130 130" className="h-[142px] w-[142px]">
              <circle cx="65" cy="65" r="52" fill="none" stroke="var(--line)" strokeWidth="9" />
              <circle
                cx="65"
                cy="65"
                r="52"
                fill="none"
                stroke="var(--gold)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={`${(stepLen * Math.max(0.01, stepPct)).toFixed(1)} ${stepLen.toFixed(1)}`}
                transform="rotate(-90 65 65)"
              />
              <text
                x="65"
                y="67"
                textAnchor="middle"
                className="font-serif-display"
                fontSize="24"
                fill="var(--ink)"
              >
                {stepsToday.toLocaleString()}
              </text>
              <text x="65" y="86" textAnchor="middle" fontSize="11" fill="var(--mute)">
                of {stepGoal.toLocaleString()}
              </text>
            </svg>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    lifeCare: {
                      ...prev.lifeCare,
                      steps: {
                        ...prev.lifeCare.steps,
                        [tk]: Math.max(0, stepsToday - 500),
                      },
                    },
                  }))
                }
                className="glass-btn inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-[13px]"
              >
                <Minus className="h-3.5 w-3.5" /> 500
              </button>
              <button
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    lifeCare: {
                      ...prev.lifeCare,
                      steps: {
                        ...prev.lifeCare.steps,
                        [tk]: stepsToday + 500,
                      },
                    },
                  }))
                }
                className="pg-btn inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-[13px]"
              >
                <Plus className="h-3.5 w-3.5" /> 500
              </button>
            </div>

            <button
              type="button"
              onClick={(e) => {
                updateState((prev) => ({
                  ...prev,
                  lifeCare: {
                    ...prev.lifeCare,
                    workouts: {
                      ...prev.lifeCare.workouts,
                      [tk]: !workoutDone,
                    },
                  },
                }));
                if (!workoutDone) emitXp(e.currentTarget, '+15 XP · Workout!');
              }}
              className={`flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[13.5px] font-medium transition-all ${
                workoutDone ? 'gold-btn' : 'glass-btn text-[var(--ink)]'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              {workoutDone ? 'Workout completed today' : 'Mark today’s workout done'}
            </button>
          </div>
        </div>
      )}

      {/* Supplement Modal */}
      {supModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setSupModal(false)}
          />
          <form
            onSubmit={saveSupplement}
            className="anim-fade-in relative z-10 w-full max-w-sm rounded-[26px] border border-[var(--glass-b)] p-6 shadow-2xl space-y-3.5"
            style={{ background: 'var(--card-solid)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl text-[var(--ink)]">
                Add supplement
              </h3>
              <button
                type="button"
                onClick={() => setSupModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
              Name
              <input
                className="input-field w-full"
                placeholder="e.g. Vitamin D3"
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                autoFocus
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Time
                <input
                  type="time"
                  className="input-field w-full"
                  value={supTime}
                  onChange={(e) => setSupTime(e.target.value)}
                />
              </label>
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Dose
                <input
                  className="input-field w-full"
                  placeholder="1 capsule"
                  value={supDose}
                  onChange={(e) => setSupDose(e.target.value)}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSupModal(false)}
                className="glass-btn rounded-full px-4 py-2 text-[13px]"
              >
                Cancel
              </button>
              <button type="submit" className="pg-btn rounded-full px-5 py-2 text-[13px] font-medium">
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
