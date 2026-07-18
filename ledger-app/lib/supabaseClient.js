import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // This will show up clearly in the browser console instead of a cryptic
  // failure, if the .env.local file hasn't been set up yet.
  console.warn(
    "Missing Supabase env vars. Copy .env.local.example to .env.local and fill in your project URL + anon key from the Supabase dashboard (Project Settings > API)."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
