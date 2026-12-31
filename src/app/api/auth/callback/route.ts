import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto = (req.headers.get('x-forwarded-proto') || 'https').split(',')[0].trim();
  const envOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '');
  const origin = forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : envOrigin || url.origin;

  if (!code) {
    return NextResponse.redirect(`${origin}/`);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/`);
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  const res = NextResponse.redirect(`${origin}/`);

  if (!error && data?.session?.provider_token) {
    const isHttps = origin.startsWith('https://');
    res.cookies.set('g_access_token', data.session.provider_token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: 3600,
    });
    if (data.session.provider_refresh_token) {
      res.cookies.set('g_refresh_token', data.session.provider_refresh_token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isHttps,
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }
  }

  return res;
}
