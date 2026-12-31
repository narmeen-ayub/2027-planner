import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = (searchParams.get('city') || 'Karachi').trim();
  const country = (searchParams.get('country') || 'Pakistan').trim();
  const method = Number(searchParams.get('method') || '1') || 1;

  try {
    const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(
      city
    )}&country=${encodeURIComponent(country)}&method=${method}`;
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: 'Could not reach prayer times service.' },
        { status: 502 }
      );
    }
    const json = await res.json();
    const timings = json?.data?.timings;
    const hijri = json?.data?.date?.hijri;
    if (!timings) {
      return NextResponse.json(
        { ok: false, error: 'No prayer timings returned for that city.' },
        { status: 404 }
      );
    }
    const clean = (s: string) => String(s || '').split(' ')[0];
    return NextResponse.json({
      ok: true,
      city,
      country,
      hijriDate: hijri
        ? `${hijri.day} ${hijri.month?.en ?? ''} ${hijri.year}`
        : '',
      timings: {
        Fajr: clean(timings.Fajr),
        Sunrise: clean(timings.Sunrise),
        Dhuhr: clean(timings.Dhuhr),
        Asr: clean(timings.Asr),
        Maghrib: clean(timings.Maghrib),
        Isha: clean(timings.Isha),
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Offline or unable to load prayer times right now.' },
      { status: 503 }
    );
  }
}
