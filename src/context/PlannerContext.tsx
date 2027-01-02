'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import type {
  ConciergeAction,
  GmailSummary,
  GoogleCalendarEvent,
  LifeArea,
  MoodId,
  PlannerState,
  SoundscapeKind,
  ViewId,
} from '@/types/planner';
import { applyThemeFavicon } from '@/lib/favicon';
import {
  STORAGE_KEY,
  createBlankState,
  createId,
  mergeWithDefaults,
} from '@/lib/defaults';
import {
  addDays,
  computeTotalXp,
  dateKey,
  getForestLevelInfo,
  pad2,
  todayDate,
} from '@/lib/dates';
import { soundscapeEngine } from '@/lib/soundscapes';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import {
  deleteLocalPhoto,
  getLocalPhotoUrl,
  putLocalPhoto,
  shrinkImage,
} from '@/lib/idb';

export type FocusMode = 'focus' | 'loop' | 'stop';

export interface FloatingXp {
  id: string;
  x: number;
  y: number;
  label: string;
  color?: string;
}

export interface FocusState {
  mode: FocusMode;
  minutes: number;
  restMinutes: number;
  phase: 'work' | 'rest' | 'long';
  seg: number;
  segs: number;
  left: number; // seconds
  elapsed: number; // seconds (stopwatch)
  running: boolean;
  what: string;
}

interface PlannerContextValue {
  state: PlannerState;
  hydrated: boolean;
  activeView: ViewId;
  setActiveView: (v: ViewId) => void;
  selectedDate: string;
  setSelectedDate: (dk: string) => void;
  updateState: (updater: (prev: PlannerState) => PlannerState) => void;
  resetAll: () => void;
  // UI modals & drawers
  coachOpen: boolean;
  setCoachOpen: (open: boolean) => void;
  coachInitialPrompt: string | null;
  openCoach: (prompt?: string) => void;
  clearCoachPrompt: () => void;
  customizeOpen: boolean;
  setCustomizeOpen: (open: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  quickAddOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
  brainDumpOpen: boolean;
  setBrainDumpOpen: (open: boolean) => void;
  resetModalMode: 'morning' | 'sunday' | null;
  setResetModalMode: (mode: 'morning' | 'sunday' | null) => void;
  wrappedOpen: boolean;
  setWrappedOpen: (open: boolean) => void;
  soundscape: SoundscapeKind;
  soundVolume: number;
  setSoundscape: (kind: SoundscapeKind) => void;
  setSoundVolume: (v: number) => void;
  introReplayKey: number;
  replayIntro: () => void;
  // Toasts & XP pops
  toastMessage: string | null;
  toast: (msg: string) => void;
  xpPops: FloatingXp[];
  emitXp: (el: Element | null | undefined, label: string, color?: string) => void;
  // Cloud sync & Google Auth
  supabaseEnabled: boolean;
  user: User | null;
  syncStatus: 'local' | 'syncing' | 'synced' | 'error';
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  // Live Google Calendar & Gmail
  calendarEvents: GoogleCalendarEvent[];
  calendarConnected: boolean;
  calendarError: string;
  gmailSummary: GmailSummary | null;
  gmailConnected: boolean;
  gmailError: string;
  refreshGoogle: () => Promise<void>;
  disconnectGoogle: () => Promise<void>;
  // Photo storage abstraction (Supabase Storage or IndexedDB)
  uploadVisionPhoto: (file: File) => Promise<string>;
  resolveVisionPhoto: (ref: string | null) => Promise<string | null>;
  removeVisionPhoto: (ref: string | null) => Promise<void>;
  // Helpers
  areaMap: Record<string, LifeArea>;
  applyConciergeActions: (actions: ConciergeAction[]) => number;
  // Shared Focus Timer
  focus: FocusState;
  setFocusWhat: (t: string) => void;
  setFocusMode: (m: FocusMode) => void;
  setFocusPreset: (mins: number, restMins?: number) => void;
  toggleFocus: () => void;
  resetFocus: () => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

export function PlannerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PlannerState>(() => createBlankState());
  const [hydrated, setHydrated] = useState(false);
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [selectedDate, setSelectedDate] = useState<string>(() => dateKey(todayDate()));

  const [coachOpen, setCoachOpen] = useState(false);
  const [coachInitialPrompt, setCoachInitialPrompt] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [brainDumpOpen, setBrainDumpOpen] = useState(false);
  const [resetModalMode, setResetModalMode] = useState<'morning' | 'sunday' | null>(null);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [soundscape, setSoundscapeState] = useState<SoundscapeKind>('off');
  const [soundVolume, setSoundVolumeState] = useState(0.35);
  const [introReplayKey, setIntroReplayKey] = useState(0);
  const replayIntro = useCallback(() => setIntroReplayKey((k) => k + 1), []);

  const setSoundscape = useCallback((kind: SoundscapeKind) => {
    setSoundscapeState(kind);
    soundscapeEngine.play(kind);
  }, []);

  const setSoundVolume = useCallback((v: number) => {
    setSoundVolumeState(v);
    soundscapeEngine.setVolume(v);
  }, []);

  useEffect(() => {
    return () => {
      soundscapeEngine.stop();
    };
  }, []);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [xpPops, setXpPops] = useState<FloatingXp[]>([]);

  const supabaseEnabled = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>(
    'local'
  );

  const [calendarEvents, setCalendarEvents] = useState<GoogleCalendarEvent[]>([]);
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [calendarError, setCalendarError] = useState('');
  const [gmailSummary, setGmailSummary] = useState<GmailSummary | null>(null);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailError, setGmailError] = useState('');

  const [focus, setFocus] = useState<FocusState>({
    mode: 'focus',
    minutes: 25,
    restMinutes: 5,
    phase: 'work',
    seg: 1,
    segs: 4,
    left: 25 * 60,
    elapsed: 0,
    running: false,
    what: '',
  });
  const focusEndRef = useRef<number>(0);
  const focusStartRef = useRef<number>(0);

  const toast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(null), 2600);
  }, []);

  const emitXp = useCallback(
    (el: Element | null | undefined, label: string, color?: string) => {
      let x = typeof window !== 'undefined' ? window.innerWidth / 2 : 300;
      let y = typeof window !== 'undefined' ? window.innerHeight / 2 : 300;
      if (el) {
        const rect = el.getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + 4;
      }
      const id = createId();
      setXpPops((prev) => [...prev, { id, x, y, label, color }]);
      setTimeout(() => {
        setXpPops((prev) => prev.filter((p) => p.id !== id));
      }, 1300);
    },
    []
  );

  // Hydrate from localStorage first, then sync with Supabase if configured
  useEffect(() => {
    let loaded = createBlankState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        loaded = mergeWithDefaults(JSON.parse(raw) as Partial<PlannerState>);
      }
    } catch {
      // Ignore invalid localStorage
    }
    setState(loaded);
    setHydrated(true);

    // Sync view from URL hash if present
    const hash = window.location.hash.slice(1) as ViewId;
    const valid: ViewId[] = [
      'overview',
      'today',
      'habits',
      'goals',
      'wealth',
      'time',
      'life',
      'spiritual',
      'vision',
      'library',
      'journal',
    ];
    if (valid.includes(hash)) {
      setActiveView(hash);
    }
  }, []);

  // Keep hash synced
  useEffect(() => {
    if (!hydrated) return;
    if (window.location.hash.slice(1) !== activeView) {
      window.history.replaceState(null, '', `#${activeView}`);
    }
  }, [activeView, hydrated]);

  // Apply mood and theme to document root
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    const mood = (state.mood || 'midnight') as MoodId;
    const theme = state.theme || 'dark';
    root.dataset.mood = mood;
    root.dataset.theme = theme;
    applyThemeFavicon(mood, theme);
  }, [state.mood, state.theme, hydrated]);

  // Check Supabase auth & load cloud profile if signed in
  useEffect(() => {
    if (!supabaseEnabled || !hydrated) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getUser().then(async ({ data }: { data: { user: User | null } }) => {
      if (!mounted) return;
      const u = data.user;
      setUser(u);
      if (u) {
        setSyncStatus('syncing');
        const { data: row, error } = await supabase
          .from('planner_profiles')
          .select('data')
          .eq('user_id', u.id)
          .maybeSingle();
        if (!mounted) return;
        if (error) {
          setSyncStatus('error');
        } else if (row?.data && Object.keys(row.data).length > 0) {
          const merged = mergeWithDefaults(row.data as Partial<PlannerState>);
          setState(merged);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          } catch {}
          setSyncStatus('synced');
        } else {
          setSyncStatus('synced');
        }
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event: string, session: { user: User | null } | null) => {
        setUser(session?.user ?? null);
        if (!session?.user) {
          setSyncStatus('local');
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [supabaseEnabled, hydrated]);

  // Debounced persist to localStorage & Supabase
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstRenderRef = useRef(true);
  useEffect(() => {
    if (!hydrated) return;
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota errors
      }
      if (supabaseEnabled && user) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          setSyncStatus('syncing');
          const { error } = await supabase.from('planner_profiles').upsert(
            {
              user_id: user.id,
              data: state,
              onboarding_complete: state.onboardingComplete,
            },
            { onConflict: 'user_id' }
          );
          setSyncStatus(error ? 'error' : 'synced');
        }
      }
    }, 350);
  }, [state, hydrated, supabaseEnabled, user]);

  // Gentle daily browser notification nudges
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined' || !('Notification' in window)) return;
    if (!state.nudges?.morningEnabled && !state.nudges?.eveningEnabled) return;
    const iv = setInterval(() => {
      if (Notification.permission !== 'granted') return;
      const now = new Date();
      const hhmm = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
      const dk = dateKey(now);
      if (
        state.nudges.morningEnabled &&
        state.nudges.morningTime === hhmm &&
        state.nudges.lastMorningSent !== dk
      ) {
        new Notification('2027 Planner · Good morning', {
          body: 'Take 2 gentle minutes for your Morning Coffee check-in.',
        });
        setState((prev) => ({
          ...prev,
          nudges: { ...prev.nudges, lastMorningSent: dk },
        }));
      }
      if (
        state.nudges.eveningEnabled &&
        state.nudges.eveningTime === hhmm &&
        state.nudges.lastEveningSent !== dk
      ) {
        new Notification('2027 Planner · Gentle evening check-in', {
          body: 'Close the day softly and let your mind rest tonight.',
        });
        setState((prev) => ({
          ...prev,
          nudges: { ...prev.nudges, lastEveningSent: dk },
        }));
      }
    }, 30000);
    return () => clearInterval(iv);
  }, [hydrated, state.nudges]);

  // Check Forest level-ups
  useEffect(() => {
    if (!hydrated || !state.onboardingComplete) return;
    const totalXp = computeTotalXp(state);
    const { current } = getForestLevelInfo(totalXp);
    if (current.level > (state.lastForestLevel || 1)) {
      toast(`Forest reached Level ${current.level} · ${current.name}!`);
      setState((prev) => ({ ...prev, lastForestLevel: current.level }));
    }
  }, [state, hydrated, toast]);

  const updateState = useCallback(
    (updater: (prev: PlannerState) => PlannerState) => {
      setState((prev) => updater(prev));
    },
    []
  );

  const resetAll = useCallback(() => {
    const fresh = createBlankState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {}
    toast('Planner reset for a fresh 2027 start.');
  }, [toast]);

  const openCoach = useCallback((prompt?: string) => {
    setCoachInitialPrompt(prompt ?? null);
    setCoachOpen(true);
  }, []);

  const clearCoachPrompt = useCallback(() => {
    setCoachInitialPrompt(null);
  }, []);

  // Google Calendar & Gmail read-only fetchers
  const refreshGoogle = useCallback(async () => {
    try {
      const [calRes, mailRes] = await Promise.all([
        fetch('/api/google/calendar', { cache: 'no-store' }),
        fetch('/api/google/gmail', { cache: 'no-store' }),
      ]);
      if (calRes.ok) {
        const d = await calRes.json();
        setCalendarConnected(Boolean(d.connected));
        setCalendarEvents(Array.isArray(d.events) ? d.events : []);
        setCalendarError(d.error ?? '');
      }
      if (mailRes.ok) {
        const d = await mailRes.json();
        setGmailConnected(Boolean(d.connected));
        setGmailSummary(
          d.connected
            ? {
                unreadCount: d.unreadCount ?? 0,
                messages: Array.isArray(d.messages) ? d.messages : [],
              }
            : null
        );
        setGmailError(d.error ?? '');
      }
    } catch {
      // Offline or unconfigured
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    refreshGoogle();
  }, [hydrated, user, refreshGoogle]);

  const signInWithGoogle = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast('Add Supabase keys in .env.local to connect Google Sign-In.');
      return;
    }
    const redirectTo = `${window.location.origin}/api/auth/callback`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        scopes: [
          'https://www.googleapis.com/auth/calendar.readonly',
          'https://www.googleapis.com/auth/gmail.readonly',
        ].join(' '),
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
    if (error) {
      toast(`Could not sign in: ${error.message}`);
    }
  }, [toast]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    await fetch('/api/google/disconnect', { method: 'POST' }).catch(() => {});
    setUser(null);
    setCalendarConnected(false);
    setCalendarEvents([]);
    setGmailConnected(false);
    setGmailSummary(null);
    setSyncStatus('local');
    toast('Signed out.');
  }, [toast]);

  const disconnectGoogle = useCallback(async () => {
    await fetch('/api/google/disconnect', { method: 'POST' }).catch(() => {});
    setCalendarConnected(false);
    setCalendarEvents([]);
    setGmailConnected(false);
    setGmailSummary(null);
    toast('Google Calendar & Gmail disconnected.');
  }, [toast]);

  // Vision board photo storage
  const uploadVisionPhoto = useCallback(
    async (file: File): Promise<string> => {
      const blob = await shrinkImage(file);
      const id = createId();
      if (supabaseEnabled && user) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          const path = `${user.id}/${id}.jpg`;
          const { error } = await supabase.storage
            .from('vision-board')
            .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
          if (!error) return `sb:${path}`;
        }
      }
      return await putLocalPhoto(id, blob);
    },
    [supabaseEnabled, user]
  );

  const resolveVisionPhoto = useCallback(
    async (ref: string | null): Promise<string | null> => {
      if (!ref) return null;
      if (ref.startsWith('sb:')) {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return null;
        const path = ref.slice(3);
        const { data } = await supabase.storage
          .from('vision-board')
          .createSignedUrl(path, 3600);
        return data?.signedUrl ?? null;
      }
      if (ref.startsWith('idb:')) {
        return await getLocalPhotoUrl(ref);
      }
      return null;
    },
    []
  );

  const removeVisionPhoto = useCallback(async (ref: string | null) => {
    if (!ref) return;
    if (ref.startsWith('sb:')) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.storage.from('vision-board').remove([ref.slice(3)]);
      }
      return;
    }
    if (ref.startsWith('idb:')) {
      await deleteLocalPhoto(ref);
    }
  }, []);

  const areaMap = useMemo(() => {
    const map: Record<string, LifeArea> = {};
    for (const a of state.lifeAreas) map[a.id] = a;
    return map;
  }, [state.lifeAreas]);

  // Apply structured Concierge actions (only invoked after user confirms!)
  const applyConciergeActions = useCallback(
    (actions: ConciergeAction[]): number => {
      let count = 0;
      const tk = dateKey(todayDate());
      const defaultArea = state.lifeAreas[0]?.id ?? 'work';

      setState((prev) => {
        const next: PlannerState = {
          ...prev,
          items: { ...prev.items },
          habits: [...prev.habits],
          goals: [...prev.goals],
          days: { ...prev.days },
          checkins: { ...prev.checkins },
        };

        for (const action of actions) {
          if (action.type === 'add_tasks' && Array.isArray(action.tasks)) {
            for (const t of action.tasks) {
              if (!t.title?.trim()) continue;
              const dk = t.date || tk;
              const areaId = prev.lifeAreas.some((a) => a.id === t.areaId)
                ? t.areaId!
                : defaultArea;
              next.items[dk] = [
                ...(next.items[dk] ?? []),
                {
                  id: createId(),
                  time: t.time || '',
                  title: t.title.trim(),
                  areaId,
                  done: false,
                },
              ];
              count++;
            }
          } else if (action.type === 'reschedule_unfinished') {
            const fromDk = action.fromDate || tk;
            const toDk = action.toDate || dateKey(addDays(todayDate(), 1));
            const list = next.items[fromDk] ?? [];
            const undone = list.filter((i) => !i.done);
            if (undone.length > 0) {
              next.items[fromDk] = list.filter((i) => i.done);
              next.items[toDk] = [...(next.items[toDk] ?? []), ...undone];
              count += undone.length;
            }
          } else if (action.type === 'add_habits' && Array.isArray(action.habits)) {
            for (const h of action.habits) {
              if (!h.name?.trim()) continue;
              const exists = next.habits.some(
                (ex) => ex.name.toLowerCase() === h.name.trim().toLowerCase()
              );
              if (exists) continue;
              const areaId = prev.lifeAreas.some((a) => a.id === h.areaId)
                ? h.areaId!
                : defaultArea;
              next.habits.push({
                id: createId(),
                name: h.name.trim(),
                areaId,
                kind: h.kind === 'count' ? 'count' : 'binary',
                target: h.kind === 'count' ? Math.max(1, h.target || 1) : 1,
                unit: h.unit || (h.kind === 'count' ? 'times' : 'done'),
                xp: 20,
                createdAt: tk,
              });
              count++;
            }
          } else if (action.type === 'add_goal_milestones') {
            const idx = next.goals.findIndex(
              (g) =>
                g.title.toLowerCase().includes(action.goalTitle.toLowerCase()) ||
                action.goalTitle.toLowerCase().includes(g.title.toLowerCase())
            );
            if (idx >= 0 && Array.isArray(action.milestones)) {
              const g = { ...next.goals[idx] };
              g.milestones = [0, 1, 2, 3].map((i) => ({
                title: action.milestones[i] || g.milestones[i]?.title || `Q${i + 1}`,
                done: g.milestones[i]?.done ?? false,
              })) as typeof g.milestones;
              next.goals[idx] = g;
              count++;
            }
          } else if (action.type === 'add_goal' && action.goal?.title) {
            const areaId = prev.lifeAreas.some((a) => a.id === action.goal.areaId)
              ? action.goal.areaId!
              : defaultArea;
            const ms = action.goal.milestones ?? [];
            next.goals.push({
              id: createId(),
              areaId,
              title: action.goal.title.trim(),
              why: action.goal.why?.trim() || '',
              current: 0,
              target: Math.max(0, action.goal.target || 0),
              unit: action.goal.unit || '',
              milestones: [0, 1, 2, 3].map((i) => ({
                title: ms[i] || `Q${i + 1} milestone`,
                done: false,
              })) as [
                { title: string; done: boolean },
                { title: string; done: boolean },
                { title: string; done: boolean },
                { title: string; done: boolean }
              ],
              createdAt: tk,
            });
            count++;
          } else if (action.type === 'log_checkin') {
            const existing = next.checkins[tk] ?? { mood: 3, energy: 7 };
            next.checkins[tk] = {
              mood:
                typeof action.mood === 'number'
                  ? Math.min(4, Math.max(0, action.mood))
                  : existing.mood,
              energy:
                typeof action.energy === 'number'
                  ? Math.min(10, Math.max(1, action.energy))
                  : existing.energy,
            };
            if (action.oneThing) {
              const dm = next.days[tk] ?? { oneThing: '', threeGood: ['', '', ''] };
              next.days[tk] = { ...dm, oneThing: action.oneThing };
            }
            count++;
          }
        }
        return next;
      });

      if (count > 0) {
        toast(`Applied ${count} update${count === 1 ? '' : 's'} to your planner.`);
      }
      return count;
    },
    [state.lifeAreas, toast]
  );

  // Shared Focus Timer loop
  useEffect(() => {
    if (!focus.running) return;
    const id = setInterval(() => {
      if (focus.mode === 'stop') {
        const elapsed = (Date.now() - focusStartRef.current) / 1000;
        setFocus((prev) => ({ ...prev, elapsed }));
        return;
      }
      const left = Math.max(0, (focusEndRef.current - Date.now()) / 1000);
      if (left <= 0) {
        const tk = dateKey(todayDate());
        setFocus((prev) => {
          if (prev.mode === 'loop') {
            if (prev.phase === 'work') {
              setState((s) => ({
                ...s,
                focus: { ...s.focus, [tk]: (s.focus[tk] ?? 0) + prev.minutes },
              }));
              const nextPhase = prev.seg >= prev.segs ? 'long' : 'rest';
              const nextMins = nextPhase === 'long' ? 15 : prev.restMinutes;
              focusEndRef.current = Date.now() + nextMins * 60 * 1000;
              toast(
                nextPhase === 'long'
                  ? 'Cycle complete — enjoy a long rest.'
                  : 'Focus block complete — take a breath.'
              );
              return { ...prev, phase: nextPhase, left: nextMins * 60 };
            }
            if (prev.phase === 'long') {
              toast('Full loop complete. Beautifully done!');
              return {
                ...prev,
                running: false,
                phase: 'work',
                seg: 1,
                left: prev.minutes * 60,
              };
            }
            focusEndRef.current = Date.now() + prev.minutes * 60 * 1000;
            toast(`Back to focus — block ${prev.seg + 1} of ${prev.segs}.`);
            return {
              ...prev,
              phase: 'work',
              seg: prev.seg + 1,
              left: prev.minutes * 60,
            };
          }
          setState((s) => ({
            ...s,
            focus: { ...s.focus, [tk]: (s.focus[tk] ?? 0) + prev.minutes },
          }));
          toast(`Focus session complete! +${Math.floor(prev.minutes / 25) * 20 || 20} XP`);
          return { ...prev, running: false, left: prev.minutes * 60 };
        });
      } else {
        setFocus((prev) => ({ ...prev, left }));
      }
    }, 500);
    return () => clearInterval(id);
  }, [focus.running, focus.mode, toast]);

  const setFocusWhat = useCallback((t: string) => {
    setFocus((prev) => ({ ...prev, what: t }));
  }, []);

  const setFocusMode = useCallback((mode: FocusMode) => {
    setFocus((prev) => {
      if (prev.running) return prev;
      return {
        ...prev,
        mode,
        phase: 'work',
        seg: 1,
        elapsed: 0,
        left: prev.minutes * 60,
      };
    });
  }, []);

  const setFocusPreset = useCallback((minutes: number, restMinutes?: number) => {
    setFocus((prev) => {
      if (prev.running) return prev;
      return {
        ...prev,
        minutes,
        restMinutes: restMinutes ?? prev.restMinutes,
        phase: 'work',
        seg: 1,
        left: minutes * 60,
      };
    });
  }, []);

  const toggleFocus = useCallback(() => {
    setFocus((prev) => {
      if (prev.running) return { ...prev, running: false };
      if (prev.mode === 'stop') {
        focusStartRef.current = Date.now() - prev.elapsed * 1000;
      } else {
        focusEndRef.current = Date.now() + prev.left * 1000;
      }
      return { ...prev, running: true };
    });
  }, []);

  const resetFocus = useCallback(() => {
    setFocus((prev) => {
      if (prev.mode === 'stop' && prev.elapsed >= 60) {
        const mins = Math.floor(prev.elapsed / 60);
        const tk = dateKey(todayDate());
        setState((s) => ({
          ...s,
          focus: { ...s.focus, [tk]: (s.focus[tk] ?? 0) + mins },
        }));
      }
      return {
        ...prev,
        running: false,
        phase: 'work',
        seg: 1,
        elapsed: 0,
        left: prev.minutes * 60,
      };
    });
  }, []);

  const value: PlannerContextValue = {
    state,
    hydrated,
    activeView,
    setActiveView,
    selectedDate,
    setSelectedDate,
    updateState,
    resetAll,
    coachOpen,
    setCoachOpen,
    coachInitialPrompt,
    openCoach,
    clearCoachPrompt,
    customizeOpen,
    setCustomizeOpen,
    settingsOpen,
    setSettingsOpen,
    quickAddOpen,
    setQuickAddOpen,
    brainDumpOpen,
    setBrainDumpOpen,
    resetModalMode,
    setResetModalMode,
    wrappedOpen,
    setWrappedOpen,
    soundscape,
    soundVolume,
    setSoundscape,
    setSoundVolume,
    introReplayKey,
    replayIntro,
    toastMessage,
    toast,
    xpPops,
    emitXp,
    supabaseEnabled,
    user,
    syncStatus,
    signInWithGoogle,
    signOut,
    calendarEvents,
    calendarConnected,
    calendarError,
    gmailSummary,
    gmailConnected,
    gmailError,
    refreshGoogle,
    disconnectGoogle,
    uploadVisionPhoto,
    resolveVisionPhoto,
    removeVisionPhoto,
    areaMap,
    applyConciergeActions,
    focus,
    setFocusWhat,
    setFocusMode,
    setFocusPreset,
    toggleFocus,
    resetFocus,
  };

  return (
    <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
  );
}

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider');
  return ctx;
}
