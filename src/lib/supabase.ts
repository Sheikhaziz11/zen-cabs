import { createClient } from '@supabase/supabase-js';

const configuredUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const configuredAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * The public website does not require Supabase just to render.
 * These local-only fallbacks keep `npm run dev` working before a Supabase
 * project has been connected. Admin/auth/database features still require
 * real VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY values in `.env.local`.
 */
export const isSupabaseConfigured = Boolean(configuredUrl && configuredAnonKey);

if (!isSupabaseConfigured) {
  console.info(
    'Supabase is not configured. The public site will still run; add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local to enable admin/database features.'
  );
}

const url = configuredUrl ?? 'http://127.0.0.1:54321';
const anonKey = configuredAnonKey ?? 'local-development-placeholder-key';

export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
