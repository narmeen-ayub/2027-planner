'use client';

import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import { MONTH_SHORT, dateKey, todayDate } from '@/lib/dates';
import { ThemedSelect } from '../ThemedSelect';

const SPEND_CATEGORIES: [string, string][] = [
  ['Home', '#d9b578'],
  ['Food', '#e08e79'],
  ['Beauty', '#e398a6'],
  ['Shopping', '#b8627a'],
  ['Travel', '#7ebad9'],
  ['Health', '#7db896'],
  ['Giving', '#a899e0'],
];

const nf = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });

export function WealthView() {
  const { state, updateState, openCoach, emitXp, toast } = usePlanner();
  const w = state.wealth;
  const cur = state.currency || '$';
  const fmtMoney = (v: number) => `${cur}${cur.length > 1 ? ' ' : ''}${nf.format(v || 0)}`;

  const [burstKey, setBurstKey] = useState(0);
  const [jarModalOpen, setJarModalOpen] = useState(false);
  const [jarGoalInput, setJarGoalInput] = useState(String(w.jar.goal || ''));
  const [jarNowInput, setJarNowInput] = useState(String(w.jar.now || ''));
  const [spendCat, setSpendCat] = useState(SPEND_CATEGORIES[0][0]);
  const [spendAmt, setSpendAmt] = useState('');

  const ytdIncome = w.months.reduce((s, m) => s + (Number(m.income) || 0), 0);
  const ytdSaved = w.months.reduce((s, m) => s + (Number(m.saved) || 0), 0);
  const ytdInvested = w.months.reduce((s, m) => s + (Number(m.invested) || 0), 0);

  const monthlyTarget = w.incomeTarget > 0 ? w.incomeTarget / 12 : 0;
  const monthVals = w.months.map((m) => Number(m.income) || 0);
  const maxBar = Math.max(monthlyTarget, ...monthVals, 1) * 1.15;

  // Glowing firefly / starlight jar math
  const jar = w.jar;
  const jarRatio = jar.goal > 0 ? Math.min(1, Math.max(0, jar.now / jar.goal)) : 0;
  const fireflyCount = Math.max(4, Math.min(14, Math.round(4 + jarRatio * 10)));
  const glowFillH = Math.round(jarRatio * 158);
  const glowFillY = 204 - glowFillH;

  const addToJar = (amount: number, e: React.MouseEvent<HTMLButtonElement>) => {
    const wasFunded = jar.goal > 0 && jar.now >= jar.goal;
    const nextNow = jar.now + amount;
    updateState((prev) => ({
      ...prev,
      wealth: {
        ...prev.wealth,
        jar: { ...prev.wealth.jar, now: nextNow },
      },
    }));
    setBurstKey(Date.now());
    setTimeout(() => setBurstKey(0), 1400);
    emitXp(e.currentTarget, `+${cur}${amount}`, 'var(--gold)');
    if (!wasFunded && jar.goal > 0 && nextNow >= jar.goal) {
      toast(`${jar.name} is fully funded!`);
    }
  };

  // Spending donut for current month
  const mk = dateKey(todayDate()).slice(0, 7);
  const monthSpend = w.spend[mk] ?? {};
  const spendTotal = SPEND_CATEGORIES.reduce(
    (sum, [name]) => sum + (Number(monthSpend[name]) || 0),
    0
  );
  const donutLen = 2 * Math.PI * 70;
  let donutOffset = 0;

  const addExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(spendAmt);
    if (!(val > 0)) return;
    updateState((prev) => {
      const curMonth = prev.wealth.spend[mk] ?? {};
      return {
        ...prev,
        wealth: {
          ...prev.wealth,
          spend: {
            ...prev.wealth.spend,
            [mk]: {
              ...curMonth,
              [spendCat]: (Number(curMonth[spendCat]) || 0) + val,
            },
          },
        },
      };
    });
    setSpendAmt('');
  };

  const updateTarget = (
    field: 'incomeTarget' | 'saveTarget' | 'investTarget' | 'netWorthTarget' | 'netWorthNow',
    val: string
  ) => {
    updateState((prev) => ({
      ...prev,
      wealth: {
        ...prev.wealth,
        [field]: Number(val) || 0,
      },
    }));
  };

  const updateMonth = (
    idx: number,
    field: 'income' | 'saved' | 'invested',
    val: string
  ) => {
    updateState((prev) => {
      const months = prev.wealth.months.map((m, i) =>
        i === idx ? { ...m, [field]: val } : m
      );
      return { ...prev, wealth: { ...prev.wealth, months } };
    });
  };

  return (
    <div className="space-y-5 anim-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="bento-label text-[var(--gold)]">2027 Planner · Wealth</div>
          <h1 className="font-serif-display mt-1 text-3xl sm:text-4xl text-[var(--ink)]">
            Wealth
          </h1>
          <p className="mt-1 text-[14.5px] text-[var(--mute)]">
            Money is a goal too. Set your 2027 targets once, then log each month in two minutes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 text-[13px] text-[var(--mute)]">
            <span>Currency</span>
            <ThemedSelect
              value={cur}
              onChange={(v) =>
                updateState((prev) => ({ ...prev, currency: v }))
              }
              ariaLabel="Currency"
              className="w-auto min-w-[82px] py-1.5 text-[14px]"
              options={['$', '€', '£', 'PKR', 'AED', 'CHF'].map((c) => ({
                value: c,
                label: c,
              }))}
            />
          </div>
          <button
            type="button"
            onClick={() =>
              openCoach(
                'Review my money targets, savings jar, and monthly pace. Suggest three calm adjustments for this month. No regulated financial advice.'
              )
            }
            className="gold-btn flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-medium"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI money review
          </button>
        </div>
      </div>

      {/* 4 Annual Targets */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            ['incomeTarget', 'Income target'],
            ['saveTarget', 'Savings target'],
            ['investTarget', 'Investing target'],
            ['netWorthTarget', 'Net worth target'],
          ] as const
        ).map(([field, label]) => (
          <div key={field} className="bento-card p-5 space-y-2">
            <div className="text-[12.5px] text-[var(--mute)]">
              {label} ({cur})
            </div>
            <input
              type="number"
              min={0}
              className="font-serif-display w-full border-b border-[var(--line)] bg-transparent pb-1 text-2xl sm:text-3xl text-[var(--ink)] outline-none focus:border-[var(--gold)]"
              value={w[field] || ''}
              placeholder="0"
              onChange={(e) => updateTarget(field, e.target.value)}
            />
            {field === 'netWorthTarget' && (
              <label className="flex items-center justify-between gap-2 pt-1 text-[12.5px] text-[var(--mute)]">
                <span>Today</span>
                <input
                  type="number"
                  min={0}
                  className="w-28 border-b border-[var(--line)] bg-transparent text-right text-[15px] text-[var(--ink)] outline-none focus:border-[var(--gold)]"
                  value={w.netWorthNow || ''}
                  placeholder="0"
                  onChange={(e) => updateTarget('netWorthNow', e.target.value)}
                />
              </label>
            )}
          </div>
        ))}
      </div>

      {/* Income by Month + Monthly Log */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="bento-card lg:col-span-7 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="bento-label">Income by month</h2>
            <span className="text-[12px] text-[var(--mute)]">
              Dashed line is your monthly target
            </span>
          </div>

          {/* 12-month bars */}
          <div>
            <div className="relative grid h-[190px] grid-cols-12 items-end gap-1.5 border-b border-[var(--line)] pb-0.5">
              {monthVals.map((v, i) => (
                <div key={i} className="relative flex h-full items-end">
                  <div
                    title={`${MONTH_SHORT[i]}: ${fmtMoney(v)}`}
                    className="w-full rounded-t-[6px] transition-all duration-500"
                    style={{
                      height: `${Math.max(v > 0 ? 4 : 1, (v / maxBar) * 100)}%`,
                      background: v > 0 ? 'var(--gold)' : 'var(--line)',
                    }}
                  />
                  {monthlyTarget > 0 && (
                    <span
                      className="pointer-events-none absolute -left-0.5 -right-0.5 border-t border-dashed border-[var(--accent)]"
                      style={{ bottom: `${Math.min(100, (monthlyTarget / maxBar) * 100)}%` }}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-1.5 grid grid-cols-12 gap-1.5 text-center text-[11.5px] text-[var(--mute)]">
              {MONTH_SHORT.map((m) => (
                <span key={m}>{m[0]}</span>
              ))}
            </div>
          </div>

          {/* 4 YTD Progress Bars */}
          <div className="space-y-3 pt-1">
            {(
              [
                ['Income', ytdIncome, w.incomeTarget],
                ['Saved', ytdSaved, w.saveTarget],
                ['Invested', ytdInvested, w.investTarget],
                ['Net worth', w.netWorthNow, w.netWorthTarget],
              ] as [string, number, number][]
            ).map(([label, val, target]) => {
              const pct = target > 0 ? Math.min(100, (val / target) * 100) : 0;
              return (
                <div key={label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-[13.5px]">
                    <span className="text-[var(--ink)]">{label}</span>
                    <span>
                      <strong className="font-serif-display text-lg text-[var(--ink)]">
                        {fmtMoney(val)}
                      </strong>{' '}
                      <span className="text-[12.5px] text-[var(--mute)]">
                        of {fmtMoney(target)}
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--card2)]">
                    <div
                      className="h-full rounded-full bg-[var(--gold)] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Monthly Log Table */}
        <div className="bento-card lg:col-span-5 p-5 flex flex-col">
          <h2 className="bento-label mb-3">Monthly log</h2>
          <div className="max-h-[430px] overflow-y-auto pr-1">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-[var(--mute)]">
                  <th className="pb-2 font-normal">Month</th>
                  <th className="pb-2 font-normal">Income</th>
                  <th className="pb-2 font-normal">Saved</th>
                  <th className="pb-2 font-normal">Invested</th>
                </tr>
              </thead>
              <tbody>
                {w.months.map((m, i) => (
                  <tr key={MONTH_SHORT[i]}>
                    <td className="py-1 pr-2 text-[var(--mute)]">{MONTH_SHORT[i]}</td>
                    {(['income', 'saved', 'invested'] as const).map((field) => (
                      <td key={field} className="p-1">
                        <input
                          type="number"
                          min={0}
                          placeholder="—"
                          aria-label={`${MONTH_SHORT[i]} ${field}`}
                          className="input-field w-full rounded-lg px-2 py-1.5 text-[13px] tabular-nums"
                          value={m[field]}
                          onChange={(e) => updateMonth(i, field, e.target.value)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Fill the Jar + Where This Month Went */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Savings Jar */}
        <div className="bento-card lg:col-span-5 p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="bento-label">Fill the jar</h2>
              <span className="text-[12.5px] text-[var(--gold)]">
                {jar.goal > 0 ? `${Math.round(jarRatio * 100)}%` : ''}
              </span>
            </div>
            <input
              className="font-serif-display mt-1 w-full bg-transparent text-2xl text-[var(--ink)] outline-none"
              value={jar.name}
              aria-label="Savings jar name"
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  wealth: {
                    ...prev.wealth,
                    jar: { ...prev.wealth.jar, name: e.target.value },
                  },
                }))
              }
            />
            <p className="text-[12.5px] text-[var(--mute)]">
              {jar.goal > 0
                ? jarRatio >= 1
                  ? 'Goal reached!'
                  : `${fmtMoney(jar.goal - jar.now)} to go`
                : 'Set a goal to begin filling the jar'}
            </p>
          </div>

          <div className="relative flex items-center justify-center py-1">
            <svg viewBox="0 0 200 220" className="h-[196px] w-[178px] overflow-visible">
              <defs>
                <linearGradient id="jarGlowFill" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="var(--p1)" stopOpacity="0.62" />
                  <stop offset="0.55" stopColor="var(--accent)" stopOpacity="0.38" />
                  <stop offset="1" stopColor="var(--gold)" stopOpacity="0.12" />
                </linearGradient>
                <radialGradient id="jarOrbHalo">
                  <stop offset="0" stopColor="var(--gold)" stopOpacity="0.72" />
                  <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="jarGlassGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
                  <stop offset="0.28" stopColor="#fff" stopOpacity="0.05" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0.18" />
                </linearGradient>
                <clipPath id="jarClip">
                  <path d="M40 52q0-10 12-10h96q12 0 12 10v136q0 16-16 16H56q-16 0-16-16z" />
                </clipPath>
              </defs>
              {/* Soft outer ambient halo behind jar */}
              <ellipse
                cx="100"
                cy="148"
                rx="66"
                ry="54"
                fill="var(--gold)"
                opacity={0.05 + jarRatio * 0.14}
                style={{ transition: 'opacity 0.8s ease' }}
              />
              {/* Lid */}
              <rect x="58" y="14" width="84" height="20" rx="7" fill="var(--p1)" />
              <rect x="52" y="32" width="96" height="10" rx="5" fill="var(--p2)" />
              {/* Jar body */}
              <path
                d="M40 52q0-10 12-10h96q12 0 12 10v136q0 16-16 16H56q-16 0-16-16z"
                fill="var(--card2)"
                stroke="var(--glass-b)"
                strokeWidth="2"
              />
              <g clipPath="url(#jarClip)">
                {/* Smooth rising theme-tinted light fill */}
                <rect
                  x="38"
                  y={glowFillY}
                  width="124"
                  height={glowFillH + 6}
                  fill="url(#jarGlowFill)"
                  style={{ transition: 'y 0.85s cubic-bezier(0.22, 1, 0.36, 1), height 0.85s cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
                {/* Glowing drifting firefly / starlight orbs */}
                {Array.from({ length: fireflyCount }, (_, i) => {
                  const x = 56 + ((i * 29 + 11) % 88);
                  const baseY = 186 - ((i * 23) % Math.max(46, Math.round(52 + jarRatio * 102)));
                  const fx = ((i % 2 === 0 ? 1 : -1) * (6 + (i % 4) * 2.5));
                  const fy = -(8 + (i % 3) * 4);
                  const r = 2 + (i % 3) * 0.8;
                  return (
                    <g
                      key={i}
                      className="anim-firefly"
                      style={
                        {
                          '--fx': `${fx}px`,
                          '--fy': `${fy}px`,
                          '--fd': `${4.6 + (i % 4) * 0.85}s`,
                          animationDelay: `${(i * 0.45) % 4}s`,
                        } as React.CSSProperties
                      }
                    >
                      <circle cx={x} cy={baseY} r={r * 4.2} fill="url(#jarOrbHalo)" />
                      <circle cx={x} cy={baseY} r={r} fill="#fff8e3" />
                    </g>
                  );
                })}
                {/* Rising starlight burst on deposit */}
                {burstKey > 0 &&
                  [60, 78, 96, 112, 128, 142].map((bx, i) => (
                    <circle
                      key={`${burstKey}-${i}`}
                      cx={bx}
                      cy={178 + (i % 2) * 10}
                      r={2.2 + (i % 3) * 0.7}
                      fill="#fff6dd"
                      className="anim-star-rise"
                      style={{ animationDelay: `${i * 0.08}s` }}
                    />
                  ))}
              </g>
              <path
                d="M40 52q0-10 12-10h96q12 0 12 10v136q0 16-16 16H56q-16 0-16-16z"
                fill="url(#jarGlassGrad)"
                opacity="0.45"
              />
              <path
                d="M52 60v120"
                stroke="#fff"
                strokeOpacity="0.4"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </svg>
            {jar.goal > 0 && jarRatio >= 1 && (
              <span className="font-serif-display absolute -rotate-12 rounded-xl border-2 border-[var(--gold)] bg-[var(--card-solid)]/90 px-4 py-1 text-xl uppercase tracking-[0.16em] text-[var(--gold)] shadow-lg">
                Funded
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--card2)]">
              <div
                className="h-full rounded-full bg-[var(--gold)] transition-all duration-500"
                style={{ width: `${jarRatio * 100}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[13px]">
              <strong className="font-medium text-[var(--ink)]">
                {fmtMoney(jar.now)} of {fmtMoney(jar.goal)}
              </strong>
              <button
                type="button"
                onClick={() => {
                  setJarGoalInput(String(jar.goal || ''));
                  setJarNowInput(String(jar.now || ''));
                  setJarModalOpen(true);
                }}
                className="text-[12.5px] text-[var(--gold)] hover:underline"
              >
                Change goal
              </button>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {[100, 500, 1000].map((amt, i) => (
                <button
                  key={amt}
                  type="button"
                  onClick={(e) => addToJar(amt, e)}
                  className={`rounded-full px-4 py-2 text-[13.5px] font-medium ${
                    i === 2 ? 'gold-btn' : 'glass-btn'
                  }`}
                >
                  +{cur}
                  {amt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Spending Donut */}
        <div className="bento-card lg:col-span-7 p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="bento-label">Where this month went</h2>
            <span className="text-[12.5px] text-[var(--mute)]">
              {todayDate().toLocaleDateString('en-GB', { month: 'long' })}
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-[200px_1fr]">
            <svg viewBox="0 0 200 200" className="mx-auto h-[196px] w-[196px]">
              <circle
                cx="100"
                cy="100"
                r="70"
                fill="none"
                stroke="var(--card2)"
                strokeWidth="22"
              />
              {SPEND_CATEGORIES.map(([name, color]) => {
                const v = Number(monthSpend[name]) || 0;
                if (!v || !spendTotal) return null;
                const len = (v / spendTotal) * donutLen;
                const el = (
                  <circle
                    key={name}
                    cx="100"
                    cy="100"
                    r="70"
                    fill="none"
                    stroke={color}
                    strokeWidth="22"
                    strokeDasharray={`${Math.max(0, len - 2).toFixed(1)} ${donutLen.toFixed(1)}`}
                    strokeDashoffset={(-donutOffset).toFixed(1)}
                    transform="rotate(-90 100 100)"
                  >
                    <title>
                      {name}: {fmtMoney(v)}
                    </title>
                  </circle>
                );
                donutOffset += len;
                return el;
              })}
              <text
                x="100"
                y="96"
                textAnchor="middle"
                className="font-serif-display"
                fontSize="24"
                fill="var(--ink)"
              >
                {fmtMoney(spendTotal)}
              </text>
              <text
                x="100"
                y="116"
                textAnchor="middle"
                fontSize="11"
                fill="var(--mute)"
              >
                spent so far
              </text>
            </svg>

            <div className="space-y-2">
              {spendTotal === 0 ? (
                <p className="text-[14px] text-[var(--mute)]">
                  Log a first amount below to see where the month goes.
                </p>
              ) : (
                SPEND_CATEGORIES.filter(([n]) => Number(monthSpend[n]) > 0).map(
                  ([name, color]) => {
                    const v = Number(monthSpend[name]) || 0;
                    return (
                      <div
                        key={name}
                        className="flex items-center justify-between text-[13.5px]"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                          <span className="text-[var(--ink)]">{name}</span>
                        </span>
                        <span className="tabular-nums text-[var(--mute)]">
                          <strong className="font-medium text-[var(--ink)]">
                            {fmtMoney(v)}
                          </strong>{' '}
                          · {Math.round((v / spendTotal) * 100)}%
                        </span>
                      </div>
                    );
                  }
                )
              )}
            </div>
          </div>

          <form onSubmit={addExpense} className="flex flex-wrap gap-2 pt-1">
            <ThemedSelect
              className="flex-1 min-w-[140px]"
              value={spendCat}
              onChange={setSpendCat}
              ariaLabel="Spending category"
              options={SPEND_CATEGORIES.map(([n, c]) => ({
                value: n,
                label: n,
                dotColor: c,
              }))}
            />
            <input
              type="number"
              min={0}
              step="any"
              className="input-field w-32"
              placeholder="Amount"
              value={spendAmt}
              onChange={(e) => setSpendAmt(e.target.value)}
            />
            <button
              type="submit"
              className="pg-btn rounded-xl px-5 py-2 text-[14px] font-medium"
            >
              Add
            </button>
          </form>
        </div>
      </div>

      {/* Money Statement */}
      <div className="bento-card p-6 space-y-2">
        <h2 className="bento-label">My money statement</h2>
        <input
          className="font-serif-display w-full bg-transparent py-1 text-2xl sm:text-3xl text-[var(--ink)] placeholder:text-[var(--mute)]/50 outline-none"
          placeholder="Money comes to me easily and I make it work beautifully"
          value={w.statement}
          onChange={(e) =>
            updateState((prev) => ({
              ...prev,
              wealth: { ...prev.wealth, statement: e.target.value },
            }))
          }
        />
      </div>

      {/* Jar Goal Modal */}
      {jarModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setJarModalOpen(false)}
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateState((prev) => ({
                ...prev,
                wealth: {
                  ...prev.wealth,
                  jar: {
                    ...prev.wealth.jar,
                    goal: Math.max(0, Number(jarGoalInput) || 0),
                    now: Math.max(0, Number(jarNowInput) || 0),
                  },
                },
              }));
              setJarModalOpen(false);
            }}
            className="anim-fade-in relative z-10 w-full max-w-sm rounded-[26px] border border-[var(--glass-b)] p-6 shadow-2xl space-y-4"
            style={{ background: 'var(--card-solid)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl text-[var(--ink)]">
                Jar goal
              </h3>
              <button
                type="button"
                onClick={() => setJarModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--mute)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Goal ({cur})
                <input
                  type="number"
                  min={0}
                  className="input-field w-full"
                  value={jarGoalInput}
                  onChange={(e) => setJarGoalInput(e.target.value)}
                />
              </label>
              <label className="block space-y-1 text-[12.5px] text-[var(--mute)]">
                Saved so far
                <input
                  type="number"
                  min={0}
                  className="input-field w-full"
                  value={jarNowInput}
                  onChange={(e) => setJarNowInput(e.target.value)}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setJarModalOpen(false)}
                className="glass-btn rounded-full px-4 py-2 text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="pg-btn rounded-full px-5 py-2 text-[13px] font-medium"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
