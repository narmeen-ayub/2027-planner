import { NextRequest, NextResponse } from 'next/server';

export interface BookLookupResult {
  title: string;
  author: string;
  pages?: number;
  coverUrl?: string;
  description?: string;
  publishedYear?: string;
  genre?: string;
}

interface GoogleVolumeItem {
  volumeInfo?: {
    title?: string;
    authors?: string[];
    pageCount?: number;
    publishedDate?: string;
    description?: string;
    categories?: string[];
    imageLinks?: {
      thumbnail?: string;
      smallThumbnail?: string;
    };
  };
}

interface OpenLibraryDoc {
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  cover_i?: number;
  first_sentence?: string | string[];
  subject?: string[];
}

function cleanText(text?: string, max = 260): string | undefined {
  if (!text) return undefined;
  const stripped = text.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  if (!stripped) return undefined;
  return stripped.length > max ? `${stripped.slice(0, max - 1).trim()}…` : stripped;
}

function normalizeCoverUrl(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace(/^http:\/\//i, 'https://').replace('&edge=curl', '');
}

function inferGenre(tags?: string[]): string | undefined {
  if (!tags || tags.length === 0) return undefined;
  const joined = tags.join(' | ').toLowerCase();
  if (/islam|quran|hadith|salah|muslim|sufi|prophetic|spirituality|faith|religion/.test(joined)) {
    return 'Islamic / Faith';
  }
  if (/self-help|self-improvement|personal growth|habits|productivity|psychology|mindfulness|success|leadership/.test(joined)) {
    return 'Self-Growth';
  }
  if (/thriller|mystery|suspense|crime|detective|noir|psychological fiction/.test(joined)) {
    return 'Thriller';
  }
  if (/biography|autobiography|memoir|true story/.test(joined)) {
    return 'Biography';
  }
  if (/fantasy|magic|dragons|mythology|epic/.test(joined)) {
    return 'Fantasy';
  }
  if (/romance|love stories|contemporary romance/.test(joined)) {
    return 'Romance';
  }
  if (/poetry|poems|verse/.test(joined)) {
    return 'Poetry';
  }
  if (/history|historical|civilization|ancient/.test(joined)) {
    return 'History';
  }
  if (/business|economics|finance|money|invest|science|philosophy|health|nonfiction|non-fiction/.test(joined)) {
    return 'Non-Fiction';
  }
  if (/fiction|novel|literature|stories|young adult/.test(joined)) {
    return 'Fiction';
  }
  return undefined;
}

async function fetchGoogleBooks(q: string): Promise<BookLookupResult[]> {
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
    q
  )}&maxResults=6&printType=books`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(5000),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { items?: GoogleVolumeItem[] };
  return (data.items ?? [])
    .map((item): BookLookupResult | null => {
      const info = item.volumeInfo;
      if (!info?.title) return null;
      const year = info.publishedDate?.slice(0, 4);
      return {
        title: info.title.trim(),
        author: (info.authors ?? []).join(', ').trim(),
        pages: info.pageCount && info.pageCount > 0 ? info.pageCount : undefined,
        coverUrl: normalizeCoverUrl(
          info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail
        ),
        description: cleanText(info.description),
        publishedYear: year && /^\d{4}$/.test(year) ? year : undefined,
        genre: inferGenre(info.categories),
      };
    })
    .filter((x): x is BookLookupResult => Boolean(x));
}

async function fetchOpenLibrary(q: string): Promise<BookLookupResult[]> {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(
    q
  )}&limit=6&fields=key,title,author_name,first_publish_year,number_of_pages_median,cover_i,first_sentence,subject`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(5000),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { docs?: OpenLibraryDoc[] };
  return (data.docs ?? [])
    .map((doc): BookLookupResult | null => {
      if (!doc.title) return null;
      const sentence = Array.isArray(doc.first_sentence)
        ? doc.first_sentence[0]
        : doc.first_sentence;
      return {
        title: doc.title.trim(),
        author: (doc.author_name ?? []).slice(0, 2).join(', ').trim(),
        pages:
          doc.number_of_pages_median && doc.number_of_pages_median > 0
            ? doc.number_of_pages_median
            : undefined,
        coverUrl: doc.cover_i
          ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
          : undefined,
        description: cleanText(sentence),
        publishedYear: doc.first_publish_year
          ? String(doc.first_publish_year)
          : undefined,
        genre: inferGenre(doc.subject),
      };
    })
    .filter((x): x is BookLookupResult => Boolean(x));
}

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams.get('q')?.trim() ?? '';
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const [gbRes, olRes] = await Promise.allSettled([
    fetchGoogleBooks(q),
    fetchOpenLibrary(q),
  ]);

  const combined: BookLookupResult[] = [
    ...(gbRes.status === 'fulfilled' ? gbRes.value : []),
    ...(olRes.status === 'fulfilled' ? olRes.value : []),
  ];

  // Deduplicate by lowercase title + first author token, preferring entries with covers, descriptions & genres
  const map = new Map<string, BookLookupResult>();
  for (const r of combined) {
    const firstAuthor = (r.author.split(',')[0] || '').trim().toLowerCase();
    const key = `${r.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}|${firstAuthor}`;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, r);
    } else {
      map.set(key, {
        title: prev.title || r.title,
        author: prev.author || r.author,
        pages: prev.pages || r.pages,
        coverUrl: prev.coverUrl || r.coverUrl,
        description: prev.description || r.description,
        publishedYear: prev.publishedYear || r.publishedYear,
        genre: prev.genre || r.genre,
      });
    }
  }

  // Sort results with covers first
  const results = Array.from(map.values())
    .sort((a, b) => {
      const aScore =
        (a.coverUrl ? 2 : 0) +
        (a.genre ? 1 : 0) +
        (a.description ? 1 : 0) +
        (a.pages ? 1 : 0);
      const bScore =
        (b.coverUrl ? 2 : 0) +
        (b.genre ? 1 : 0) +
        (b.description ? 1 : 0) +
        (b.pages ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, 6);

  return NextResponse.json({ results });
}
