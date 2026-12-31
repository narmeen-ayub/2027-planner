'use client';

import React from 'react';
import { Calendar, Mail, RefreshCw } from 'lucide-react';
import { usePlanner } from '@/context/PlannerContext';

export function WorldConnectedWidget() {
  const {
    supabaseEnabled,
    user,
    signInWithGoogle,
    calendarEvents,
    calendarConnected,
    calendarError,
    gmailSummary,
    gmailConnected,
    gmailError,
    refreshGoogle,
    state,
    updateState,
  } = usePlanner();

  const evTime = (dt?: string) =>
    dt
      ? new Date(dt).toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'All day';

  return (
    <div className="bento-card flex h-full flex-col justify-between p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="font-serif-display text-[22px] text-[var(--ink)] leading-none">
            Your world
          </h3>
          <p className="mt-1 text-[12.5px] text-[var(--mute)]">
            Read-only Calendar & Gmail
          </p>
        </div>
        {(calendarConnected || gmailConnected) ? (
          <button
            type="button"
            onClick={refreshGoogle}
            className="glass-btn flex h-8 w-8 items-center justify-center rounded-full"
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        ) : supabaseEnabled && !user ? (
          <button
            type="button"
            onClick={signInWithGoogle}
            className="pg-btn rounded-full px-3.5 py-1.5 text-[12px] font-medium"
          >
            Connect Google
          </button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 flex-1">
        {/* Calendar */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-[var(--gold)]">
            <Calendar className="h-3.5 w-3.5" />
            <span>Today&apos;s Calendar</span>
          </div>
          {calendarConnected ? (
            calendarEvents.length > 0 ? (
              <div className="space-y-1.5">
                {calendarEvents.slice(0, 3).map((e) => (
                  <div key={e.id} className="text-[12.5px] leading-snug">
                    <span className="text-[var(--mute)] tabular-nums">
                      {evTime(e.start?.dateTime)}
                    </span>{' '}
                    <span className="text-[var(--ink)]">{e.summary}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12.5px] text-[var(--mute)]">
                {calendarError || 'No meetings on your calendar today.'}
              </p>
            )
          ) : (
            <p className="text-[12.5px] text-[var(--mute)] leading-relaxed">
              {calendarError ||
                'Connect Google in Settings to see today’s meetings here.'}
            </p>
          )}
        </div>

        {/* Gmail */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card2)] p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-[var(--accent)]">
            <Mail className="h-3.5 w-3.5" />
            <span>Primary Inbox</span>
          </div>
          {gmailConnected && gmailSummary ? (
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-serif-display text-2xl leading-none text-[var(--ink)]">
                  {gmailSummary.unreadCount}
                </span>
                <span className="text-[12px] text-[var(--mute)]">unread</span>
              </div>
              <div className="mt-2 space-y-1.5">
                {gmailSummary.messages.slice(0, 2).map((m) => (
                  <div key={m.id} className="text-[12px] leading-tight">
                    <div className="truncate font-medium text-[var(--ink)]">
                      {m.subject}
                    </div>
                    <div className="truncate text-[var(--mute)]">{m.from}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[12.5px] text-[var(--mute)] leading-relaxed">
              {gmailError ||
                'Connect Google in Settings for your unread summary.'}
            </p>
          )}
        </div>
      </div>

      {/* Include in Concierge chips */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px]">
        <span className="text-[var(--mute)]">Share with Concierge:</span>
        <button
          type="button"
          onClick={() =>
            updateState((s) => ({
              ...s,
              ai: { ...s.ai, includeCalendar: !s.ai.includeCalendar },
            }))
          }
          className={`rounded-full px-2.5 py-0.5 border font-medium transition-colors ${
            state.ai.includeCalendar
              ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--ink)]'
              : 'border-[var(--line)] bg-[var(--card2)] text-[var(--mute)]'
          }`}
        >
          Calendar
        </button>
        <button
          type="button"
          onClick={() =>
            updateState((s) => ({
              ...s,
              ai: { ...s.ai, includeGmail: !s.ai.includeGmail },
            }))
          }
          className={`rounded-full px-2.5 py-0.5 border font-medium transition-colors ${
            state.ai.includeGmail
              ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--ink)]'
              : 'border-[var(--line)] bg-[var(--card2)] text-[var(--mute)]'
          }`}
        >
          Gmail
        </button>
      </div>
    </div>
  );
}
