# 2027 Planner

A cloud-synced, cozy twilight 2027 life planner built with **Next.js 15**, **Supabase**, **Tailwind CSS**, and a **multi-provider action-capable AI Concierge** (Gemini default, plus Claude & OpenAI).

## Highlights
- **Dark Twilight Bento Aesthetic**: Collapsible left sidebar, time-of-day sky & blooming flower garden hero, 5 switchable color moods (`Midnight`, `Bordeaux`, `Champagne`, `Riviera`, `Amethyst`), light/dark toggle, and seasonal/optional snowfall.
- **Tactile Living Widgets**: Visual habit cards with streaks & `+XP` popups, animated pouring water glass, draggable sleep moon dial, living 10-level blossom tree (Forest), scalloped breathing orb, cozy bookshelf with flickering candle & peeking black cat, concentric life balance rings, and 38-week consistency heatmap.
- **Customizable Overview & Editable Life Areas**: Defaults to 5 editable pillars (`Body`, `Mind`, `Work`, `Money`, `Life & Joy`), plus a **Customize Overview** drawer to toggle cards on/off and reorder them.
- **Zero-Config Local-First Fallback**: Works immediately in your browser via `localStorage` + `IndexedDB` (for vision photos). Add Supabase keys to sync seamlessly across laptop and phone.
- **Action-Capable AI Concierge**: Streams tailored coaching from your live planner data (and optional Calendar/Gmail), with one-click confirmed actions (`add_tasks`, `reschedule_unfinished`, `add_habits`, `add_goal_milestones`, `add_goal`, `log_checkin`).
- **Read-Only Google Calendar & Gmail**: Connects via Supabase Google OAuth (`calendar.readonly` + `gmail.readonly`).

## Local Development

1. Copy `.env.example` to `.env.local` and fill in any keys you want to use:
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies and run:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000`.

## Supabase Cloud Sync + Google OAuth Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql).
3. Under **Authentication → Providers → Google**, enable Google Sign-In using your Google Cloud OAuth Client ID and Secret.
4. In **Google Cloud Console**, enable the **Google Calendar API** and **Gmail API**, and add the redirect URL:
   `https://<your-project>.supabase.co/auth/v1/callback`
5. In **Supabase → Authentication → URL Configuration**, add:
   - `http://localhost:3000/api/auth/callback`
   - `https://<your-app>.onrender.com/api/auth/callback`
6. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`) to `.env.local` (and Render environment variables).

## Deploy to Render

1. Push this folder to a private GitHub repository.
2. In [Render](https://render.com), create a new **Web Service** or **Blueprint** connected to that GitHub repository (Render detects [`render.yaml`](./render.yaml) automatically).
3. Add your environment variables in Render (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, optional `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, and `NEXT_PUBLIC_APP_URL` set to your `https://<your-app>.onrender.com` URL).
4. Deploy and install it as a PWA on your phone ("Add to Home Screen").
