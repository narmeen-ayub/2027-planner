import type {
  ConciergeAction,
  GmailSummary,
  GoogleCalendarEvent,
  PlannerState,
} from '@/types/planner';
import { CHECKIN_MOODS } from '@/lib/defaults';
import {
  computeTotalXp,
  dateKey,
  formatFullDate,
  getForestLevelInfo,
  getHabitStreak,
  goalProgress,
  isHabitDone,
  lastNDays,
  mondayOf,
  todayDate,
} from '@/lib/dates';

export const CONCIERGE_SYSTEM_PROMPT = `You are a thoughtful, discerning personal Concierge inside a private 2027 life planner.
Your tone is calm, warm, sharp, and specific — like a trusted mentor who reads the user's real data instead of giving generic advice.
Rules:
- Speak plainly and concisely (under 300 words unless asked for a detailed plan).
- Reference their exact numbers, names, life areas, streaks, and schedule.
- No heavy markdown clutter — use short plain section lines and simple dashes.
- End with one gentle, illuminating question to sit with.
- When concrete planner updates would genuinely help (adding tasks, rescheduling unfinished items, creating habits, setting Q1–Q4 milestones for a goal, adding a goal, or logging a check-in), include a single optional structured proposal block at the very end wrapped EXACTLY in :::actions and ::: with valid JSON array:

:::actions
[
  {"type":"add_tasks","label":"Add 2 focus blocks for tomorrow","tasks":[{"title":"Deep work on launch","time":"09:30","date":"YYYY-MM-DD","areaId":"work"}]},
  {"type":"reschedule_unfinished","label":"Move unfinished tasks to tomorrow"},
  {"type":"add_habits","label":"Plant 1 evening habit","habits":[{"name":"Read 15 pages","areaId":"mind","kind":"count","target":15,"unit":"pages"}]},
  {"type":"add_goal_milestones","label":"Set Q1–Q4 milestones","goalTitle":"...","milestones":["Q1...","Q2...","Q3...","Q4..."]},
  {"type":"add_goal","label":"Add goal","goal":{"title":"...","areaId":"work","why":"...","target":10,"unit":"...","milestones":["...","...","...","..."]}},
  {"type":"log_checkin","label":"Set today's One Thing","oneThing":"..."}
]
:::

Only include actions when they directly answer the user's request. Valid life area IDs will be listed in the planner context.`;

export function buildPlannerContext(
  state: PlannerState,
  calendarEvents?: GoogleCalendarEvent[],
  gmailSummary?: GmailSummary | null
): string {
  const t = todayDate();
  const tk = dateKey(t);
  const last7 = lastNDays(7, t);
  const totalXp = computeTotalXp(state);
  const { current: forest } = getForestLevelInfo(totalXp);
  const areaById = Object.fromEntries(state.lifeAreas.map((a) => [a.id, a.name]));

  const lines: string[] = [];
  lines.push(`Today: ${formatFullDate(t)}`);
  lines.push(`Name: ${state.name || 'Not set'} | Word of 2027: ${state.word || 'Not set'}`);
  if (state.intention) lines.push(`Intention: ${state.intention}`);
  lines.push(
    `Life areas (id: name — rating/10): ${state.lifeAreas
      .map((a) => `${a.id}: ${a.name} (${state.rates[a.id] ?? 5}/10)`)
      .join(', ')}`
  );
  lines.push(`Forest level: Lv ${forest.level} ${forest.name} (${totalXp} XP)`);
  lines.push(`Hydration today: ${state.water[tk] ?? 0}/${state.waterGoal} glasses`);
  if (state.sleep[tk]) lines.push(`Sleep last night: ${state.sleep[tk]} hours`);
  lines.push(`Focus minutes today: ${state.focus[tk] ?? 0} min`);
  lines.push(
    `Breathing sessions last 7 days: ${last7.reduce(
      (sum, d) => sum + (state.calm[dateKey(d)] ?? 0),
      0
    )}`
  );

  const ci = state.checkins[tk];
  if (ci) {
    lines.push(
      `Today check-in: ${CHECKIN_MOODS[ci.mood]?.label ?? 'Okay'}, energy ${ci.energy}/10`
    );
  }
  const dayMeta = state.days[tk];
  if (dayMeta?.oneThing) lines.push(`Today's One Thing: ${dayMeta.oneThing}`);

  const todayItems = state.items[tk] ?? [];
  lines.push(
    `Today's schedule (${todayItems.filter((i) => i.done).length}/${todayItems.length} done): ${
      todayItems.length
        ? todayItems
            .map(
              (i) =>
                `${i.time ? i.time + ' ' : ''}${i.title} [${
                  areaById[i.areaId] ?? i.areaId
                }]${i.done ? ' (done)' : ''}`
            )
            .join('; ')
        : 'none yet'
    }`
  );

  const wk = state.weeks[dateKey(mondayOf(t))];
  if (wk?.big3?.some(Boolean)) {
    lines.push(`This week's Big Three: ${wk.big3.filter(Boolean).join('; ')}`);
  }

  lines.push(
    `Habits (${state.habits.length}): ${
      state.habits.length
        ? state.habits
            .map((h) => {
              const done7 = last7.filter((d) => isHabitDone(state, h, dateKey(d))).length;
              const streak = getHabitStreak(state, h, t);
              return `${h.name} [${h.areaId}] ${done7}/7 this week, streak ${streak}`;
            })
            .join('; ')
        : 'none yet'
    }`
  );

  lines.push(
    `Goals (${state.goals.length}): ${
      state.goals.length
        ? state.goals
            .map(
              (g) =>
                `${g.title} [${g.areaId}] ${Math.round(goalProgress(g) * 100)}%${
                  g.target > 0 ? ` (${g.current}/${g.target} ${g.unit})` : ''
                }; milestones: ${g.milestones
                  .map((m, i) => `Q${i + 1}:${m.title}${m.done ? '(done)' : ''}`)
                  .join(', ')}`
            )
            .join(' | ')
        : 'none yet'
    }`
  );

  const reading = state.books.filter((b) => b.status === 'reading');
  if (reading.length) {
    lines.push(
      `Reading now: ${reading
        .map((b) => `${b.title} by ${b.author} (p.${b.currentPage}/${b.pages})`)
        .join('; ')}`
    );
  }

  // Wealth summary
  const w = state.wealth;
  if (w) {
    const incYtd = w.months.reduce((s, m) => s + (Number(m.income) || 0), 0);
    const saveYtd = w.months.reduce((s, m) => s + (Number(m.saved) || 0), 0);
    const invYtd = w.months.reduce((s, m) => s + (Number(m.invested) || 0), 0);
    const loggedMonths = w.months.filter((m) => m.income !== '').length;
    if (w.incomeTarget || w.saveTarget || w.investTarget || w.netWorthTarget || incYtd || w.jar.now) {
      lines.push(
        `Wealth (${state.currency}): income YTD ${incYtd} of ${w.incomeTarget}, saved ${saveYtd} of ${w.saveTarget}, invested ${invYtd} of ${w.investTarget}, net worth ${w.netWorthNow} of ${w.netWorthTarget} (${loggedMonths} months logged). Savings jar "${w.jar.name}": ${w.jar.now} of ${w.jar.goal}.`
      );
    }
  }

  // Time & AI Audit summary
  const ta = state.timeAudit;
  if (ta && ta.items.length > 0) {
    const totalH = ta.items.reduce((s, i) => s + (Number(i.hours) || 0), 0);
    const keepH = ta.items
      .filter((i) => i.mode === 'keep')
      .reduce((s, i) => s + (Number(i.hours) || 0), 0);
    lines.push(
      `Time audit (${totalH}h/wk total, ${Math.max(0, totalH - keepH)}h/wk reclaimable, hourly worth ${state.currency}${ta.hourlyRate || '?'}): ${ta.items
        .map((i) => `${i.name} ${i.hours}h (${i.mode})`)
        .join('; ')}`
    );
  }

  // Brain dump inbox
  if (state.brainDump?.length) {
    lines.push(
      `Unsorted Brain Dump (${state.brainDump.length} items): ${state.brainDump
        .slice(0, 12)
        .map((b) => b.text)
        .join(' | ')}`
    );
  }

  // Spiritual summary
  const sp = state.spiritual;
  if (sp) {
    const p = sp.prayers?.[tk] ?? {};
    const prayed = [p.fajr, p.dhuhr, p.asr, p.maghrib, p.isha].filter(Boolean).length;
    const answered = sp.duas?.filter((d) => d.answered).length ?? 0;
    lines.push(
      `Spiritual today: ${prayed}/5 Salah logged, Quran ${sp.quran.surah} p.${sp.quran.page}, ${answered} answered duas saved.`
    );
  }

  if (state.ai.includeCalendar && calendarEvents && calendarEvents.length > 0) {
    lines.push(
      `Google Calendar today: ${calendarEvents
        .map((e) => {
          const tm = e.start?.dateTime
            ? new Date(e.start.dateTime).toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'All day';
          return `${tm} ${e.summary}`;
        })
        .join('; ')}`
    );
  }

  if (state.ai.includeGmail && gmailSummary) {
    lines.push(
      `Gmail primary unread: ${gmailSummary.unreadCount}. Latest: ${gmailSummary.messages
        .slice(0, 3)
        .map((m) => `"${m.subject}" from ${m.from}`)
        .join('; ')}`
    );
  }

  return lines.join('\n');
}

export function extractConciergeActions(raw: string): {
  cleanText: string;
  actions: ConciergeAction[];
} {
  const regex = /:::actions\s*([\s\S]*?)\s*:::/;
  const match = raw.match(regex);
  if (!match) return { cleanText: raw.trim(), actions: [] };

  let actions: ConciergeAction[] = [];
  try {
    const parsed = JSON.parse(match[1]);
    if (Array.isArray(parsed)) {
      actions = parsed.filter((a): a is ConciergeAction => Boolean(a && typeof a.type === 'string' && typeof a.label === 'string'));
    }
  } catch {
    actions = [];
  }
  const cleanText = raw.replace(regex, '').trim();
  return { cleanText, actions };
}
