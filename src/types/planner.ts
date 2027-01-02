export type MoodId = 'midnight' | 'bordeaux' | 'champagne' | 'riviera' | 'amethyst';
export type ThemeMode = 'dark' | 'light';
export type AIProviderId = 'gemini' | 'claude' | 'openai';
export type ViewId =
  | 'overview'
  | 'today'
  | 'habits'
  | 'goals'
  | 'wealth'
  | 'time'
  | 'life'
  | 'spiritual'
  | 'vision'
  | 'library'
  | 'journal';

export interface WealthMonthLog {
  income: string;
  saved: string;
  invested: string;
}

export interface SavingsJar {
  name: string;
  goal: number;
  now: number;
}

export interface WealthState {
  incomeTarget: number;
  saveTarget: number;
  investTarget: number;
  netWorthTarget: number;
  netWorthNow: number;
  months: WealthMonthLog[];
  jar: SavingsJar;
  /** Key: YYYY-MM -> { Category: amount } */
  spend: Record<string, Record<string, number>>;
  statement: string;
}

export type TimeAuditMode = 'keep' | 'delegate' | 'automate' | 'drop';

export interface TimeAuditItem {
  id: string;
  name: string;
  hours: number;
  mode: TimeAuditMode;
}

export type SoundscapeKind = 'off' | 'rain' | 'fireplace' | 'brown';

export interface BrainDumpItem {
  id: string;
  text: string;
  createdAt: string;
}

export interface NudgeSettings {
  morningEnabled: boolean;
  morningTime: string; // HH:MM
  eveningEnabled: boolean;
  eveningTime: string; // HH:MM
  lastMorningSent?: string;
  lastEveningSent?: string;
}

export interface CycleState {
  lastPeriodStart: string; // YYYY-MM-DD or ''
  cycleLength: number; // default 28
  periodLength: number; // default 5
  /** Explicit overrides: YYYY-MM-DD -> true/false */
  periodDays: Record<string, boolean>;
}

export type LifeAdminKind = 'bill' | 'subscription' | 'appointment' | 'renewal';

export interface LifeAdminItem {
  id: string;
  kind: LifeAdminKind;
  title: string;
  dueDate: string; // YYYY-MM-DD
  amount?: number;
  recurring?: boolean;
  done: boolean;
}

export interface BirthdayItem {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD (year optional/birth year)
}

export interface LovedPerson {
  id: string;
  name: string;
  gesture: string;
  cadenceDays: number;
  lastConnected: string; // YYYY-MM-DD or ''
}

export interface TripPackingItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TripItem {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  packing: TripPackingItem[];
}

export interface SupplementItem {
  id: string;
  name: string;
  time: string;
  dose: string;
  c1: string;
  c2: string;
}

export interface LifeCareState {
  cycle: CycleState;
  adminItems: LifeAdminItem[];
  birthdays: BirthdayItem[];
  people: LovedPerson[];
  trips: TripItem[];
  supplements: SupplementItem[];
  /** Key: `${YYYY-MM-DD}|${supplementId}` -> true */
  supplementLog: Record<string, boolean>;
  steps: Record<string, number>;
  stepGoal: number;
  workouts: Record<string, boolean>;
}

export interface PrayerDayLog {
  fajr?: boolean;
  dhuhr?: boolean;
  asr?: boolean;
  maghrib?: boolean;
  isha?: boolean;
  tahajjud?: boolean;
  sunnah?: boolean;
  grace?: boolean;
}

export interface PrayerTimesData {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface QuranReflection {
  id: string;
  surah: string;
  ayah: string;
  note: string;
  date: string;
}

export interface DuaItem {
  id: string;
  text: string;
  createdAt: string;
  answered: boolean;
  answeredAt?: string;
}

export interface SpiritualReflection {
  id: string;
  date: string;
  prompt: string;
  gratitude: string;
  text: string;
}

export interface SpiritualState {
  city: string;
  country: string;
  method: number;
  cachedDate?: string;
  cachedHijri?: string;
  cachedTimings?: PrayerTimesData;
  /** Key: YYYY-MM-DD */
  prayers: Record<string, PrayerDayLog>;
  tasbih: {
    phrase: string;
    target: 33 | 99;
    count: number;
    todayTotal: Record<string, number>;
  };
  /** Key: `${YYYY-MM-DD}|m_${idx}` or `e_${idx}` */
  adhkarLog: Record<string, boolean>;
  quran: {
    surah: string;
    juz: number;
    page: number;
    reflections: QuranReflection[];
  };
  duas: DuaItem[];
  /** Key: YYYY-MM-DD -> 'ramadan' | 'sunnah' | 'qada' */
  fasts: Record<string, 'ramadan' | 'sunnah' | 'qada'>;
  qadaOwed: number;
  qadaDone: number;
  reflections: SpiritualReflection[];
  /** Manual grace toggle overrides: YYYY-MM-DD -> true/false */
  graceOverride: Record<string, boolean>;
}

export interface TimeAuditState {
  hourlyRate: number;
  items: TimeAuditItem[];
}

export interface LifeArea {
  id: string;
  name: string;
  color: string;
  icon?: string;
}

export interface Habit {
  id: string;
  name: string;
  areaId: string;
  /** 'binary' (done/not done) or 'count' (e.g. 8 glasses, 20 pages, 45 min) */
  kind: 'binary' | 'count';
  target: number;
  unit: string;
  xp: number;
  color?: string;
  createdAt: string;
}

export interface GoalMilestone {
  title: string;
  done: boolean;
}

export interface Goal {
  id: string;
  areaId: string;
  title: string;
  why: string;
  current: number;
  target: number;
  unit: string;
  milestones: [GoalMilestone, GoalMilestone, GoalMilestone, GoalMilestone];
  createdAt: string;
}

export interface ScheduleItem {
  id: string;
  time: string; // HH:MM or ''
  title: string;
  areaId: string;
  done: boolean;
}

export interface DayMeta {
  oneThing: string;
  threeGood: [string, string, string];
}

export interface WeekMeta {
  big3: [string, string, string];
  wins: string;
  lesson: string;
  handoff: string;
  score: number;
}

export interface RitualItem {
  id: string;
  name: string;
}

export interface Checkin {
  mood: number; // 0..4 (Rough, Low, Okay, Good, Great)
  energy: number; // 1..10
}

export interface Book {
  id: string;
  title: string;
  author: string;
  pages: number;
  currentPage: number;
  status: 'reading' | 'want' | 'done';
  rating: number; // 0..5
  color: string;
  finishedAt?: string;
  coverUrl?: string;
  description?: string;
  publishedYear?: string;
  genre?: string;
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  prompt: string;
  text: string;
  createdAt: string;
}

export interface VisionBoard {
  affirmation: string;
  /** Each entry is either null, an IndexedDB key ("idb:..."), or a Supabase storage path ("sb:...") */
  images: (string | null)[];
}

export interface CountdownItem {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  gradientIdx?: number;
}

export type OverviewCardId =
  | 'habits'
  | 'water'
  | 'sleep'
  | 'forest'
  | 'breathe'
  | 'bookshelf'
  | 'balance'
  | 'heatmap'
  | 'world'
  | 'nextPrayer'
  | 'visionCountdown'
  | 'today';

export interface OverviewCardConfig {
  id: OverviewCardId;
  label: string;
  visible: boolean;
  /** Desktop 12-col grid span */
  span: 4 | 5 | 6 | 7 | 8 | 12;
}

export interface AISettings {
  provider: AIProviderId;
  model: string;
  /** Optional BYOK API key stored only in local browser / user profile */
  apiKey: string;
  includeCalendar: boolean;
  includeGmail: boolean;
}

export interface SealedLetter {
  text: string;
  sealed: boolean;
  sealedAt?: string;
}

export type LetterKind = 'future' | 'open_when' | 'to_someone' | 'letting_go';

export interface PersonalLetter {
  id: string;
  kind: LetterKind;
  title: string;
  recipient?: string;
  unlockDate?: string; // YYYY-MM-DD for 'future'
  openWhen?: string; // trigger label for 'open_when'
  text: string;
  sealed: boolean;
  sealedAt?: string;
  createdAt: string;
  released?: boolean;
}

export interface PlannerState {
  version: 2;
  onboardingComplete: boolean;
  name: string;
  word: string;
  intention: string;
  currency: string;
  waterGoal: number;
  mood: MoodId;
  theme: ThemeMode;
  snow: boolean;
  lifeAreas: LifeArea[];
  /** Fulfillment ratings 1..10 keyed by areaId */
  rates: Record<string, number>;
  overviewCards: OverviewCardConfig[];
  habits: Habit[];
  /** Key: `${habitId}|${YYYY-MM-DD}` -> numeric progress completed */
  habitLog: Record<string, number>;
  goals: Goal[];
  /** Key: YYYY-MM-DD */
  items: Record<string, ScheduleItem[]>;
  days: Record<string, DayMeta>;
  /** Key: Monday YYYY-MM-DD */
  weeks: Record<string, WeekMeta>;
  rituals: {
    morning: RitualItem[];
    evening: RitualItem[];
  };
  /** Key: `${YYYY-MM-DD}|${ritualId}` -> true */
  ritualLog: Record<string, boolean>;
  /** Key: YYYY-MM-DD -> glasses */
  water: Record<string, number>;
  /** Key: YYYY-MM-DD -> hours (4..12) */
  sleep: Record<string, number>;
  /** Key: YYYY-MM-DD -> breathing sessions completed */
  calm: Record<string, number>;
  /** Key: YYYY-MM-DD -> focused minutes */
  focus: Record<string, number>;
  /** Key: YYYY-MM-DD -> Checkin */
  checkins: Record<string, Checkin>;
  /** Key: YYYY-MM-DD -> closed day win */
  closedDays: Record<string, { win: string }>;
  books: Book[];
  journal: JournalEntry[];
  letter: SealedLetter;
  letters: PersonalLetter[];
  vision: {
    activeArea: string; // areaId or 'all'
    boards: Record<string, VisionBoard>;
  };
  countdowns: CountdownItem[];
  feels: string[];
  brainDump: BrainDumpItem[];
  lowEnergyMode: boolean;
  graceDays: Record<string, boolean>;
  nudges: NudgeSettings;
  lifeCare: LifeCareState;
  spiritual: SpiritualState;
  /** Key: YYYY-MM or '2027' -> photo ref (idb:... or sb:...) */
  wrappedPhotos: Record<string, string | null>;
  wealth: WealthState;
  timeAudit: TimeAuditState;
  ai: AISettings;
  /** Manual bonus XP (e.g. breathing sessions, check-ins, journal, closing day) */
  bonusXp: number;
  /** Last known Forest level to trigger celebration toast/burst */
  lastForestLevel: number;
  since: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  start: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  htmlLink?: string;
}

export interface GmailThreadSummary {
  id: string;
  subject: string;
  from: string;
  snippet?: string;
}

export interface GmailSummary {
  unreadCount: number;
  messages: GmailThreadSummary[];
}

export type ConciergeAction =
  | {
      type: 'add_tasks';
      label: string;
      tasks: { title: string; time?: string; date?: string; areaId?: string }[];
    }
  | {
      type: 'reschedule_unfinished';
      label: string;
      fromDate?: string;
      toDate?: string;
    }
  | {
      type: 'add_habits';
      label: string;
      habits: { name: string; areaId?: string; kind?: 'binary' | 'count'; target?: number; unit?: string }[];
    }
  | {
      type: 'add_goal_milestones';
      label: string;
      goalTitle: string;
      milestones: [string, string, string, string];
    }
  | {
      type: 'add_goal';
      label: string;
      goal: { title: string; areaId?: string; why?: string; target?: number; unit?: string; milestones?: string[] };
    }
  | {
      type: 'log_checkin';
      label: string;
      mood?: number;
      energy?: number;
      oneThing?: string;
    };
