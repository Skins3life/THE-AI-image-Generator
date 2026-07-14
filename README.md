<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1ujVRCJBlZtkVY0a4jyyG0t-0umNv2ct5

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Mural Map

Switch to the **🗺️ Mural Map** tab in the sidebar to capture murals and pin them on a
map. Tap **Scan a Mural** to open the live camera, capture and/or upload up to 5 photos,
and save. Your GPS location auto-places the pin; if location is unavailable you tap the
map to place it yourself.

> Camera and geolocation require a **secure context** — this works on `localhost` during
> development and over **HTTPS** when deployed.

### Shared backend (Supabase)

Without Supabase credentials the map runs in **local mode** (pins are saved to your
browser only). To sync murals across devices/users, create a Supabase project and add to
your `.env.local`:

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
```

Then, in the Supabase SQL editor, create the table:

```sql
create table murals (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  title text,
  lat double precision not null,
  lng double precision not null,
  photo_urls text[] not null,   -- up to 5 photo URLs (the mural "scan")
  photo_paths text[]
);
alter table murals enable row level security;
create policy "public read"   on murals for select using (true);
create policy "public insert" on murals for insert with check (true);
```

Create a public **Storage bucket** named `mural-photos` (enable public read, and allow
anon `insert`). Enable **Realtime** on the `murals` table so new pins appear live.

> These policies are open (the app has no auth yet). Tighten them if you add
> authentication.
