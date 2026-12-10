import { createClient } from "@supabase/supabase-js";

/*==========================================
  SUPABASE CLIENT
  The URL and anon key are public by design: they only
  let the browser talk to Supabase. What each user may
  read or write is enforced by Row Level Security rules
  in supabase/migrations/001_init.sql.
==========================================*/

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** False when the build was made without the Supabase settings (e.g. missing Vercel env vars). */
export const isSupabaseConfigured = Boolean(url && anonKey && !anonKey.startsWith("PASTE_"));

if (!isSupabaseConfigured) {
    console.error("Supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local");
}

export const supabase = createClient(url || "http://localhost", anonKey || "missing-key");
