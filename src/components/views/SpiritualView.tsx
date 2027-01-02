'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Heart,
  MoonStar,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import {
  EVENING_ADHKAR,
  FAITH_AFFIRMATIONS,
  MORNING_ADHKAR,
  SPIRITUAL_PROMPTS,
  TASBIH_PHRASES,
  createId,
} from '@/lib/defaults';
import {
  dateKey,
  daysDiff,
  isSpiritualGraceDay,
  todayDate,
} from '@/lib/dates';

const PRAYER_LIST: {
  key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  label: string;
  timeKey: 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
}[] = [
  { key: 'fajr', label: 'Fajr', timeKey: 'Fajr' },
  { key: 'dhuhr', label: 'Dhuhr', timeKey: 'Dhuhr' },
  { key: 'asr', label: 'Asr', timeKey: 'Asr' },
  { key: 'maghrib', label: 'Maghrib', timeKey: 'Maghrib' },
  { key: 'isha', label: 'Isha', timeKey: 'Isha' },
];

const RAMADAN_2027 = new Date(2027, 1, 8); // approx Feb 8, 2027
const EID_2027 = new Date(2027, 2, 10); // approx Mar 10, 2027

export function SpiritualView() {
  const { state, updateState, emitXp, toast } = usePlanner();
  const sp = state.spiritual;
  const today = todayDate();
  const tk = dateKey(today);
  const prayerLog = sp.prayers[tk] ?? {};
  const graceActive = isSpiritualGraceDay(state, tk);

  const [loadingTimes, setLoadingTimes] = useState(false);
  const [tasbihPulse, setTasbihPulse] = useState(0);
  const [cityInput, setCityInput] = useState(sp.city || 'Karachi');
  const [countryInput, setCountryInput] = useState(sp.country || 'Pakistan');

  const [customPhrase, setCustomPhrase] = useState('');
  const [duaInput, setDuaInput] = useState('');
  const [ayahSurah, setAyahSurah] = useState(sp.quran.surah || '');
  const [ayahRef, setAyahRef] = useState('');
  const [ayahNote, setAyahNote] = useState('');

  const [promptIdx, setPromptIdx] = useState(0);
  const [affirmIdx, setAffirmIdx] = useState(0);
  const [reflGrat, setReflGrat] = useState('');
  const [reflText, setReflText] = useState('');

  const fetchPrayerTimes = async (city = cityInput, country = countryInput) => {
    setLoadingTimes(true);
    try {
      const res = await fetch(
        `/api/spiritual/prayer-times?city=${encodeURIComponent(city)}&country=${encodeURIComponent(
          country
        )}&method=${sp.method || 1}`
      );
      const data = await res.json();
      if (data.ok && data.timings) {
        updateState((prev) => ({
          ...prev,
          spiritual: {
            ...prev.spiritual,
            city: data.city,
            country: data.country,
            cachedDate: tk,
            cachedHijri: data.hijriDate || '',
            cachedTimings: data.timings,
          },
        }));
      }
    } catch {
      // Fail quietly offline
    } finally {
      setLoadingTimes(false);
    }
  };

  useEffect(() => {
    if (sp.cachedDate !== tk || !sp.cachedTimings) {
      fetchPrayerTimes(sp.city || 'Karachi', sp.country || 'Pakistan');
    }
  }, []);

  const togglePrayer = (
    key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'tahajjud' | 'sunnah',
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const nextVal = !prayerLog[key];
    updateState((prev) => ({
      ...prev,
      spiritual: {
        ...prev.spiritual,
        prayers: {
          ...prev.spiritual.prayers,
          [tk]: { ...prev.spiritual.prayers[tk], [key]: nextVal },
        },
      },
    }));
    if (nextVal) emitXp(e.currentTarget, '+8 XP · Nur', 'var(--gold)');
  };

  const toggleGraceToday = () => {
    updateState((prev) => ({
      ...prev,
      spiritual: {
        ...prev.spiritual,
        graceOverride: {
          ...prev.spiritual.graceOverride,
          [tk]: !graceActive,
        },
      },
    }));
    toast(!graceActive ? 'Grace mode enabled for today.' : 'Grace mode paused — Salah open.');
  };

  // Next prayer calculation
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const toMin = (t?: string) => {
    if (!t || !t.includes(':')) return 9999;
    const [h, m] = t.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const nextPrayer =
    PRAYER_LIST.find((p) => toMin(sp.cachedTimings?.[p.timeKey]) > nowMin) ??
    PRAYER_LIST[0];

  const tasbihTarget = sp.tasbih.target || 33;
  const tasbihPct = Math.min(1, sp.tasbih.count / tasbihTarget);
  const tasbihRingLen = 2 * Math.PI * 58;
  const tapTasbih = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextCount = sp.tasbih.count + 1;
    const nextToday = (sp.tasbih.todayTotal[tk] ?? 0) + 1;
    updateState((prev) => ({
      ...prev,
      spiritual: {
        ...prev.spiritual,
        tasbih: {
          ...prev.spiritual.tasbih,
          count: nextCount >= tasbihTarget ? 0 : nextCount,
          todayTotal: { ...prev.spiritual.tasbih.todayTotal, [tk]: nextToday },
        },
      },
    }));
    if (nextCount >= tasbihTarget) {
      emitXp(e.currentTarget, `+10 XP · ${tasbihTarget} complete`, 'var(--gold)');
      toast(`${sp.tasbih.phrase} × ${tasbihTarget} completed.`);
    }
    setTasbihPulse(Date.now());
  };

  const addDua = (e: React.FormEvent) => {
    e.preventDefault();
    if (!duaInput.trim()) return;
    updateState((prev) => ({
      ...prev,
      spiritual: {
        ...prev.spiritual,
        duas: [
          {
            id: createId(),
            text: duaInput.trim(),
            createdAt: new Date().toISOString(),
            answered: false,
          },
          ...prev.spiritual.duas,
        ],
      },
    }));
    setDuaInput('');
  };

  const saveVerse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ayahNote.trim()) return;
    updateState((prev) => ({
      ...prev,
      spiritual: {
        ...prev.spiritual,
        quran: {
          ...prev.spiritual.quran,
          reflections: [
            {
              id: createId(),
              surah: ayahSurah.trim() || prev.spiritual.quran.surah || 'Quran',
              ayah: ayahRef.trim(),
              note: ayahNote.trim(),
              date: tk,
            },
            ...prev.spiritual.quran.reflections,
          ],
        },
      },
    }));
    setAyahRef('');
    setAyahNote('');
    toast('Verse reflection saved.');
  };

  const saveReflection = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!reflText.trim() && !reflGrat.trim()) return;
    updateState((prev) => ({
      ...prev,
      spiritual: {
        ...prev.spiritual,
        reflections: [
          {
            id: createId(),
            date: tk,
            prompt: SPIRITUAL_PROMPTS[promptIdx % SPIRITUAL_PROMPTS.length],
            gratitude: reflGrat.trim(),
            text: reflText.trim(),
          },
          ...prev.spiritual.reflections,
        ],
      },
    }));
    emitXp(e.currentTarget, '+15 XP · Stillness');
    setReflGrat('');
    setReflText('');
    toast('Saved to your sanctuary.');
  };

  const daysToRamadan = daysDiff(today, RAMADAN_2027);
  const daysToEid = daysDiff(today, EID_2027);
  const activeDuas = sp.duas.filter((d) => !d.answered);
  const answeredDuas = sp.duas.filter((d) => d.answered);
  const todayFast = sp.fasts[tk];
  const prayedCount = PRAYER_LIST.filter((p) => prayerLog[p.key]).length;
  const quranPct = Math.min(100, Math.round(((sp.quran.page || 0) / 604) * 100));

  return (
    <div className="space-y-5 anim-fade-in">
      {/* Starry Crescent & Warm Lantern Hero */}
      <section
        className="relative overflow-hidden rounded-[28px] border border-[var(--glass-b)] p-6 sm:p-8 text-[#f6f1eb] shadow-2xl"
        style={{
          background:
            'radial-gradient(60% 90% at 88% 18%, rgba(217,189,143,0.22), transparent 65%), linear-gradient(155deg, var(--p2), var(--deep))',
        }}
      >
        <svg
          viewBox="0 0 600 180"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-80"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {[
            [40, 32],
            [115, 58],
            [210, 26],
            [330, 44],
            [440, 28],
            [520, 62],
            [560, 128],
            [480, 134],
          ].map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={i % 2 === 0 ? 1.6 : 1.1}
              fill="#fff5dc"
              className="anim-twinkle"
              style={{ animationDelay: `${i * 0.4}s` }}
            />
          ))}
          {/* Warm glowing lantern with subtle pulse */}
          <g transform="translate(520, 12)">
            <g className="anim-float">
              <line x1="20" y1="0" x2="20" y2="28" stroke="var(--gold)" strokeWidth="1.2" />
              <circle cx="20" cy="48" r="30" fill="#ffd98a" opacity="0.22" className="anim-twinkle" />
              <path d="M12 30 H28 L31 38 L27 64 H13 L9 38 Z" fill="rgba(255,220,145,0.28)" stroke="var(--gold)" strokeWidth="1.2" />
              <ellipse cx="20" cy="49" rx="4" ry="7" fill="#ffe6a3" className="anim-candle" />
            </g>
          </g>
        </svg>

        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-[11.5px] uppercase tracking-[0.22em] text-[#f3dfb0]">
              <MoonStar className="h-3.5 w-3.5" />
              <span>Spiritual Sanctuary{sp.cachedHijri ? ` · ${sp.cachedHijri}` : ''}</span>
            </div>
            <h1 className="font-serif-display text-3xl sm:text-5xl leading-tight">
              A quiet place for your heart
            </h1>
            <p className="text-[14.5px] text-white/80">
              {graceActive
                ? 'Grace Day active — Salah gently pauses with zero broken streaks. Lean into Dhikr, Dua & stillness.'
                : sp.cachedTimings?.[nextPrayer.timeKey]
                ? `Next prayer: ${nextPrayer.label} at ${sp.cachedTimings[nextPrayer.timeKey]} (${prayedCount} of 5 today).`
                : `${prayedCount} of 5 prayers checked in today.`}
            </p>
          </div>

          <button
            type="button"
            onClick={toggleGraceToday}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] transition-all ${
              graceActive
                ? 'border-[#f3b6c6]/70 bg-[#f3b6c6]/20 text-[#ffeef3]'
                : 'border-white/25 bg-white/10 text-white/90 hover:bg-white/20'
            }`}
          >
            <Heart className="h-3.5 w-3.5" />
            {graceActive ? 'Grace Day Active (On)' : 'Grace Day Mode'}
          </button>
        </div>
      </section>

      {/* SALAH + LOCAL PRAYER TIMES */}
      <div className="bento-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-2xl text-[var(--ink)]">
              5 Daily Prayers (Salah)
            </h2>
            <p className="text-[12.5px] text-[var(--mute)]">
              {graceActive
                ? 'Paused softly for period / grace day — zero streaks broken.'
                : `Prayer times for ${sp.city}, ${sp.country}`}
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchPrayerTimes(cityInput, countryInput);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              className="input-field w-28 py-1.5 text-[12.5px]"
              placeholder="City"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
            />
            <input
              className="input-field w-28 py-1.5 text-[12.5px]"
              placeholder="Country"
              value={countryInput}
              onChange={(e) => setCountryInput(e.target.value)}
            />
            <button
              type="submit"
              disabled={loadingTimes}
              className="glass-btn flex h-8 w-8 items-center justify-center rounded-full"
              title="Refresh prayer times"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingTimes ? 'animate-spin' : ''}`} />
            </button>
          </form>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {PRAYER_LIST.map((p) => {
            const done = Boolean(prayerLog[p.key]);
            const time = sp.cachedTimings?.[p.timeKey];
            const isNext = !graceActive && nextPrayer.key === p.key && !done;
            return (
              <button
                key={p.key}
                type="button"
                disabled={graceActive}
                onClick={(e) => togglePrayer(p.key, e)}
                className={`rounded-2xl border p-4 text-left transition-all disabled:opacity-55 ${
                  done
                    ? 'border-[var(--gold)] bg-[var(--gold)]/15'
                    : isNext
                    ? 'border-[var(--accent)] bg-[var(--card2)]'
                    : 'border-[var(--line)] bg-[var(--card2)]/60 hover:border-[var(--glass-b)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif-display text-xl text-[var(--ink)]">
                    {p.label}
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      done
                        ? 'border-[var(--gold)] bg-[var(--gold)] text-[#1a1410]'
                        : 'border-[var(--mute)]/60'
                    }`}
                  >
                    {done && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                </div>
                <div className="mt-2 text-[12.5px] tabular-nums text-[var(--mute)]">
                  {graceActive ? 'Grace pause' : time || '—'}
                </div>
              </button>
            );
          })}
        </div>

        {/* Optional Sunnah & Tahajjud */}
        <div className="flex flex-wrap gap-2 pt-1">
          {(['tahajjud', 'sunnah'] as const).map((opt) => {
            const active = Boolean(prayerLog[opt]);
            return (
              <button
                key={opt}
                type="button"
                disabled={graceActive}
                onClick={(e) => togglePrayer(opt, e)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] capitalize transition-all disabled:opacity-50 ${
                  active ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
                }`}
              >
                {active && <Check className="h-3.5 w-3.5" />}
                Optional · {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* TASBIH ORB & ADHKAR */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="bento-card lg:col-span-5 p-5 flex flex-col justify-between items-center space-y-4 text-center">
          <div className="flex w-full items-center justify-between">
            <h2 className="bento-label">Tasbih &amp; Dhikr</h2>
            <div className="flex items-center gap-1.5">
              {([33, 99] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      spiritual: {
                        ...prev.spiritual,
                        tasbih: { ...prev.spiritual.tasbih, target: t, count: 0 },
                      },
                    }))
                  }
                  className={`rounded-full px-2.5 py-0.5 text-[11.5px] ${
                    tasbihTarget === t ? 'pg-btn' : 'glass-btn text-[var(--mute)]'
                  }`}
                >
                  {t}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    spiritual: {
                      ...prev.spiritual,
                      tasbih: { ...prev.spiritual.tasbih, count: 0 },
                    },
                  }))
                }
                className="text-[var(--mute)] hover:text-[var(--ink)] pl-1"
                title="Reset counter"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={tapTasbih}
            className="relative flex h-40 w-40 items-center justify-center rounded-full transition-transform active:scale-95 focus:outline-none"
            aria-label="Tap Tasbih"
          >
            {tasbihPulse > 0 && (
              <span
                key={tasbihPulse}
                aria-hidden="true"
                className="anim-check-ripple pointer-events-none absolute inset-4 rounded-full border-2 border-[var(--gold)]"
              />
            )}
            <svg viewBox="0 0 140 140" className="absolute inset-0 h-full w-full">
              <circle cx="70" cy="70" r="58" fill="var(--card2)" stroke="var(--line)" strokeWidth="8" />
              <circle
                cx="70"
                cy="70"
                r="58"
                fill="none"
                stroke="var(--gold)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${(tasbihRingLen * Math.max(0.01, tasbihPct)).toFixed(1)} ${tasbihRingLen.toFixed(1)}`}
                transform="rotate(-90 70 70)"
              />
            </svg>
            <div className="relative z-10">
              <div className="font-serif-display text-4xl text-[var(--ink)] leading-none">
                {sp.tasbih.count}
              </div>
              <div className="mt-1 text-[11.5px] text-[var(--mute)]">
                of {tasbihTarget}
              </div>
            </div>
          </button>

          <div className="text-[13.5px] font-medium text-[var(--gold)]">
            {sp.tasbih.phrase} · {sp.tasbih.todayTotal[tk] ?? 0} today
          </div>

          <div className="flex flex-wrap justify-center gap-1.5">
            {TASBIH_PHRASES.map((ph) => (
              <button
                key={ph}
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    spiritual: {
                      ...prev.spiritual,
                      tasbih: { ...prev.spiritual.tasbih, phrase: ph, count: 0 },
                    },
                  }))
                }
                className={`rounded-full px-3 py-1 text-[11.5px] ${
                  sp.tasbih.phrase === ph ? 'pg-btn' : 'glass-btn text-[var(--mute)]'
                }`}
              >
                {ph}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!customPhrase.trim()) return;
              updateState((prev) => ({
                ...prev,
                spiritual: {
                  ...prev.spiritual,
                  tasbih: { ...prev.spiritual.tasbih, phrase: customPhrase.trim(), count: 0 },
                },
              }));
              setCustomPhrase('');
            }}
            className="flex w-full gap-2"
          >
            <input
              className="input-field flex-1 py-1.5 text-[12.5px]"
              placeholder="Custom dhikr phrase…"
              value={customPhrase}
              onChange={(e) => setCustomPhrase(e.target.value)}
            />
            <button type="submit" className="glass-btn rounded-xl px-3 text-[12px]">
              Set
            </button>
          </form>
        </div>

        {/* Morning & Evening Adhkar */}
        <div className="bento-card lg:col-span-7 p-5 grid gap-5 sm:grid-cols-2">
          {[
            { title: 'Morning Adhkar', prefix: 'm', list: MORNING_ADHKAR },
            { title: 'Evening Adhkar', prefix: 'e', list: EVENING_ADHKAR },
          ].map((sec) => (
            <div key={sec.prefix} className="space-y-3">
              <h3 className="bento-label">{sec.title}</h3>
              <div className="space-y-2.5">
                {sec.list.map((label, idx) => {
                  const k = `${tk}|${sec.prefix}_${idx}`;
                  const done = Boolean(sp.adhkarLog[k]);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={(e) => {
                        updateState((prev) => ({
                          ...prev,
                          spiritual: {
                            ...prev.spiritual,
                            adhkarLog: { ...prev.spiritual.adhkarLog, [k]: !done },
                          },
                        }));
                        if (!done) emitXp(e.currentTarget, '+5 XP');
                      }}
                      className="flex w-full items-start gap-2.5 text-left text-[13.5px]"
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          done
                            ? 'border-[var(--gold)] bg-[var(--gold)] text-[#1a1410]'
                            : 'border-[var(--gold)]/65'
                        }`}
                      >
                        {done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                      </span>
                      <span className={done ? 'line-through text-[var(--mute)]' : 'text-[var(--ink)]'}>
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* QURAN COMPANION & DUA LIST */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="bento-card lg:col-span-6 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="bento-label">Quran Companion</h2>
            <span className="text-[12px] text-[var(--gold)]">{quranPct}% of Mushaf</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <label className="block space-y-1 text-[11.5px] text-[var(--mute)] col-span-2 sm:col-span-1">
              Surah
              <input
                className="input-field w-full py-1.5 text-[13.5px]"
                value={sp.quran.surah}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    spiritual: {
                      ...prev.spiritual,
                      quran: { ...prev.spiritual.quran, surah: e.target.value },
                    },
                  }))
                }
              />
            </label>
            <label className="block space-y-1 text-[11.5px] text-[var(--mute)]">
              Juz (1–30)
              <input
                type="number"
                min={1}
                max={30}
                className="input-field w-full py-1.5 text-[13.5px]"
                value={sp.quran.juz}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    spiritual: {
                      ...prev.spiritual,
                      quran: {
                        ...prev.spiritual.quran,
                        juz: Math.min(30, Math.max(1, Number(e.target.value) || 1)),
                      },
                    },
                  }))
                }
              />
            </label>
            <label className="block space-y-1 text-[11.5px] text-[var(--mute)]">
              Page (0–604)
              <input
                type="number"
                min={0}
                max={604}
                className="input-field w-full py-1.5 text-[13.5px]"
                value={sp.quran.page}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    spiritual: {
                      ...prev.spiritual,
                      quran: {
                        ...prev.spiritual.quran,
                        page: Math.min(604, Math.max(0, Number(e.target.value) || 0)),
                      },
                    },
                  }))
                }
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--card2)]">
              <div
                className="h-full rounded-full bg-[var(--gold)] transition-all duration-500"
                style={{ width: `${quranPct}%` }}
              />
            </div>
            <div className="flex gap-2">
              {[1, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      spiritual: {
                        ...prev.spiritual,
                        quran: {
                          ...prev.spiritual.quran,
                          page: Math.min(604, (prev.spiritual.quran.page || 0) + n),
                        },
                      },
                    }))
                  }
                  className="glass-btn rounded-full px-3.5 py-1 text-[12px]"
                >
                  +{n} page{n > 1 ? 's' : ''}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={saveVerse} className="space-y-2 border-t border-[var(--line)] pt-3">
            <div className="grid grid-cols-2 gap-2">
              <input
                className="input-field py-1.5 text-[13px]"
                placeholder="Surah name"
                value={ayahSurah}
                onChange={(e) => setAyahSurah(e.target.value)}
              />
              <input
                className="input-field py-1.5 text-[13px]"
                placeholder="Ayah (e.g. 94:5)"
                value={ayahRef}
                onChange={(e) => setAyahRef(e.target.value)}
              />
            </div>
            <textarea
              className="input-field min-h-[64px] w-full resize-none text-[13.5px]"
              placeholder="A verse or reflection that stayed with you…"
              value={ayahNote}
              onChange={(e) => setAyahNote(e.target.value)}
            />
            <button type="submit" className="pg-btn rounded-full px-4 py-1.5 text-[12.5px]">
              Save verse
            </button>
          </form>

          {sp.quran.reflections.length > 0 && (
            <div className="max-h-36 space-y-2 overflow-y-auto pr-1">
              {sp.quran.reflections.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[var(--line)] bg-[var(--card2)] p-3 text-[13px]"
                >
                  <div className="flex justify-between text-[11.5px] text-[var(--gold)]">
                    <span>
                      {r.surah}
                      {r.ayah ? ` · ${r.ayah}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          spiritual: {
                            ...prev.spiritual,
                            quran: {
                              ...prev.spiritual.quran,
                              reflections: prev.spiritual.quran.reflections.filter(
                                (x) => x.id !== r.id
                              ),
                            },
                          },
                        }))
                      }
                      className="text-[var(--mute)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="mt-1 text-[var(--ink)]">{r.note}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Personal Dua List & Answered Keepsake */}
        <div className="bento-card lg:col-span-6 p-5 space-y-4">
          <h2 className="bento-label">Personal Dua List</h2>
          <form onSubmit={addDua} className="flex gap-2">
            <input
              className="input-field flex-1 py-2 text-[14px]"
              placeholder="Write a Dua you’re holding in your heart…"
              value={duaInput}
              onChange={(e) => setDuaInput(e.target.value)}
            />
            <button type="submit" className="pg-btn flex items-center gap-1 rounded-xl px-4 py-2 text-[13.5px]">
              <Plus className="h-4 w-4" /> Add
            </button>
          </form>

          <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
            {activeDuas.length === 0 ? (
              <p className="py-3 text-[13.5px] text-[var(--mute)]">
                Your whispered prayers stay safe here until they blossom.
              </p>
            ) : (
              activeDuas.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--card2)] p-3 text-[13.5px]"
                >
                  <span className="flex-1 text-[var(--ink)]">{d.text}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      updateState((prev) => ({
                        ...prev,
                        spiritual: {
                          ...prev.spiritual,
                          duas: prev.spiritual.duas.map((x) =>
                            x.id === d.id
                              ? { ...x, answered: true, answeredAt: new Date().toISOString() }
                              : x
                          ),
                        },
                      }));
                      emitXp(e.currentTarget, 'Alhamdulillah!', 'var(--gold)');
                      toast('Moved to your Answered Duas keepsake.');
                    }}
                    className="glass-btn shrink-0 rounded-full px-3 py-1 text-[11.5px] text-[var(--gold)]"
                  >
                    Alhamdulillah · Answered
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        spiritual: {
                          ...prev.spiritual,
                          duas: prev.spiritual.duas.filter((x) => x.id !== d.id),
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

          {answeredDuas.length > 0 && (
            <div className="space-y-2 border-t border-[var(--line)] pt-3">
              <div className="flex items-center gap-1.5 text-[11.5px] uppercase tracking-[0.16em] text-[var(--gold)]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Alhamdulillah · Answered ({answeredDuas.length})</span>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {answeredDuas.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl border border-[var(--gold)]/35 bg-[var(--gold)]/10 px-3 py-2 text-[13.5px] text-[var(--ink)]"
                  >
                    {d.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FASTING & RAMADAN 2027 + REFLECTION & AFFIRMATIONS */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="bento-card lg:col-span-5 p-5 space-y-4">
          <h2 className="bento-label">Fasting &amp; Ramadan 2027</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-3.5">
              <div className="font-serif-display text-3xl text-[var(--gold)]">
                {daysToRamadan > 0 ? daysToRamadan : 'Now'}
              </div>
              <div className="text-[12px] text-[var(--mute)]">
                {daysToRamadan > 0 ? 'days to Ramadan' : 'Ramadan 2027'}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-3.5">
              <div className="font-serif-display text-3xl text-[var(--ink)]">
                {daysToEid > 0 ? daysToEid : '✦'}
              </div>
              <div className="text-[12px] text-[var(--mute)]">
                {daysToEid > 0 ? 'days to Eid al-Fitr' : 'Eid Mubarak'}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[12.5px] text-[var(--mute)]">Log today’s fast</div>
            <div className="flex flex-wrap gap-2">
              {(['ramadan', 'sunnah', 'qada'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() =>
                    updateState((prev) => {
                      const nextFasts = { ...prev.spiritual.fasts };
                      if (nextFasts[tk] === kind) delete nextFasts[tk];
                      else nextFasts[tk] = kind;
                      return {
                        ...prev,
                        spiritual: { ...prev.spiritual, fasts: nextFasts },
                      };
                    })
                  }
                  className={`rounded-full px-3.5 py-1.5 text-[12.5px] capitalize ${
                    todayFast === kind ? 'pg-btn font-medium' : 'glass-btn text-[var(--mute)]'
                  }`}
                >
                  {kind}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-3">
            <label className="block space-y-1 text-[12px] text-[var(--mute)]">
              Qada fasts owed
              <input
                type="number"
                min={0}
                className="input-field w-full py-1.5 text-[14px]"
                value={sp.qadaOwed}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    spiritual: { ...prev.spiritual, qadaOwed: Math.max(0, Number(e.target.value) || 0) },
                  }))
                }
              />
            </label>
            <label className="block space-y-1 text-[12px] text-[var(--mute)]">
              Qada made up
              <input
                type="number"
                min={0}
                className="input-field w-full py-1.5 text-[14px]"
                value={sp.qadaDone}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    spiritual: { ...prev.spiritual, qadaDone: Math.max(0, Number(e.target.value) || 0) },
                  }))
                }
              />
            </label>
          </div>
        </div>

        {/* Reflection, Gratitude & Faith Affirmations */}
        <div className="bento-card lg:col-span-7 p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="bento-label text-[var(--gold)]">Daily affirmation</div>
              <p className="font-serif-display mt-1 text-2xl text-[var(--ink)] leading-snug">
                “{FAITH_AFFIRMATIONS[affirmIdx % FAITH_AFFIRMATIONS.length]}”
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAffirmIdx((i) => i + 1)}
              className="glass-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              title="Next affirmation"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="border-t border-[var(--line)] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-medium text-[var(--ink)]">
                {SPIRITUAL_PROMPTS[promptIdx % SPIRITUAL_PROMPTS.length]}
              </span>
              <button
                type="button"
                onClick={() => setPromptIdx((i) => i + 1)}
                className="text-[12px] text-[var(--gold)] hover:underline shrink-0 ml-2"
              >
                New prompt
              </button>
            </div>
            <input
              className="input-field w-full py-2 text-[14px]"
              placeholder="Alhamdulillah for…"
              value={reflGrat}
              onChange={(e) => setReflGrat(e.target.value)}
            />
            <textarea
              className="input-field min-h-[76px] w-full resize-none text-[14px]"
              placeholder="Quiet thoughts & reflection…"
              value={reflText}
              onChange={(e) => setReflText(e.target.value)}
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={saveReflection}
                className="gold-btn rounded-full px-5 py-2 text-[13.5px] font-medium"
              >
                Save reflection
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
