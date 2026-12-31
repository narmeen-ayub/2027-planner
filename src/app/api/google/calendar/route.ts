import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const token = req.cookies.get('g_access_token')?.value;
  if (!token) {
    return NextResponse.json({
      connected: false,
      events: [],
      error: '',
    });
  }

  try {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const params = new URLSearchParams({
      timeMin: start.toISOString(),
      timeMax: end.toISOString(),
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '20',
    });

    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      }
    );

    if (res.status === 401) {
      return NextResponse.json({
        connected: false,
        events: [],
        error: 'Session expired — reconnect Google in Settings.',
      });
    }

    if (!res.ok) {
      return NextResponse.json({
        connected: true,
        events: [],
        error: `Calendar error (${res.status}). Make sure Calendar API is enabled.`,
      });
    }

    const data = await res.json();
    const items = Array.isArray(data.items)
      ? data.items
          .filter((e: { status?: string }) => e.status !== 'cancelled')
          .map(
            (e: {
              id: string;
              summary?: string;
              start?: { dateTime?: string; date?: string };
              end?: { dateTime?: string; date?: string };
              htmlLink?: string;
            }) => ({
              id: e.id,
              summary: e.summary || 'Busy',
              start: e.start || {},
              end: e.end,
              htmlLink: e.htmlLink,
            })
          )
      : [];

    return NextResponse.json({
      connected: true,
      events: items,
      error: '',
    });
  } catch {
    return NextResponse.json({
      connected: true,
      events: [],
      error: 'Could not reach Google Calendar.',
    });
  }
}
