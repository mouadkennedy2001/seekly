import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "../config.js";

let adminVerifier: SupabaseClient | null = null;

function verifier(): SupabaseClient | null {
  if (!config.supabase.url || !config.supabase.anonKey) return null;
  if (!adminVerifier) {
    adminVerifier = createClient(config.supabase.url, config.supabase.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return adminVerifier;
}

export function isCloudEnabled(): boolean {
  return Boolean(config.supabase.url && config.supabase.anonKey);
}

/**
 * Verifies a user-supplied Supabase access JWT with Supabase Auth.
 * Returns the authenticated user's id, or null on missing/invalid/expired tokens.
 * The user id always comes from the verified token — never from request bodies.
 */
export async function verifyAccessToken(headerValue: string | undefined): Promise<string | null> {
  const client = verifier();
  if (!client) return null;
  const token = headerValue?.replace(/^Bearer\s+/i, "").trim();
  if (!token || token.length > 4096) return null;
  try {
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) return null;
    return data.user.id;
  } catch {
    return null;
  }
}

export function historyClient(token: string): SupabaseClient | null {
  if (!config.supabase.url || !config.supabase.anonKey) return null;
  return createClient(config.supabase.url, config.supabase.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}
