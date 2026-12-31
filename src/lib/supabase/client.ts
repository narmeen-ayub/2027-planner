'use client';

import { createBrowserClient } from '@supabase/ssr';

const getSupabaseKey = () =>
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && getSupabaseKey());
}

let cachedClient: ReturnType<typeof createBrowserClient> | null = null;

export function getSupabaseBrowserClient() {
  const key = getSupabaseKey();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !key) return null;
  if (!cachedClient) {
    cachedClient = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key);
  }
  return cachedClient;
}
