'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { usePlanner, type FocusMode } from '@/context/PlannerContext';
import { createId } from '@/lib/defaults';
import {
  DOW_SHORT,
  MONTH_SHORT,
  addDays,
  dateKey,
  formatLongDay,
  mondayOf,
  pad2,
  parseDateKey,
  todayDate,
} from '@/lib/dates';
import { SoundscapeBar } from '../widgets/SoundscapeBar';
import { ThemedSelect } from '../ThemedSelect';

type SubTab = 'today' | 'week' | 'month';

export function TodayWeekView() {
  const {
    state,
    updateState,
    selectedDate,
    setSelectedDate,
    areaMap,
    calendarEvents,
    openCoach,
    toast,
    emitXp,
    focus,
    setFocusWhat,
    setFocusMode,
    setFocusPreset,
    toggleFocus,
    resetFocus,
  } = usePlanner();

  const [tab, setTab] = useState<SubTab>('today');
  const [newTime, setNewTime] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newArea, setNewArea] = useState(state.lifeAreas[0]?.id ?? 'work');
  const [ritualInputM, setRitualInputM] = useState('');
  const [ritualInputE, setRitualInputE] = useState('');
  const [closingOpen, setClosingOpen] = useState(false);
  const [rippleTask, setRippleTask] = useState<{ id: string; key: number } | null>(null);
  const [closeWin, setCloseWin] = useState('');
  const [moveUnfinished, setMoveUnfinished] = useState(true);

  const curDate = parseDateKey(selectedDate);
  const tk = dateKey(todayDate());
  const isToday = selectedDate === tk;
  const weekMon = mondayOf(curDate);
  const weekKey = dateKey(weekMon);

  const dayItems = state.items[selectedDate] ?? [];
  const dayMeta = state.days[selectedDate] ?? {
    oneThing: '',
    threeGood: ['', '', ''] as [string, string, string],
  };
  const weekMeta = state.weeks[weekKey] ?? {
    big3: ['', '', ''] as [string, string, string],
    wins: '',
    lesson: '',
    handoff: '',
    score: 7,
  };

  // Merge Google Calendar events when viewing today
  const mergedSchedule = useMemo(() => {
    const cal = isToday
      ? calendarEvents.map((e) => ({
          id: `cal_${e.id}`,
          time: e.start?.dateTime
            ? new Date(e.start.dateTime).toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : '',
          title: e.summary,
          areaId: '',
          done: false,
          isCal: true,
        }))
      : [];
    const mine = dayItems.map((i) => ({ ...i, isCal: false }));
    return [...cal, ...mine].sort((a, b) =>
      (a.time || '99:99').localeCompare(b.time || '99:99')
    );
  }, [isToday, calendarEvents, dayItems]);

  const nowStr = `${pad2(new Date().getHours())}:${pad2(new Date().getMinutes())}`;

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      items: {
        ...prev.items,
        [selectedDate]: [
          ...(prev.items[selectedDate] ?? []),
          {
            id: createId(),
            time: newTime,
            title: newTitle.trim(),
            areaId: prev.lifeAreas.some((a) => a.id === newArea)
              ? newArea
              : prev.lifeAreas[0]?.id ?? 'work',
            done: false,
          },
        ],
      },
    }));
    setNewTime('');
    setNewTitle('');
  };

  const toggleTask = (dk: string, id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    const item = (state.items[dk] ?? []).find((x) => x.id === id);
    updateState((prev) => ({
      ...prev,
      items: {
        ...prev.items,
        [dk]: (prev.items[dk] ?? []).map((x) =>
          x.id === id ? { ...x, done: !x.done } : x
        ),
      },
    }));
    if (item && !item.done) {
      setRippleTask({ id, key: Date.now() });
      setTimeout(() => setRippleTask(null), 700);
      emitXp(e.currentTarget, '+10 XP', areaMap[item.areaId]?.color);
    }
  };

  const deleteTask = (dk: string, id: string) => {
    updateState((prev) => ({
      ...prev,
      items: {
        ...prev.items,
        [dk]: (prev.items[dk] ?? []).filter((x) => x.id !== id),
      },
    }));
  };

  const shiftUnfinished = () => {
    const nextDk = dateKey(addDays(curDate, 1));
    const undone = dayItems.filter((i) => !i.done);
    if (undone.length === 0) {
      toast('Nothing unfinished to move.');
      return;
    }
    updateState((prev) => ({
      ...prev,
      items: {
        ...prev.items,
        [selectedDate]: (prev.items[selectedDate] ?? []).filter((i) => i.done),
        [nextDk]: [...(prev.items[nextDk] ?? []), ...undone],
      },
    }));
    toast(`Moved ${undone.length} task${undone.length === 1 ? '' : 's'} to tomorrow.`);
  };

  const finishCloseDay = (e: React.FormEvent) => {
    e.preventDefault();
    const nextDk = dateKey(addDays(curDate, 1));
    updateState((prev) => {
      const nextItems = { ...prev.items };
      if (moveUnfinished) {
        const list = nextItems[selectedDate] ?? [];
        const undone = list.filter((i) => !i.done);
        if (undone.length) {
          nextItems[selectedDate] = list.filter((i) => i.done);
          nextItems[nextDk] = [...(nextItems[nextDk] ?? []), ...undone];
        }
      }
      return {
        ...prev,
        items: nextItems,
        closedDays: {
          ...prev.closedDays,
          [selectedDate]: { win: closeWin.trim() },
        },
      };
    });
    setClosingOpen(false);
    toast('Day closed. Rest well.');
  };

  const addRitual = (which: 'morning' | 'evening', text: string) => {
    if (!text.trim()) return;
    updateState((prev) => ({
      ...prev,
      rituals: {
        ...prev.rituals,
        [which]: [...prev.rituals[which], { id: createId(), name: text.trim() }],
      },
    }));
    if (which === 'morning') setRitualInputM('');
    else setRitualInputE('');
  };

  const toggleRitual = (id: string) => {
    const key = `${selectedDate}|${id}`;
    updateState((prev) => ({
      ...prev,
      ritualLog: { ...prev.ritualLog, [key]: !prev.ritualLog[key] },
    }));
  };

  // Focus ring math
  const totalSecs =
    focus.mode === 'stop'
      ? 3600
      : (focus.phase === 'long'
          ? 15
          : focus.phase === 'rest'
          ? focus.restMinutes
          : focus.minutes) * 60;
  const shownSecs = focus.mode === 'stop' ? focus.elapsed : focus.left;
  const ringPct =
    focus.mode === 'stop' ? (focus.elapsed % 3600) / 3600 : 1 - focus.left / totalSecs;
  const ringLen = 2 * Math.PI * 62;
  const fmm = Math.floor(shownSecs / 60);
  const fss = Math.floor(shownSecs % 60);

  // Focus Garden last 7 days
  const gardenDays = Array.from({ length: 7 }, (_, i) => addDays(todayDate(), i - 6));
  const flowerColors = ['#e398a6', '#e8c99a', '#a899e0', '#7db896', '#7ebad9', '#f0a68b'];

  // Month grid
  const monthMid = addDays(weekMon, 3);
  const monthStart = new Date(monthMid.getFullYear(), monthMid.getMonth(), 1);
  const gridStart = mondayOf(monthStart);

  return (
    <div className="space-y-5 anim-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="bento-label text-[var(--gold)]">2027 Planner · Rhythm</div>
          <h1 className="font-serif-display mt-1 text-3xl sm:text-4xl text-[var(--ink)]">
            {tab === 'today'
              ? isToday
                ? 'Today'
                : formatLongDay(curDate).split(',')[0]
              : tab === 'week'
              ? `Week of ${weekMon.getDate()} ${MONTH_SHORT[weekMon.getMonth()]}`
              : monthMid.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
          </h1>
          <p className="mt-1 text-[14px] text-[var(--mute)]">{formatLongDay(curDate)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sub-tabs */}
          <div className="flex rounded-full border border-[var(--line)] bg-[var(--card2)] p-1">
            {(['today', 'week', 'month'] as SubTab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-full px-4 py-1.5 text-[13px] capitalize transition-all ${
                  tab === t ? 'pg-btn font-medium' : 'text-[var(--mute)] hover:text-[var(--ink)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Date stepper */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setSelectedDate(dateKey(addDays(curDate, tab === 'week' ? -7 : -1)))
              }
              className="glass-btn flex h-9 w-9 items-center justify-center rounded-full"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(tk)}
              className="glass-btn rounded-full px-3.5 py-1.5 text-[13px]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() =>
                setSelectedDate(dateKey(addDays(curDate, tab === 'week' ? 7 : 1)))
              }
              className="glass-btn flex h-9 w-9 items-center justify-center rounded-full"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* TODAY TAB */}
      {tab === 'today' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Schedule */}
          <div className="bento-card lg:col-span-7 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="bento-label">Schedule</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    let count = 0;
                    updateState((prev) => {
                      const nextItems = { ...prev.items };
                      const swept = [];
                      for (const [dk, list] of Object.entries(nextItems)) {
                        if (dk < tk) {
                          const undone = list.filter((i) => !i.done);
                          if (undone.length > 0) {
                            count += undone.length;
                            nextItems[dk] = list.filter((i) => i.done);
                            swept.push(...undone);
                          }
                        }
                      }
                      if (swept.length > 0) {
                        nextItems[tk] = [...(nextItems[tk] ?? []), ...swept];
                      }
                      return { ...prev, items: nextItems };
                    });
                    toast(
                      count > 0
                        ? `Swept ${count} overdue task${count === 1 ? '' : 's'} to today.`
                        : 'No overdue tasks lingering!'
                    );
                  }}
                  className="glass-btn rounded-full px-3 py-1 text-[12px]"
                >
                  Sweep overdue
                </button>
                <button
                  type="button"
                  onClick={shiftUnfinished}
                  className="glass-btn rounded-full px-3 py-1 text-[12px]"
                >
                  Move unfinished to tomorrow
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCloseWin(state.closedDays[selectedDate]?.win ?? '');
                    setClosingOpen(true);
                  }}
                  className="pg-btn rounded-full px-3.5 py-1 text-[12px] font-medium"
                >
                  Close the day
                </button>
              </div>
            </div>

            <div className="divide-y divide-[var(--line)]">
              {mergedSchedule.length === 0 ? (
                <p className="py-8 text-center text-[14px] text-[var(--mute)]">
                  Nothing scheduled yet. Add your first block below.
                </p>
              ) : (
                mergedSchedule.map((item, idx) => {
                  const area = areaMap[item.areaId];
                  const showNow =
                    isToday &&
                    item.time &&
                    item.time > nowStr &&
                    (idx === 0 || (mergedSchedule[idx - 1].time || '00:00') <= nowStr);
                  return (
                    <React.Fragment key={item.id}>
                      {showNow && (
                        <div className="relative py-1 flex items-center gap-2 border-0">
                          <span className="rounded-full bg-[var(--accent-strong)] px-2 py-0.5 text-[10px] font-medium text-white">
                            Now · {nowStr}
                          </span>
                          <span className="h-[1.5px] flex-1 bg-[var(--accent-strong)]/60" />
                        </div>
                      )}
                      <div className="flex items-center gap-3 py-3 text-[14.5px]">
                        {item.isCal ? (
                          <Calendar className="h-4 w-4 shrink-0 text-[var(--gold)]" />
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => toggleTask(selectedDate, item.id, e)}
                            className="relative flex h-5 w-5 shrink-0 items-center justify-center"
                          >
                            {rippleTask?.id === item.id && (
                              <span
                                key={rippleTask.key}
                                aria-hidden="true"
                                className="anim-check-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-[var(--gold)]"
                              />
                            )}
                            <span
                              className={`relative flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                                item.done
                                  ? 'border-[var(--gold)] bg-[var(--gold)] text-[#1a1410]'
                                  : 'border-[var(--gold)]/70'
                              }`}
                            >
                              {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                          </button>
                        )}
                        <span className="w-12 shrink-0 text-[12.5px] tabular-nums text-[var(--mute)]">
                          {item.time || '—'}
                        </span>
                        <span
                          className={`min-w-0 flex-1 ${
                            item.done ? 'line-through text-[var(--mute)]' : 'text-[var(--ink)]'
                          }`}
                        >
                          {item.title}
                        </span>
                        {item.isCal ? (
                          <span className="rounded-full border border-[var(--gold)]/45 px-2.5 py-0.5 text-[11px] text-[var(--gold)]">
                            Calendar
                          </span>
                        ) : (
                          <>
                            {area && (
                              <span
                                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-2.5 py-0.5 text-[11.5px]"
                                style={{ color: area.color }}
                              >
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: area.color }}
                                />
                                {area.name}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteTask(selectedDate, item.id)}
                              className="text-[var(--mute)] hover:text-rose-400"
                              aria-label="Delete task"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </React.Fragment>
                  );
                })
              )}
            </div>

            <form onSubmit={addTask} className="flex flex-wrap gap-2 pt-2">
              <input
                type="time"
                className="input-field w-[124px]"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
              />
              <input
                className="input-field min-w-[160px] flex-1"
                placeholder="What happens next…"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <ThemedSelect
                className="w-auto min-w-[132px]"
                value={newArea}
                onChange={setNewArea}
                ariaLabel="Task life area"
                options={state.lifeAreas.map((a) => ({
                  value: a.id,
                  label: a.name,
                  dotColor: a.color,
                }))}
              />
              <button
                type="submit"
                className="pg-btn rounded-xl px-4 py-2 text-[14px] font-medium"
              >
                Add
              </button>
            </form>
          </div>

          {/* The One Thing + Gratitude */}
          <div className="bento-card lg:col-span-5 p-5 space-y-5">
            <div>
              <h2 className="bento-label mb-2">The One Thing</h2>
              <input
                className="font-serif-display w-full border-b border-[var(--line)] bg-transparent pb-2 text-2xl text-[var(--ink)] placeholder:text-[var(--mute)]/60 outline-none focus:border-[var(--gold)]"
                placeholder="What would make today feel complete?"
                value={dayMeta.oneThing}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    days: {
                      ...prev.days,
                      [selectedDate]: {
                        ...dayMeta,
                        oneThing: e.target.value,
                      },
                    },
                  }))
                }
              />
            </div>

            <div>
              <h2 className="bento-label mb-2">Three good things</h2>
              <div className="space-y-2.5">
                {[0, 1, 2].map((i) => (
                  <input
                    key={i}
                    className="w-full border-b border-[var(--line)] bg-transparent py-2 text-[14.5px] text-[var(--ink)] placeholder:text-[var(--mute)]/60 outline-none focus:border-[var(--gold)]"
                    placeholder={
                      [
                        'Something small that made you smile…',
                        'Someone you appreciate…',
                        'Something you did well…',
                      ][i]
                    }
                    value={dayMeta.threeGood[i] ?? ''}
                    onChange={(e) => {
                      const next = [...dayMeta.threeGood] as [string, string, string];
                      next[i] = e.target.value;
                      updateState((prev) => ({
                        ...prev,
                        days: {
                          ...prev.days,
                          [selectedDate]: { ...dayMeta, threeGood: next },
                        },
                      }));
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Focus Timer + Focus Garden */}
          <div className="bento-card lg:col-span-12 p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-display text-2xl text-[var(--ink)]">
                  Focus session
                </h2>
                <p className="text-[12.5px] text-[var(--mute)]">
                  {state.focus[tk] ?? 0} focused minutes today · Every 25 min plants a flower below
                </p>
              </div>
              <div className="flex gap-1.5">
                {([
                  ['focus', 'Deep focus'],
                  ['loop', 'Work & rest'],
                  ['stop', 'Stopwatch'],
                ] as [FocusMode, string][]).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFocusMode(m)}
                    className={`rounded-full px-3.5 py-1.5 text-[12.5px] ${
                      focus.mode === m ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-[200px_1fr] items-center">
              <div className="mx-auto">
                <svg viewBox="0 0 150 150" className="h-[156px] w-[156px]">
                  <circle
                    cx="75"
                    cy="75"
                    r="62"
                    fill="none"
                    stroke="var(--line)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="75"
                    cy="75"
                    r="62"
                    fill="none"
                    stroke="var(--gold)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${(ringLen * Math.max(0.01, ringPct)).toFixed(1)} ${ringLen.toFixed(1)}`}
                    transform="rotate(-90 75 75)"
                  />
                  <text
                    x="75"
                    y="80"
                    textAnchor="middle"
                    className="font-serif-display"
                    fontSize="28"
                    fill="var(--ink)"
                  >
                    {pad2(fmm)}:{pad2(fss)}
                  </text>
                  <text
                    x="75"
                    y="99"
                    textAnchor="middle"
                    fontSize="11"
                    fill="var(--mute)"
                  >
                    {focus.running
                      ? focus.mode === 'loop'
                        ? focus.phase === 'work'
                          ? `Block ${focus.seg}/${focus.segs}`
                          : 'Resting'
                        : 'In deep focus'
                      : focus.mode === 'stop'
                      ? 'Stopwatch'
                      : `${focus.minutes} min`}
                  </text>
                </svg>
              </div>

              <div className="space-y-4">
                <input
                  className="font-serif-display w-full border-b border-[var(--line)] bg-transparent pb-2 text-2xl text-[var(--ink)] placeholder:text-[var(--mute)]/60 outline-none focus:border-[var(--gold)]"
                  placeholder="What deserves your full attention?"
                  value={focus.what}
                  onChange={(e) => setFocusWhat(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  {focus.mode === 'focus' &&
                    [25, 50, 90].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setFocusPreset(m)}
                        className={`rounded-full px-3.5 py-1.5 text-[13px] ${
                          focus.minutes === m ? 'pg-btn' : 'glass-btn text-[var(--mute)]'
                        }`}
                      >
                        {m} min
                      </button>
                    ))}
                  {focus.mode === 'loop' &&
                    [
                      [25, 5],
                      [50, 10],
                      [90, 20],
                    ].map(([w, r]) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setFocusPreset(w, r)}
                        className={`rounded-full px-3.5 py-1.5 text-[13px] ${
                          focus.minutes === w && focus.restMinutes === r
                            ? 'pg-btn'
                            : 'glass-btn text-[var(--mute)]'
                        }`}
                      >
                        {w} / {r}
                      </button>
                    ))}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={toggleFocus}
                    className="gold-btn flex items-center gap-2 rounded-full px-6 py-2.5 text-[14px] font-medium"
                  >
                    {focus.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {focus.running ? 'Pause' : 'Start'}
                  </button>
                  <button
                    type="button"
                    onClick={resetFocus}
                    className="glass-btn flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[14px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </button>
                </div>
                <SoundscapeBar />
              </div>
            </div>

            {/* Focus Garden SVG */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--line)]">
              <svg viewBox="0 0 700 155" className="w-full h-[145px]" preserveAspectRatio="xMidYMax slice">
                <defs>
                  <linearGradient id="fgSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="var(--deep)" />
                    <stop offset="1" stopColor="var(--p2)" />
                  </linearGradient>
                </defs>
                <rect width="700" height="155" fill="url(#fgSky)" />
                <circle cx="620" cy="36" r="22" fill="#f7e2a3" opacity="0.7" />
                <path d="M0 120 Q175 94 350 116 T700 110 V155 H0 Z" fill="#4b6b59" opacity="0.6" />
                <path d="M0 132 Q180 118 360 130 T700 126 V155 H0 Z" fill="#345243" />
                {gardenDays.map((d, i) => {
                  const dk = dateKey(d);
                  const count = Math.min(5, Math.floor((state.focus[dk] ?? 0) / 25));
                  const cx = 60 + i * 96;
                  return (
                    <g key={dk}>
                      <text
                        x={cx}
                        y="148"
                        textAnchor="middle"
                        fontSize="11"
                        fill="#f2ebe2"
                        opacity="0.8"
                      >
                        {DOW_SHORT[(d.getDay() + 6) % 7]}
                      </text>
                      {Array.from({ length: count }, (_, j) => {
                        const x = cx - (count - 1) * 9 + j * 18;
                        const h = 36 + ((i * 7 + j * 11) % 26);
                        const y = 132 - h;
                        const col = flowerColors[(i + j * 2) % flowerColors.length];
                        return (
                          <g key={j} className="anim-sway" style={{ animationDelay: `${-j * 0.6}s` }}>
                            <path d={`M${x} 132 V${y}`} stroke="#78a888" strokeWidth="2.2" />
                            {[0, 72, 144, 216, 288].map((a) => (
                              <ellipse
                                key={a}
                                cx={x}
                                cy={y - 6}
                                rx="4"
                                ry="6.5"
                                fill={col}
                                transform={`rotate(${a} ${x} ${y})`}
                              />
                            ))}
                            <circle cx={x} cy={y} r="3.6" fill="#fff2c2" />
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Morning & Evening Rituals */}
          {(['morning', 'evening'] as const).map((which) => {
            const list = state.rituals[which];
            const done = list.filter((r) => state.ritualLog[`${selectedDate}|${r.id}`]).length;
            const val = which === 'morning' ? ritualInputM : ritualInputE;
            const setVal = which === 'morning' ? setRitualInputM : setRitualInputE;
            return (
              <div key={which} className="bento-card lg:col-span-6 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="bento-label capitalize">{which} ritual</h2>
                  <span className="text-[12.5px] text-[var(--mute)]">
                    {done} of {list.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {list.map((r) => {
                    const checked = Boolean(state.ritualLog[`${selectedDate}|${r.id}`]);
                    return (
                      <div key={r.id} className="flex items-center gap-3 text-[14.5px]">
                        <button
                          type="button"
                          onClick={() => toggleRitual(r.id)}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            checked
                              ? 'border-[var(--gold)] bg-[var(--gold)] text-[#1a1410]'
                              : 'border-[var(--gold)]/70'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>
                        <span className={`flex-1 ${checked ? 'text-[var(--mute)] line-through' : 'text-[var(--ink)]'}`}>
                          {r.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              rituals: {
                                ...prev.rituals,
                                [which]: prev.rituals[which].filter((x) => x.id !== r.id),
                              },
                            }))
                          }
                          className="text-[var(--mute)] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addRitual(which, val);
                  }}
                  className="flex gap-2 pt-1"
                >
                  <input
                    className="input-field flex-1 py-2 text-[14px]"
                    placeholder={which === 'morning' ? 'Add a morning step…' : 'Add an evening step…'}
                    value={val}
                    onChange={(e) => setVal(e.target.value)}
                  />
                  <button type="submit" className="glass-btn rounded-xl px-4 text-[13.5px]">
                    Add
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      )}

      {/* WEEK TAB */}
      {tab === 'week' && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="bento-card lg:col-span-5 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="bento-label">The Big Three</h2>
                <button
                  type="button"
                  onClick={() => openCoach('Plan my week around my Big Three priorities and schedule.')}
                  className="flex items-center gap-1 text-[12px] text-[var(--gold)] hover:underline"
                >
                  <Sparkles className="h-3 w-3" /> Plan with AI
                </button>
              </div>
              {[0, 1, 2].map((i) => (
                <input
                  key={i}
                  className="font-serif-display w-full border-b border-[var(--line)] bg-transparent pb-2 text-xl text-[var(--ink)] placeholder:text-[var(--mute)]/60 outline-none focus:border-[var(--gold)]"
                  placeholder={`Priority ${i + 1}`}
                  value={weekMeta.big3[i] ?? ''}
                  onChange={(e) => {
                    const next = [...weekMeta.big3] as [string, string, string];
                    next[i] = e.target.value;
                    updateState((prev) => ({
                      ...prev,
                      weeks: {
                        ...prev.weeks,
                        [weekKey]: { ...weekMeta, big3: next },
                      },
                    }));
                  }}
                />
              ))}
            </div>

            <div className="bento-card lg:col-span-7 p-5 space-y-3">
              <h2 className="bento-label">Sunday review</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-[12.5px] text-[var(--mute)]">
                  Wins this week
                  <textarea
                    className="input-field min-h-[72px] w-full resize-none"
                    value={weekMeta.wins}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        weeks: { ...prev.weeks, [weekKey]: { ...weekMeta, wins: e.target.value } },
                      }))
                    }
                  />
                </label>
                <label className="space-y-1 text-[12.5px] text-[var(--mute)]">
                  What I learned
                  <textarea
                    className="input-field min-h-[72px] w-full resize-none"
                    value={weekMeta.lesson}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        weeks: { ...prev.weeks, [weekKey]: { ...weekMeta, lesson: e.target.value } },
                      }))
                    }
                  />
                </label>
                <label className="space-y-1 text-[12.5px] text-[var(--mute)]">
                  What to let go or hand off
                  <input
                    className="input-field w-full"
                    value={weekMeta.handoff}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        weeks: { ...prev.weeks, [weekKey]: { ...weekMeta, handoff: e.target.value } },
                      }))
                    }
                  />
                </label>
                <label className="space-y-1 text-[12.5px] text-[var(--mute)]">
                  Week score: <strong className="text-[var(--ink)]">{weekMeta.score}/10</strong>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    className="w-full accent-[var(--gold)] mt-3"
                    value={weekMeta.score}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        weeks: {
                          ...prev.weeks,
                          [weekKey]: { ...weekMeta, score: Number(e.target.value) },
                        },
                      }))
                    }
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {Array.from({ length: 7 }, (_, i) => {
              const d = addDays(weekMon, i);
              const dk = dateKey(d);
              const list = state.items[dk] ?? [];
              return (
                <div
                  key={dk}
                  className={`bento-card p-3.5 flex flex-col gap-2 min-h-[180px] ${
                    dk === tk ? 'ring-1 ring-[var(--gold)]/70' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(dk);
                      setTab('today');
                    }}
                    className="flex items-center justify-between text-[13.5px] font-medium text-[var(--ink)] hover:text-[var(--gold)]"
                  >
                    <span>
                      {DOW_SHORT[i]} {d.getDate()}
                    </span>
                    <span className="text-[11.5px] text-[var(--mute)]">
                      {list.filter((x) => x.done).length}/{list.length}
                    </span>
                  </button>
                  <div className="flex-1 space-y-1.5">
                    {list.map((x) => (
                      <div key={x.id} className="flex items-start gap-2 text-[12.5px]">
                        <button
                          type="button"
                          onClick={(e) => toggleTask(dk, x.id, e)}
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            x.done
                              ? 'border-[var(--gold)] bg-[var(--gold)] text-[#1a1410]'
                              : 'border-[var(--gold)]/60'
                          }`}
                        >
                          {x.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </button>
                        <span className={`min-w-0 flex-1 leading-tight ${x.done ? 'line-through text-[var(--mute)]' : 'text-[var(--ink)]'}`}>
                          {x.title}
                        </span>
                      </div>
                    ))}
                  </div>
                  <input
                    placeholder="+ Add, Enter"
                    className="w-full rounded-lg border border-[var(--line)] bg-[var(--card2)] px-2.5 py-1.5 text-[12.5px] text-[var(--ink)] outline-none focus:border-[var(--gold)]"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const val = e.currentTarget.value.trim();
                        if (!val) return;
                        e.currentTarget.value = '';
                        updateState((prev) => ({
                          ...prev,
                          items: {
                            ...prev.items,
                            [dk]: [
                              ...(prev.items[dk] ?? []),
                              {
                                id: createId(),
                                time: '',
                                title: val,
                                areaId: prev.lifeAreas[0]?.id ?? 'work',
                                done: false,
                              },
                            ],
                          },
                        }));
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MONTH TAB */}
      {tab === 'month' && (
        <div className="bento-card p-5">
          <div className="grid grid-cols-7 gap-2 mb-2">
            {DOW_SHORT.map((d) => (
              <div key={d} className="text-center text-[12px] text-[var(--mute)]">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 42 }, (_, i) => {
              const d = addDays(gridStart, i);
              if (i >= 35 && d.getMonth() !== monthStart.getMonth()) return null;
              const dk = dateKey(d);
              const out = d.getMonth() !== monthStart.getMonth();
              const list = state.items[dk] ?? [];
              const cds = state.countdowns.filter((c) => c.date === dk);
              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() => {
                    setSelectedDate(dk);
                    setTab('today');
                  }}
                  className={`flex min-h-[76px] flex-col items-start justify-between rounded-xl border p-2 text-left transition-all hover:border-[var(--gold)]/60 ${
                    dk === tk
                      ? 'border-[var(--gold)] bg-[var(--card2)]'
                      : 'border-[var(--line)] bg-[var(--card2)]/50'
                  } ${out ? 'opacity-35' : ''}`}
                >
                  <span className="text-[13px] font-medium text-[var(--ink)]">
                    {d.getDate()}
                  </span>
                  <div className="space-y-1 w-full">
                    <div className="flex flex-wrap gap-1">
                      {list.slice(0, 5).map((x) => (
                        <span
                          key={x.id}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: areaMap[x.areaId]?.color ?? 'var(--gold)' }}
                        />
                      ))}
                    </div>
                    {cds.slice(0, 1).map((c) => (
                      <div key={c.id} className="truncate text-[10.5px] text-[var(--gold)]">
                        {c.name}
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Close the Day Modal */}
      {closingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setClosingOpen(false)}
          />
          <form
            onSubmit={finishCloseDay}
            className="anim-fade-in relative z-10 w-full max-w-md rounded-[26px] border border-[var(--glass-b)] p-6 shadow-2xl space-y-4"
            style={{ background: 'var(--card-solid)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-2xl text-[var(--ink)]">
                Close the day
              </h2>
              <button
                type="button"
                onClick={() => setClosingOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[13.5px] text-[var(--mute)]">
              {dayItems.filter((i) => i.done).length} of {dayItems.length} tasks done ·{' '}
              {state.water[selectedDate] ?? 0} glasses of water ·{' '}
              {state.focus[selectedDate] ?? 0} focused minutes.
            </p>
            <label className="block space-y-1">
              <span className="text-[12.5px] text-[var(--mute)]">
                One quiet win from today
              </span>
              <input
                className="input-field w-full"
                placeholder="Something you are proud of…"
                value={closeWin}
                onChange={(e) => setCloseWin(e.target.value)}
              />
            </label>
            <label className="flex items-center gap-2.5 text-[13.5px] text-[var(--ink)]">
              <input
                type="checkbox"
                checked={moveUnfinished}
                onChange={(e) => setMoveUnfinished(e.target.checked)}
                className="accent-[var(--gold)]"
              />
              Move unfinished tasks to tomorrow
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setClosingOpen(false)}
                className="glass-btn rounded-full px-5 py-2 text-[13.5px]"
              >
                Not yet
              </button>
              <button
                type="submit"
                className="gold-btn rounded-full px-6 py-2 text-[13.5px] font-medium"
              >
                Close day (+25 XP)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
