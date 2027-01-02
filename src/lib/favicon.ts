import type { MoodId } from '@/types/planner';

interface FaviconPalette {
  bg0: string;
  bg1: string;
  ring: string;
  text: string;
  dot: string;
  themeColor: string;
}

const DARK_FAVICONS: Record<MoodId, FaviconPalette> = {
  midnight: {
    bg0: '#4b61a6',
    bg1: '#0f1630',
    ring: '#d9bd8a',
    text: '#f3dfb0',
    dot: '#fffaf3',
    themeColor: '#0c1121',
  },
  bordeaux: {
    bg0: '#8a3147',
    bg1: '#16070c',
    ring: '#e59ab0',
    text: '#f7e5dc',
    dot: '#fff4ef',
    themeColor: '#150b10',
  },
  champagne: {
    bg0: '#b08850',
    bg1: '#1a130b',
    ring: '#eed29f',
    text: '#fff0cc',
    dot: '#fff9eb',
    themeColor: '#140f0a',
  },
  riviera: {
    bg0: '#358388',
    bg1: '#08181a',
    ring: '#8ad6cf',
    text: '#e6f7f5',
    dot: '#f5fffd',
    themeColor: '#0a1416',
  },
  amethyst: {
    bg0: '#7c58b8',
    bg1: '#10091e',
    ring: '#c5adf0',
    text: '#f0e7fc',
    dot: '#fcf8ff',
    themeColor: '#0f0a19',
  },
};

const LIGHT_FAVICONS: Record<MoodId, FaviconPalette> = {
  midnight: {
    bg0: '#e6ecfa',
    bg1: '#b8c8ec',
    ring: '#4b61a6',
    text: '#1f2d59',
    dot: '#4b61a6',
    themeColor: '#eef0f7',
  },
  bordeaux: {
    bg0: '#f7e4e7',
    bg1: '#dcabb8',
    ring: '#8a3147',
    text: '#5c1829',
    dot: '#8a3147',
    themeColor: '#f5ede5',
  },
  champagne: {
    bg0: '#faf0db',
    bg1: '#dfbf8a',
    ring: '#8c6632',
    text: '#4f381a',
    dot: '#8c6632',
    themeColor: '#f7f1e6',
  },
  riviera: {
    bg0: '#dff4f1',
    bg1: '#9ed2cc',
    ring: '#226a6f',
    text: '#124044',
    dot: '#226a6f',
    themeColor: '#edf5f3',
  },
  amethyst: {
    bg0: '#efe6fb',
    bg1: '#cbb4eb',
    ring: '#62409c',
    text: '#392166',
    dot: '#62409c',
    themeColor: '#f3eff8',
  },
};

export function applyThemeFavicon(mood: MoodId, theme: 'dark' | 'light') {
  if (typeof document === 'undefined') return;
  const safeMood: MoodId = mood in DARK_FAVICONS ? mood : 'midnight';
  const p = theme === 'light' ? LIGHT_FAVICONS[safeMood] : DARK_FAVICONS[safeMood];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.bg0}"/><stop offset="1" stop-color="${p.bg1}"/></linearGradient></defs><rect width="192" height="192" rx="44" fill="url(#bg)"/><circle cx="96" cy="96" r="64" fill="none" stroke="${p.ring}" stroke-width="3" opacity="0.72"/><path d="M96 48c10 18 28 24 28 42a28 28 0 0 1-56 0c0-18 18-24 28-42z" fill="${p.ring}" opacity="0.22"/><text x="96" y="109" text-anchor="middle" font-family="Georgia, serif" font-size="50" font-weight="600" fill="${p.text}" letter-spacing="1">27</text><circle cx="96" cy="31" r="6" fill="${p.dot}"/></svg>`;
  const href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  const existingIcons = document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]');
  if (existingIcons.length === 0) {
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.href = href;
    document.head.appendChild(link);
  } else {
    existingIcons.forEach((link) => {
      link.type = 'image/svg+xml';
      link.href = href;
    });
  }

  let metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!metaTheme) {
    metaTheme = document.createElement('meta');
    metaTheme.name = 'theme-color';
    document.head.appendChild(metaTheme);
  }
  metaTheme.content = p.themeColor;
}
