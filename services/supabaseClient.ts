import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

/**
 * Whether a shared Supabase backend is configured. When false, the app falls
 * back to on-device localStorage so it still runs without credentials.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string)
  : null;

/** Storage bucket that holds mural scan photos (must exist + be public-read). */
export const MURAL_BUCKET = 'mural-photos';
