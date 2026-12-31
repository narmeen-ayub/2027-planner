import type { Goal, Habit, PlannerState } from '@/types/planner';
import { FOREST_LEVELS } from './defaults';

export const DOW_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseDateKey(k: string): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y || 2027, (m || 1) - 1, d || 1);
}

export function todayDate(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export function mondayOf(d: Date): Date {
  return addDays(d, -((d.getDay() + 6) % 7));
}

export function lastNDays(n: number, end = todayDate()): Date[] {
  return Array.from({ length: n }, (_, i) => addDays(end, i - (n - 1)));
}

export function formatLongDay(d: Date): string {
  return d.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function formatFullDate(d: Date): string {
  return d.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function daysDiff(from: Date, to: Date): number {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / 86400000);
}

export function get2027Status(now = todayDate()): {
  phase: 'before' | 'during' | 'after';
  daysLeft: number;
  dayOfYear: number;
  percent: number;
  label: string;
} {
  const start = new Date(2027, 0, 1);
  const end = new Date(2028, 0, 1);
  if (now < start) {
    const daysLeft = Math.max(0, daysDiff(now, start));
    return {
      phase: 'before',
      daysLeft,
      dayOfYear: 0,
      percent: 0,
      label: daysLeft === 1 ? '1 day until 2027' : `${daysLeft} days until 2027`,
    };
  }
  if (now < end) {
    const dayOfYear = daysDiff(start, now) + 1;
    const daysLeft = Math.max(0, 365 - dayOfYear);
    return {
      phase: 'during',
      daysLeft,
      dayOfYear,
      percent: Math.round((dayOfYear / 365) * 100),
      label: `Day ${dayOfYear} of 365`,
    };
  }
  return {
    phase: 'after',
    daysLeft: 0,
    dayOfYear: 365,
    percent: 100,
    label: '2027 complete',
  };
}

export function isHabitDone(state: PlannerState, habit: Habit, dk: string): boolean {
  const val = state.habitLog[`${habit.id}|${dk}`] ?? 0;
  if (habit.kind === 'binary') return val >= 1;
  return val >= Math.max(1, habit.target);
}

export function habitProgress(state: PlannerState, habit: Habit, dk: string): number {
  return state.habitLog[`${habit.id}|${dk}`] ?? 0;
}

export function isPeriodDay(state: PlannerState, dk: string): boolean {
  const cycle = state.lifeCare?.cycle;
  if (!cycle) return false;
  if (typeof cycle.periodDays?.[dk] === 'boolean') {
    return cycle.periodDays[dk];
  }
  if (!cycle.lastPeriodStart) return false;
  const start = parseDateKey(cycle.lastPeriodStart);
  const d = parseDateKey(dk);
  const diff = daysDiff(start, d);
  const cycleLen = Math.max(20, Math.min(45, cycle.cycleLength || 28));
  const periodLen = Math.max(2, Math.min(10, cycle.periodLength || 5));
  if (diff < 0) return false;
  const dayInCycle = diff % cycleLen;
  return dayInCycle < periodLen;
}

export function getCycleInfo(
  state: PlannerState,
  d = todayDate()
): {
  cycleDay: number | null;
  phase: 'Period' | 'Follicular' | 'Ovulation' | 'Luteal' | 'Not set';
  energyHint: string;
  isPeriod: boolean;
  suggestLowEnergy: boolean;
} {
  const dk = dateKey(d);
  const cycle = state.lifeCare?.cycle;
  const explicitPeriod = isPeriodDay(state, dk);
  if (!cycle?.lastPeriodStart && !explicitPeriod) {
    return {
      cycleDay: null,
      phase: 'Not set',
      energyHint: 'Set your last period date to gently match your energy.',
      isPeriod: false,
      suggestLowEnergy: false,
    };
  }
  if (explicitPeriod && !cycle?.lastPeriodStart) {
    return {
      cycleDay: 1,
      phase: 'Period',
      energyHint: 'Soft days — rest, gentle reflection, and zero pressure.',
      isPeriod: true,
      suggestLowEnergy: true,
    };
  }
  const start = parseDateKey(cycle.lastPeriodStart);
  const cycleLen = Math.max(20, Math.min(45, cycle.cycleLength || 28));
  const periodLen = Math.max(2, Math.min(10, cycle.periodLength || 5));
  const diff = daysDiff(start, d);
  const dayInCycle = (((diff % cycleLen) + cycleLen) % cycleLen) + 1;

  if (explicitPeriod || dayInCycle <= periodLen) {
    return {
      cycleDay: dayInCycle,
      phase: 'Period',
      energyHint: 'Rest & grace days — lighter schedule, Dhikr & Dua welcome.',
      isPeriod: true,
      suggestLowEnergy: true,
    };
  }
  if (dayInCycle <= Math.round(cycleLen * 0.46)) {
    return {
      cycleDay: dayInCycle,
      phase: 'Follicular',
      energyHint: 'Rising focus — lovely window for fresh plans & deep work.',
      isPeriod: false,
      suggestLowEnergy: false,
    };
  }
  if (dayInCycle <= Math.round(cycleLen * 0.57)) {
    return {
      cycleDay: dayInCycle,
      phase: 'Ovulation',
      energyHint: 'Bright social energy — great for calls, launches & connection.',
      isPeriod: false,
      suggestLowEnergy: false,
    };
  }
  return {
    cycleDay: dayInCycle,
    phase: 'Luteal',
    energyHint: 'Winding inward — protect quiet evenings & finish open loops.',
    isPeriod: false,
    suggestLowEnergy: dayInCycle >= cycleLen - 3,
  };
}

export function isSpiritualGraceDay(state: PlannerState, dk: string): boolean {
  const override = state.spiritual?.graceOverride?.[dk];
  if (typeof override === 'boolean') return override;
  return isPeriodDay(state, dk);
}

export function getHabitStreak(state: PlannerState, habit: Habit, from = todayDate()): number {
  let streak = 0;
  const todayKey = dateKey(from);
  // Zero-guilt: allow streak to continue if today isn't done yet OR is a grace day
  const startDone = isHabitDone(state, habit, todayKey) || Boolean(state.graceDays?.[todayKey]);
  let cursor = startDone ? from : addDays(from, -1);
  let steps = 0;
  while (steps < 400) {
    const dk = dateKey(cursor);
    if (isHabitDone(state, habit, dk)) {
      streak++;
      cursor = addDays(cursor, -1);
      steps++;
    } else if (state.graceDays?.[dk]) {
      // Grace day freezes the streak without resetting it to 0
      cursor = addDays(cursor, -1);
      steps++;
    } else {
      break;
    }
  }
  return streak;
}

export function getBestOverallStreak(state: PlannerState): number {
  if (!state.habits.length) return 0;
  return Math.max(0, ...state.habits.map((h) => getHabitStreak(state, h)));
}

export function goalProgress(g: Goal): number {
  if (g.target > 0) {
    return Math.min(1, Math.max(0, (g.current || 0) / g.target));
  }
  const done = g.milestones.filter((m) => m.done).length;
  return done / 4;
}

export function computeTotalXp(state: PlannerState): number {
  let xp = state.bonusXp || 0;
  // Habits XP
  for (const h of state.habits) {
    const prefix = `${h.id}|`;
    for (const [k, v] of Object.entries(state.habitLog)) {
      if (k.startsWith(prefix)) {
        if (h.kind === 'binary' ? v >= 1 : v >= Math.max(1, h.target)) {
          xp += h.xp || 15;
        }
      }
    }
  }
  // Completed schedule tasks
  for (const list of Object.values(state.items)) {
    xp += list.filter((i) => i.done).length * 10;
  }
  // Goal milestones
  for (const g of state.goals) {
    xp += g.milestones.filter((m) => m.done).length * 40;
  }
  // Journal entries
  xp += state.journal.length * 20;
  // Daily check-ins
  xp += Object.keys(state.checkins).length * 10;
  // Focus sessions (per 25 min block)
  for (const mins of Object.values(state.focus)) {
    xp += Math.floor((mins || 0) / 25) * 20;
  }
  // Breathing sessions
  for (const count of Object.values(state.calm)) {
    xp += (count || 0) * 10;
  }
  // Finished books
  xp += state.books.filter((b) => b.status === 'done').length * 60;
  // Full water goal days
  for (const glasses of Object.values(state.water)) {
    if (glasses >= (state.waterGoal || 8)) xp += 10;
  }
  // Closed days
  xp += Object.keys(state.closedDays).length * 25;
  // Spiritual nourishment (gentle XP so it grows the Forest Blossom Tree!)
  if (state.spiritual) {
    for (const p of Object.values(state.spiritual.prayers ?? {})) {
      const done = [p.fajr, p.dhuhr, p.asr, p.maghrib, p.isha, p.tahajjud, p.sunnah].filter(
        Boolean
      ).length;
      xp += done * 8;
    }
    xp += Object.values(state.spiritual.adhkarLog ?? {}).filter(Boolean).length * 5;
    xp += (state.spiritual.quran?.reflections?.length ?? 0) * 15;
    xp += (state.spiritual.reflections?.length ?? 0) * 15;
    xp += (state.spiritual.duas?.filter((d) => d.answered).length ?? 0) * 20;
    for (const count of Object.values(state.spiritual.tasbih?.todayTotal ?? {})) {
      xp += Math.floor((count || 0) / 33) * 10;
    }
  }
  // Life & Care gentle XP
  if (state.lifeCare) {
    xp += Object.values(state.lifeCare.supplementLog ?? {}).filter(Boolean).length * 5;
    xp += Object.values(state.lifeCare.workouts ?? {}).filter(Boolean).length * 15;
  }
  return xp;
}

export function computeTodayXp(state: PlannerState, dk = dateKey(todayDate())): number {
  let xp = 0;
  for (const h of state.habits) {
    if (isHabitDone(state, h, dk)) xp += h.xp || 15;
  }
  xp += (state.items[dk] ?? []).filter((i) => i.done).length * 10;
  xp += state.journal.filter((j) => j.date === dk).length * 20;
  if (state.checkins[dk]) xp += 10;
  xp += Math.floor((state.focus[dk] ?? 0) / 25) * 20;
  xp += (state.calm[dk] ?? 0) * 10;
  if ((state.water[dk] ?? 0) >= (state.waterGoal || 8)) xp += 10;
  if (state.closedDays[dk]) xp += 25;
  if (state.spiritual) {
    const p = state.spiritual.prayers?.[dk];
    if (p) {
      xp +=
        [p.fajr, p.dhuhr, p.asr, p.maghrib, p.isha, p.tahajjud, p.sunnah].filter(Boolean)
          .length * 8;
    }
    xp += Object.entries(state.spiritual.adhkarLog ?? {}).filter(
      ([k, v]) => v && k.startsWith(`${dk}|`)
    ).length * 5;
    xp += Math.floor((state.spiritual.tasbih?.todayTotal?.[dk] ?? 0) / 33) * 10;
    xp += (state.spiritual.reflections ?? []).filter((r) => r.date === dk).length * 15;
  }
  if (state.lifeCare?.workouts?.[dk]) xp += 15;
  return xp;
}

export function getForestLevelInfo(totalXp: number) {
  let current = FOREST_LEVELS[0];
  let next = FOREST_LEVELS[1] ?? null;
  for (let i = 0; i < FOREST_LEVELS.length; i++) {
    if (totalXp >= FOREST_LEVELS[i].xp) {
      current = FOREST_LEVELS[i];
      next = FOREST_LEVELS[i + 1] ?? null;
    }
  }
  const intoLevel = totalXp - current.xp;
  const span = next ? next.xp - current.xp : 1;
  const pct = next ? Math.min(100, Math.round((intoLevel / span) * 100)) : 100;
  const xpToNext = next ? Math.max(0, next.xp - totalXp) : 0;
  return { current, next, intoLevel, pct, xpToNext };
}
