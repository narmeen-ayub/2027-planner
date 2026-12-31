import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const token = req.cookies.get('g_access_token')?.value;
  if (!token) {
    return NextResponse.json({
      connected: false,
      unreadCount: 0,
      messages: [],
      error: '',
    });
  }

  try {
    const q = encodeURIComponent('in:inbox is:unread category:primary newer_than:7d');
    const listRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/threads?q=${q}&maxResults=10`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      }
    );

    if (listRes.status === 401) {
      return NextResponse.json({
        connected: false,
        unreadCount: 0,
        messages: [],
        error: 'Session expired — reconnect Google in Settings.',
      });
    }

    if (!listRes.ok) {
      return NextResponse.json({
        connected: true,
        unreadCount: 0,
        messages: [],
        error: `Gmail error (${listRes.status}). Make sure Gmail API is enabled.`,
      });
    }

    const listData = await listRes.json();
    const threads: { id: string; snippet?: string }[] = Array.isArray(listData.threads)
      ? listData.threads
      : [];
    const unreadCount = Number(listData.resultSizeEstimate ?? threads.length) || 0;

    const top = threads.slice(0, 3);
    const messages = await Promise.all(
      top.map(async (t) => {
        try {
          const detailRes = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/threads/${t.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`,
            {
              headers: { Authorization: `Bearer ${token}` },
              cache: 'no-store',
            }
          );
          if (!detailRes.ok) {
            return { id: t.id, subject: '(unread message)', from: 'Gmail', snippet: t.snippet };
          }
          const d = await detailRes.json();
          const headers: { name: string; value: string }[] =
            d?.messages?.[0]?.payload?.headers ?? [];
          const subj = headers.find((h) => h.name.toLowerCase() === 'subject')?.value || '(no subject)';
          const rawFrom = headers.find((h) => h.name.toLowerCase() === 'from')?.value || '';
          const from = rawFrom.replace(/<[^>]+>/g, '').replace(/"/g, '').trim() || rawFrom;
          return { id: t.id, subject: subj, from, snippet: t.snippet };
        } catch {
          return { id: t.id, subject: '(unread message)', from: 'Gmail', snippet: t.snippet };
        }
      })
    );

    return NextResponse.json({
      connected: true,
      unreadCount,
      messages,
      error: '',
    });
  } catch {
    return NextResponse.json({
      connected: true,
      unreadCount: 0,
      messages: [],
      error: 'Could not reach Gmail.',
    });
  }
}
