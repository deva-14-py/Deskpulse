/**
 * Supabase Configuration Check
 * Safely detects whether NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
 * are set to real values (so DeskPulse works smoothly in Guest/Local Mode without them).
 */

export function getSupabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
}

export function getSupabaseAnonKey(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
}

export function isSupabaseConfigured(): boolean {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!url || !anonKey) return false;
  if (url.includes("your-project-ref")) return false;
  if (anonKey.includes("your_supabase_anon_key")) return false;
  return url.startsWith("https://") || url.startsWith("http://localhost");
}
