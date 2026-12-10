import { createClient } from "@supabase/supabase-js";

/*==========================================
  SUPABASE CLIENT
  The URL and anon key are public by design: they only
  let the browser talk to Supabase. What each user may
  read or write is enforced by Row Level Security rules
  in supabase/migrations/001_init.sql.
==========================================*/

// Public project settings. Safe to ship in the website: the publishable key
// only identifies the project, and the database rules decide what anyone
// can read or write. Env vars (.env.local / Vercel) override these if set.
const DEFAULT_URL = "https://jrvkadlfggzqnznyhwsi.supabase.co";
const DEFAULT_KEY = "sb_publishable_smCIttvQRW_GzG8EP6Elmw_qZ3DXgP6";

const url = import.meta.env.VITE_SUPABASE_URL || DEFAULT_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_KEY;

/** False when the build was made without the Supabase settings (e.g. missing Vercel env vars). */
export const isSupabaseConfigured = Boolean(url && anonKey && !anonKey.startsWith("PASTE_"));

if (!isSupabaseConfigured) {
    console.error("Supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local");
}

export const supabase = createClient(url || "http://localhost", anonKey || "missing-key");
