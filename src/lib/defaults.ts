import type {
  AIProviderId,
  LifeArea,
  MoodId,
  OverviewCardConfig,
  PlannerState,
} from '@/types/planner';
import { dateKey, todayDate } from './dates';

export const STORAGE_KEY = 'planner2027.state.v2';

export const DEFAULT_LIFE_AREAS: LifeArea[] = [
  { id: 'body', name: 'Body', color: '#e398a6' },
  { id: 'mind', name: 'Mind', color: '#a899e0' },
  { id: 'work', name: 'Work', color: '#d9b578' },
  { id: 'money', name: 'Money', color: '#7db896' },
  { id: 'joy', name: 'Life & Joy', color: '#7ebad9' },
  { id: 'spiritual', name: 'Spiritual', color: '#c4a6e8' },
];

export const AREA_COLOR_SWATCHES = [
  '#e398a6',
  '#a899e0',
  '#d9b578',
  '#7db896',
  '#7ebad9',
  '#e08e79',
  '#c48ab3',
  '#8cb4b8',
  '#b5c97f',
  '#d47a8e',
];

export const DEFAULT_OVERVIEW_CARDS: OverviewCardConfig[] = [
  { id: 'habits', label: 'Habits grid', visible: true, span: 8 },
  { id: 'water', label: 'Drink water', visible: true, span: 4 },
  { id: 'today', label: "Today's plan", visible: true, span: 7 },
  { id: 'world', label: 'Calendar & Gmail', visible: true, span: 5 },
  { id: 'nextPrayer', label: 'Next prayer', visible: true, span: 5 },
  { id: 'bookshelf', label: 'Cozy bookshelf', visible: true, span: 5 },
  { id: 'sleep', label: 'Sleep moon dial', visible: true, span: 7 },
  { id: 'forest', label: 'Forest blossom tree', visible: true, span: 6 },
  { id: 'breathe', label: 'Breathe orb', visible: true, span: 6 },
  { id: 'balance', label: 'Life balance rings', visible: true, span: 5 },
  { id: 'heatmap', label: 'Consistency heatmap', visible: true, span: 7 },
  { id: 'visionCountdown', label: 'Vision & countdown', visible: true, span: 12 },
];

export const MOODS: {
  id: MoodId;
  name: string;
  desc: string;
  swatch: string;
}[] = [
  {
    id: 'midnight',
    name: 'Midnight',
    desc: 'Twilight navy, silver & starlight',
    swatch: 'linear-gradient(160deg, #4b61a6, #18234a)',
  },
  {
    id: 'bordeaux',
    name: 'Bordeaux',
    desc: 'Oxblood wine, pearl & champagne',
    swatch: 'linear-gradient(160deg, #8a3147, #4a1222)',
  },
  {
    id: 'champagne',
    name: 'Champagne',
    desc: 'Warm honey, cream & brushed gold',
    swatch: 'linear-gradient(160deg, #b88e52, #5e4325)',
  },
  {
    id: 'riviera',
    name: 'Riviera',
    desc: 'Sea glass, deep teal & soft mint',
    swatch: 'linear-gradient(160deg, #3a8f8f, #1a474d)',
  },
  {
    id: 'amethyst',
    name: 'Amethyst',
    desc: 'Soft violet, dusk rose & lilac',
    swatch: 'linear-gradient(160deg, #7c58b8, #38215f)',
  },
];

export const FOREST_LEVELS: { level: number; name: string; xp: number }[] = [
  { level: 1, name: 'Seedling', xp: 0 },
  { level: 2, name: 'Sprout', xp: 60 },
  { level: 3, name: 'Sapling', xp: 150 },
  { level: 4, name: 'First Bud', xp: 280 },
  { level: 5, name: 'Blossom', xp: 460 },
  { level: 6, name: 'Garden', xp: 690 },
  { level: 7, name: 'Orchard', xp: 980 },
  { level: 8, name: 'Canopy', xp: 1340 },
  { level: 9, name: 'Sanctuary', xp: 1780 },
  { level: 10, name: 'Wildwood', xp: 2300 },
];

export const CHECKIN_MOODS: { label: string; color: string }[] = [
  { label: 'Rough', color: '#8f86b3' },
  { label: 'Low', color: '#8ca9bc' },
  { label: 'Okay', color: '#ccb9a8' },
  { label: 'Good', color: '#e8c486' },
  { label: 'Great', color: '#e698a5' },
];

export const FEEL_WORDS = [
  'calm',
  'radiant',
  'grounded',
  'free',
  'focused',
  'abundant',
  'magnetic',
  'rested',
  'bold',
  'soft',
  'proud',
  'creative',
  'present',
  'expansive',
  'loved',
  'clear',
];

export const STARTER_HABITS: {
  name: string;
  areaId: string;
  kind: 'binary' | 'count';
  target: number;
  unit: string;
  xp: number;
}[] = [
  { name: 'Drink water', areaId: 'body', kind: 'count', target: 8, unit: 'glasses', xp: 15 },
  { name: 'Move / workout', areaId: 'body', kind: 'count', target: 45, unit: 'min', xp: 25 },
  { name: 'Sleep 8 hours', areaId: 'body', kind: 'binary', target: 1, unit: 'done', xp: 20 },
  { name: 'Meditation', areaId: 'mind', kind: 'count', target: 15, unit: 'min', xp: 15 },
  { name: 'Read', areaId: 'mind', kind: 'count', target: 20, unit: 'pages', xp: 20 },
  { name: 'Deep work', areaId: 'work', kind: 'count', target: 90, unit: 'min', xp: 30 },
  { name: 'Journal 5 minutes', areaId: 'mind', kind: 'binary', target: 1, unit: 'done', xp: 15 },
  { name: 'No-spend day', areaId: 'money', kind: 'binary', target: 1, unit: 'done', xp: 20 },
  { name: 'Check my numbers', areaId: 'money', kind: 'binary', target: 1, unit: 'done', xp: 15 },
  { name: 'Call someone I love', areaId: 'joy', kind: 'binary', target: 1, unit: 'done', xp: 15 },
  { name: 'Skincare AM', areaId: 'body', kind: 'binary', target: 1, unit: 'done', xp: 10 },
  { name: 'Skincare PM', areaId: 'body', kind: 'binary', target: 1, unit: 'done', xp: 10 },
  { name: 'Clean 10 minutes', areaId: 'joy', kind: 'binary', target: 1, unit: 'done', xp: 10 },
  { name: '10,000 steps', areaId: 'body', kind: 'binary', target: 1, unit: 'done', xp: 20 },
];

export const JOURNAL_PROMPT_GROUPS: {
  id: string;
  label: string;
  prompts: string[];
}[] = [
  {
    id: 'gratitude',
    label: 'Gratitude',
    prompts: [
      'Three tiny comforts that made today feel softer than expected.',
      'Where am I already abundant right now?',
      'Which ordinary moment from this week do I want to remember in five years?',
      'Who quietly made my life lighter recently, and how can I thank them?',
      'What about my home, body, or routine am I gently taking for granted?',
      'What went better than my worried mind predicted?',
      'Describe a small win from this month that deserves a quiet celebration.',
    ],
  },
  {
    id: 'growth',
    label: 'Self-Growth',
    prompts: [
      'Who do I become when I keep the promises I make to myself?',
      'What decision have I been postponing, and what is the smallest next step?',
      'Where did I hold back this week, and what would bold look like?',
      'What boundary would protect my peace this week?',
      'What standard am I softly raising for myself?',
      'What am I proud of that nobody else saw?',
      'What habit or thought pattern am I outgrowing?',
      'What am I genuinely curious about lately?',
    ],
  },
  {
    id: 'faith',
    label: 'Faith & Peace',
    prompts: [
      'Where did I notice mercy or quiet ease showing up in my day?',
      'What worry am I finally ready to hand over and trust the timing of?',
      'What does rest feel like when I stop trying to earn it?',
      'What does my body and heart need from me right now?',
      'How can my work or daily care feel calm and meaningful today?',
      'Who can I keep in a sincere silent prayer tonight?',
      'What reminder brings my heart back to stillness when life feels loud?',
    ],
  },
  {
    id: 'heavy',
    label: 'Heavy Days',
    prompts: [
      'What is sitting heavy on my chest today that I can put on paper instead?',
      'If a friend felt exactly how I feel right now, what would I gently tell them?',
      'What can I drop, delay, or do at half-energy today without guilt?',
      'What is draining me most lately—and is it actually mine to carry?',
      'What do I need to forgive myself for this week?',
      'What is one tiny grounding thing I can do in the next ten minutes?',
      'Which feeling just wants to be named right now instead of fixed?',
    ],
  },
  {
    id: 'dreams',
    label: 'Dreams & 2027',
    prompts: [
      'What would the gentlest, most intentional version of today look like?',
      'What am I ready to leave behind in 2026?',
      'What does a rich life mean to me beyond numbers?',
      'What made me feel most alive recently?',
      'What would I try if I trusted myself completely?',
      'Which relationship deserves more of my quiet presence?',
      'What does "enough" look like this month?',
      'If 2027 were a book, what would this chapter be titled?',
      'Describe an ordinary Tuesday in December 2027, in detail.',
      'What will my future self thank me for doing this week?',
    ],
  },
];

export const JOURNAL_PROMPTS: string[] = JOURNAL_PROMPT_GROUPS.flatMap(
  (g) => g.prompts
);

export const OPEN_WHEN_PRESETS = [
  'Open when you feel overwhelmed',
  'Open when you need hope',
  'Open when you celebrate a win',
  'Open when you doubt yourself',
  'Open on a quiet evening',
];

export const BOOK_GENRES = [
  'Fiction',
  'Thriller',
  'Self-Growth',
  'Islamic / Faith',
  'Biography',
  'Fantasy',
  'Romance',
  'Non-Fiction',
  'Poetry',
  'History',
];

export const PRINTED_SPINE_STYLES: {
  bg: string;
  ink: string;
  accent: string;
  band?: string;
}[] = [
  { bg: '#c9382b', ink: '#fff4e6', accent: '#f7d8b5' }, // vermilion red
  { bg: '#264173', ink: '#f2f5ff', accent: '#c9d7f5' }, // deep navy
  { bg: '#dce3f2', ink: '#1f2b4d', accent: '#4a5f99' }, // soft periwinkle
  { bg: '#23242b', ink: '#f5efe6', accent: '#e0a96d', band: '#f5efe6' }, // charcoal w/ cream band
  { bg: '#9fd0df', ink: '#173842', accent: '#2f6f80' }, // pale sky blue
  { bg: '#386641', ink: '#f6f2e2', accent: '#d8e2b8' }, // forest sage
  { bg: '#6b3a54', ink: '#faeef3', accent: '#e6b8cc' }, // dusty plum
  { bg: '#d4a353', ink: '#291b0a', accent: '#5e3f18' }, // warm ochre
  { bg: '#b85c48', ink: '#fff4ec', accent: '#f2d0be' }, // terracotta
  { bg: '#e3d9f0', ink: '#32204f', accent: '#6d4fa1' }, // soft lavender
];

export const BOOK_SPINE_COLORS = [
  '#5a2a42',
  '#384f7d',
  '#9c7a49',
  '#486a59',
  '#62548c',
  '#8c3f52',
  '#3f6b75',
  '#3a344c',
  '#b56c5c',
  '#70344b',
];

export const TASBIH_PHRASES = [
  'SubhanAllah',
  'Alhamdulillah',
  'Allahu Akbar',
  'Astaghfirullah',
  'La ilaha illallah',
];

export const MORNING_ADHKAR = [
  'Ayat al-Kursi (1×)',
  'Surah Al-Ikhlas, Al-Falaq & An-Nas (3×)',
  'Morning gratitude dua (Asbahna...)',
  'Sayyid al-Istighfar (1×)',
  'Salawat upon the Prophet ﷺ (10×)',
];

export const EVENING_ADHKAR = [
  'Ayat al-Kursi before rest',
  'Surah Al-Ikhlas, Al-Falaq & An-Nas (3×)',
  'Last two verses of Surah Al-Baqarah',
  'Forgiveness & letting go of the day',
  'Dua for peaceful sleep',
];

export const SPIRITUAL_PROMPTS = [
  'Where did I notice Allah’s mercy quietly showing up today?',
  'What worry can I hand over in Dua tonight?',
  'Which small blessing am I ready to thank Alhamdulillah for?',
  'How did I soften my heart toward myself or someone else today?',
  'What verse, reminder, or moment brought me stillness this week?',
  'What am I praying for that I want to trust the timing of?',
  'How can my work or rest today feel like an act of devotion?',
  'Who can I silently make a heartfelt Dua for today?',
];

export const FAITH_AFFIRMATIONS = [
  'Verily, with hardship comes ease.',
  'What is written for me will never miss me, and it will arrive in the best time.',
  'Allah does not burden a soul beyond what it can bear.',
  'My quiet prayers are heard, even when I am still waiting.',
  'Rest is trust — I do not have to carry tomorrow tonight.',
  'Small, sincere consistency is beloved above perfection.',
];

export const SUPPLEMENT_COLORS: [string, string][] = [
  ['#f6d98e', '#fff3d0'],
  ['#e8c99a', '#f3dfb0'],
  ['#f4a6a6', '#fde7e6'],
  ['#c4b2ea', '#efe8ff'],
  ['#9fc6d6', '#e3f2f7'],
  ['#b7d3a4', '#eef6e8'],
];

export const AI_PROVIDER_META: Record<
  AIProviderId,
  { name: string; defaultModel: string; models: string[]; keyPlaceholder: string }
> = {
  gemini: {
    name: 'Google Gemini',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    keyPlaceholder: 'AIza...',
  },
  claude: {
    name: 'Anthropic Claude',
    defaultModel: 'claude-sonnet-4-20250514',
    models: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-20241022'],
    keyPlaceholder: 'sk-ant-...',
  },
  openai: {
    name: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o'],
    keyPlaceholder: 'sk-...',
  },
};

export function isWinterMonth(d = new Date()): boolean {
  const m = d.getMonth(); // 0=Jan, 11=Dec
  return m === 11 || m === 0;
}

export function createId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function createBlankState(): PlannerState {
  const areas = DEFAULT_LIFE_AREAS.map((a) => ({ ...a }));
  const rates: Record<string, number> = {};
  const boards: Record<string, { affirmation: string; images: (string | null)[] }> = {};
  for (const a of areas) {
    rates[a.id] = 6;
    boards[a.id] = { affirmation: '', images: [null, null, null, null, null, null] };
  }
  boards.all = { affirmation: '', images: [null, null, null, null, null, null] };

  return {
    version: 2,
    onboardingComplete: false,
    name: '',
    word: '',
    intention: '',
    currency: '$',
    waterGoal: 8,
    mood: 'midnight',
    theme: 'dark',
    snow: isWinterMonth(),
    lifeAreas: areas,
    rates,
    overviewCards: DEFAULT_OVERVIEW_CARDS.map((c) => ({ ...c })),
    habits: [],
    habitLog: {},
    goals: [],
    items: {},
    days: {},
    weeks: {},
    rituals: {
      morning: [
        { id: createId(), name: 'Glass of water & daylight' },
        { id: createId(), name: 'Check top priority for today' },
      ],
      evening: [
        { id: createId(), name: 'Reflect & plan tomorrow' },
        { id: createId(), name: 'Wind down off screens' },
      ],
    },
    ritualLog: {},
    water: {},
    sleep: {},
    calm: {},
    focus: {},
    checkins: {},
    closedDays: {},
    books: [],
    journal: [],
    letter: { text: '', sealed: false },
    letters: [],
    vision: {
      activeArea: 'all',
      boards,
    },
    countdowns: [],
    feels: [],
    brainDump: [],
    lowEnergyMode: false,
    graceDays: {},
    nudges: {
      morningEnabled: false,
      morningTime: '08:30',
      eveningEnabled: false,
      eveningTime: '21:00',
    },
    lifeCare: {
      cycle: {
        lastPeriodStart: '',
        cycleLength: 28,
        periodLength: 5,
        periodDays: {},
      },
      adminItems: [],
      birthdays: [],
      people: [],
      trips: [],
      supplements: [],
      supplementLog: {},
      steps: {},
      stepGoal: 8000,
      workouts: {},
    },
    spiritual: {
      city: 'Karachi',
      country: 'Pakistan',
      method: 1,
      prayers: {},
      tasbih: {
        phrase: 'SubhanAllah',
        target: 33,
        count: 0,
        todayTotal: {},
      },
      adhkarLog: {},
      quran: {
        surah: 'Al-Fatihah',
        juz: 1,
        page: 1,
        reflections: [],
      },
      duas: [],
      fasts: {},
      qadaOwed: 0,
      qadaDone: 0,
      reflections: [],
      graceOverride: {},
    },
    wrappedPhotos: {},
    wealth: {
      incomeTarget: 0,
      saveTarget: 0,
      investTarget: 0,
      netWorthTarget: 0,
      netWorthNow: 0,
      months: Array.from({ length: 12 }, () => ({
        income: '',
        saved: '',
        invested: '',
      })),
      jar: { name: 'Rainy-day fund', goal: 0, now: 0 },
      spend: {},
      statement: '',
    },
    timeAudit: {
      hourlyRate: 0,
      items: [],
    },
    ai: {
      provider: 'gemini',
      model: AI_PROVIDER_META.gemini.defaultModel,
      apiKey: '',
      includeCalendar: true,
      includeGmail: true,
    },
    bonusXp: 0,
    lastForestLevel: 1,
    since: dateKey(todayDate()),
  };
}

export function mergeWithDefaults(raw: Partial<PlannerState>): PlannerState {
  const base = createBlankState();
  const lifeAreas =
    Array.isArray(raw.lifeAreas) && raw.lifeAreas.length > 0
      ? raw.lifeAreas.some((a) => a.id === 'spiritual')
        ? raw.lifeAreas
        : [...raw.lifeAreas, { id: 'spiritual', name: 'Spiritual', color: '#c4a6e8' }]
      : base.lifeAreas;

  // Ensure any newly introduced overview cards are appended without losing user ordering
  const existingCards = Array.isArray(raw.overviewCards) ? raw.overviewCards : [];
  const seen = new Set(existingCards.map((c) => c.id));
  const mergedCards = [
    ...existingCards,
    ...DEFAULT_OVERVIEW_CARDS.filter((c) => !seen.has(c.id)),
  ];

  const migratedLetters =
    Array.isArray(raw.letters) && raw.letters.length > 0
      ? raw.letters
      : raw.letter?.text?.trim()
      ? [
          {
            id: 'legacy-future-2027',
            kind: 'future' as const,
            title: 'Dear me, December 2027',
            unlockDate: '2027-12-31',
            text: raw.letter.text,
            sealed: Boolean(raw.letter.sealed),
            sealedAt: raw.letter.sealedAt,
            createdAt: raw.letter.sealedAt || new Date().toISOString(),
          },
        ]
      : [];

  return {
    ...base,
    ...raw,
    version: 2,
    lifeAreas,
    overviewCards: mergedCards,
    rates: { ...base.rates, ...(raw.rates ?? {}) },
    rituals: {
      morning: raw.rituals?.morning ?? base.rituals.morning,
      evening: raw.rituals?.evening ?? base.rituals.evening,
    },
    vision: {
      activeArea: raw.vision?.activeArea ?? 'all',
      boards: { ...base.vision.boards, ...(raw.vision?.boards ?? {}) },
    },
    ai: {
      ...base.ai,
      ...(raw.ai ?? {}),
    },
    letter: {
      ...base.letter,
      ...(raw.letter ?? {}),
    },
    letters: migratedLetters,
    wealth: {
      ...base.wealth,
      ...(raw.wealth ?? {}),
      months:
        Array.isArray(raw.wealth?.months) && raw.wealth.months.length === 12
          ? raw.wealth.months
          : base.wealth.months,
      jar: {
        ...base.wealth.jar,
        ...(raw.wealth?.jar ?? {}),
      },
      spend: raw.wealth?.spend ?? base.wealth.spend,
    },
    timeAudit: {
      hourlyRate: raw.timeAudit?.hourlyRate ?? base.timeAudit.hourlyRate,
      items: Array.isArray(raw.timeAudit?.items)
        ? raw.timeAudit.items
        : base.timeAudit.items,
    },
    brainDump: Array.isArray(raw.brainDump) ? raw.brainDump : base.brainDump,
    lowEnergyMode: Boolean(raw.lowEnergyMode),
    graceDays: raw.graceDays ?? base.graceDays,
    nudges: {
      ...base.nudges,
      ...(raw.nudges ?? {}),
    },
    lifeCare: {
      ...base.lifeCare,
      ...(raw.lifeCare ?? {}),
      cycle: {
        ...base.lifeCare.cycle,
        ...(raw.lifeCare?.cycle ?? {}),
        periodDays: raw.lifeCare?.cycle?.periodDays ?? {},
      },
      adminItems: Array.isArray(raw.lifeCare?.adminItems) ? raw.lifeCare.adminItems : [],
      birthdays: Array.isArray(raw.lifeCare?.birthdays) ? raw.lifeCare.birthdays : [],
      people: Array.isArray(raw.lifeCare?.people) ? raw.lifeCare.people : [],
      trips: Array.isArray(raw.lifeCare?.trips) ? raw.lifeCare.trips : [],
      supplements: Array.isArray(raw.lifeCare?.supplements) ? raw.lifeCare.supplements : [],
      supplementLog: raw.lifeCare?.supplementLog ?? {},
      steps: raw.lifeCare?.steps ?? {},
      stepGoal: raw.lifeCare?.stepGoal ?? 8000,
      workouts: raw.lifeCare?.workouts ?? {},
    },
    spiritual: {
      ...base.spiritual,
      ...(raw.spiritual ?? {}),
      prayers: raw.spiritual?.prayers ?? {},
      tasbih: {
        ...base.spiritual.tasbih,
        ...(raw.spiritual?.tasbih ?? {}),
        todayTotal: raw.spiritual?.tasbih?.todayTotal ?? {},
      },
      adhkarLog: raw.spiritual?.adhkarLog ?? {},
      quran: {
        ...base.spiritual.quran,
        ...(raw.spiritual?.quran ?? {}),
        reflections: Array.isArray(raw.spiritual?.quran?.reflections)
          ? raw.spiritual.quran.reflections
          : [],
      },
      duas: Array.isArray(raw.spiritual?.duas) ? raw.spiritual.duas : [],
      fasts: raw.spiritual?.fasts ?? {},
      reflections: Array.isArray(raw.spiritual?.reflections)
        ? raw.spiritual.reflections
        : [],
      graceOverride: raw.spiritual?.graceOverride ?? {},
    },
    wrappedPhotos: raw.wrappedPhotos ?? {},
  };
}
