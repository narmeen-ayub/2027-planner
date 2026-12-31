'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, Copy, Send, Sparkles, X } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';
import {
  CONCIERGE_SYSTEM_PROMPT,
  buildPlannerContext,
  extractConciergeActions,
} from '@/lib/ai/prompt';
import { AI_PROVIDER_META } from '@/lib/defaults';
import type { ConciergeAction } from '@/types/planner';

const PRESETS = [
  {
    key: 'month',
    label: 'Monthly check-in',
    prompt:
      'Run my monthly check-in. Celebrate what is working with specifics, name honestly what is slipping, check my life balance, and suggest three gentle adjustments for the coming month.',
  },
  {
    key: 'week',
    label: 'Plan my week',
    prompt:
      'Plan my coming week around my priorities, energy, and calendar. Suggest 3 concrete tasks to add to my schedule as actions if helpful.',
  },
  {
    key: 'stuck',
    label: 'I feel stuck',
    prompt:
      'I feel stuck today. Read my planner and give me one tiny next step and a calm reframe. Propose it as a quick action if it fits.',
  },
  {
    key: 'habits',
    label: 'Habit & sleep audit',
    prompt:
      'Look at my habits, streaks, water, and sleep data. Which habit needs protecting most this week, and what one evening change would help?',
  },
  {
    key: 'money',
    label: 'Money review',
    prompt:
      'Review my wealth targets, savings jar, and monthly pace. Suggest three calm, practical adjustments for this month. Do not give regulated financial advice.',
  },
  {
    key: 'automate',
    label: 'What to automate',
    prompt:
      'Audit my weekly time list. For each task marked delegate or give to AI, suggest the best tool or helper, a 3-step setup, and a ready-to-paste prompt. Tell me which keep task I should question.',
  },
];

export function ConciergeDrawer() {
  const {
    state,
    coachOpen,
    setCoachOpen,
    coachInitialPrompt,
    clearCoachPrompt,
    calendarEvents,
    gmailSummary,
    applyConciergeActions,
    setSettingsOpen,
    toast,
  } = usePlanner();

  const [input, setInput] = useState('');
  const [rawResponse, setRawResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [actions, setActions] = useState<ConciergeAction[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<Set<number>>(new Set());
  const [applied, setApplied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const ask = useCallback(
    async (promptText: string) => {
      const q = promptText.trim();
      if (!q) return;
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      setLoading(true);
      setErrorMsg('');
      setRawResponse('');
      setActions([]);
      setSelectedIdx(new Set());
      setApplied(false);

      const context = buildPlannerContext(state, calendarEvents, gmailSummary);

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (state.ai.apiKey?.trim()) {
          headers['x-ai-api-key'] = state.ai.apiKey.trim();
        }
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers,
          signal: ctrl.signal,
          body: JSON.stringify({
            prompt: q,
            context,
            provider: state.ai.provider,
            model: state.ai.model,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          if (errData.error === 'NO_API_KEY') {
            setErrorMsg(
              `No API key found for ${AI_PROVIDER_META[state.ai.provider].name}. Add a key in Settings or .env.local — or tap "Copy prompt" below to paste into any AI chat.`
            );
          } else {
            setErrorMsg(errData.error || 'Could not reach the AI concierge.');
          }
          setLoading(false);
          return;
        }

        const reader = res.body?.getReader();
        if (!reader) {
          setErrorMsg('Streaming response unavailable.');
          setLoading(false);
          return;
        }
        const decoder = new TextDecoder();
        let full = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          full += decoder.decode(value, { stream: true });
          const parsed = extractConciergeActions(full);
          setRawResponse(parsed.cleanText);
        }
        const finalParsed = extractConciergeActions(full);
        setRawResponse(finalParsed.cleanText);
        if (finalParsed.actions.length > 0) {
          setActions(finalParsed.actions);
          setSelectedIdx(new Set(finalParsed.actions.map((_, i) => i)));
        }
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          setErrorMsg('Connection interrupted. Please try again.');
        }
      } finally {
        setLoading(false);
      }
    },
    [state, calendarEvents, gmailSummary]
  );

  useEffect(() => {
    if (coachOpen && coachInitialPrompt) {
      setInput(coachInitialPrompt);
      clearCoachPrompt();
      ask(coachInitialPrompt);
    }
  }, [coachOpen, coachInitialPrompt, clearCoachPrompt, ask]);

  const copyPrompt = async () => {
    const context = buildPlannerContext(state, calendarEvents, gmailSummary);
    const full = `${CONCIERGE_SYSTEM_PROMPT}\n\nMY 2027 PLANNER SNAPSHOT\n${context}\n\nMY REQUEST\n${
      input.trim() || 'Give me a thoughtful check-in on my 2027 plan.'
    }`;
    try {
      await navigator.clipboard.writeText(full);
      toast('Full planner prompt copied to clipboard.');
    } catch {
      toast('Copy blocked by browser.');
    }
  };

  const toggleAction = (idx: number) => {
    setSelectedIdx((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleApply = () => {
    const chosen = actions.filter((_, i) => selectedIdx.has(i));
    if (chosen.length === 0) return;
    applyConciergeActions(chosen);
    setApplied(true);
  };

  if (!coachOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => {
          abortRef.current?.abort();
          setCoachOpen(false);
        }}
      />
      <aside
        className="relative z-10 flex h-full w-full max-w-[500px] flex-col border-l border-[var(--glass-b)] shadow-2xl"
        style={{
          background: 'color-mix(in srgb, var(--card-solid) 94%, transparent)',
          backdropFilter: 'blur(28px)',
        }}
        aria-label="Your AI Concierge"
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--gold)]" />
              <h2 className="font-serif-display text-2xl text-[var(--ink)]">
                Your Concierge
              </h2>
            </div>
            <p className="mt-0.5 text-[12px] text-[var(--mute)]">
              Powered by {AI_PROVIDER_META[state.ai.provider].name} ·{' '}
              <button
                type="button"
                onClick={() => {
                  setCoachOpen(false);
                  setSettingsOpen(true);
                }}
                className="underline decoration-[var(--gold)]/60 underline-offset-2 hover:text-[var(--ink)]"
              >
                Switch provider / key
              </button>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              setCoachOpen(false);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--mute)] hover:bg-[var(--card2)] hover:text-[var(--ink)]"
            aria-label="Close concierge"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[var(--line)] px-5 py-3">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => {
                setInput(p.prompt);
                ask(p.prompt);
              }}
              className="glass-btn rounded-full px-3.5 py-1.5 text-[12.5px] text-[var(--ink)] transition-colors hover:border-[var(--gold)]/50"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {!rawResponse && !loading && !errorMsg && (
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-5 text-[14.5px] leading-relaxed text-[var(--mute)]">
              Choose a check-in above or ask anything about your year. Your Concierge reads your
              live goals, habits, sleep, water, focus time, and connected Calendar/Gmail — and can
              propose one-click planner updates with your confirmation.
            </div>
          )}

          {loading && !rawResponse && (
            <div className="flex items-center gap-2.5 text-[14px] text-[var(--gold)]">
              <Sparkles className="h-4 w-4 animate-pulse" />
              <span>Reading your 2027 plan…</span>
            </div>
          )}

          {rawResponse && (
            <div className="whitespace-pre-wrap text-[15px] leading-[1.68] text-[var(--ink)]">
              {rawResponse}
              {loading && (
                <span className="ml-1 inline-block h-4 w-1.5 animate-pulse bg-[var(--gold)] align-middle" />
              )}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl border border-[var(--gold)]/40 bg-[var(--card2)] p-4 text-[13.5px] leading-relaxed text-[var(--ink)]">
              {errorMsg}
            </div>
          )}

          {actions.length > 0 && (
            <div className="rounded-2xl border border-[var(--gold)]/40 bg-[var(--card2)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="bento-label text-[var(--gold)]">
                  Proposed planner updates
                </span>
                {applied && (
                  <span className="flex items-center gap-1 text-[12px] text-emerald-400">
                    <CheckCheck className="h-3.5 w-3.5" /> Applied
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {actions.map((a, i) => {
                  const checked = selectedIdx.has(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={applied}
                      onClick={() => toggleAction(i)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left text-[13.5px] transition-all ${
                        checked
                          ? 'border-[var(--gold)]/60 bg-[var(--card)]'
                          : 'border-[var(--line)] opacity-70'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-[var(--gold)] bg-[var(--gold)] text-[#1a1410]'
                            : 'border-[var(--mute)]'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-[var(--ink)]">
                          {a.label}
                        </span>
                        <span className="block text-[11.5px] text-[var(--mute)]">
                          {a.type.replace(/_/g, ' ')}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {!applied && (
                <button
                  type="button"
                  onClick={handleApply}
                  disabled={selectedIdx.size === 0}
                  className="gold-btn flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[13.5px] font-medium disabled:opacity-50"
                >
                  <CheckCheck className="h-4 w-4" />
                  Apply {selectedIdx.size} selected update
                  {selectedIdx.size === 1 ? '' : 's'}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-[var(--line)] p-4 space-y-2.5">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your goals, week, habits, or energy…"
            className="input-field min-h-[72px] w-full resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                ask(input);
              }
            }}
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={copyPrompt}
              className="glass-btn flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px]"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy prompt
            </button>
            <button
              type="button"
              onClick={() => ask(input)}
              disabled={loading}
              className="pg-btn flex items-center gap-2 rounded-full px-5 py-2 text-[13.5px] font-medium disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {loading ? 'Thinking…' : 'Ask'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
