// ============================================
// F1 ANALYTICS OS — SUPABASE PERSISTENT CACHE
// ============================================
// Provides persistent storage via Supabase REST API.
// Data survives Vercel cold starts. Falls back to in-memory.
//
// SETUP: Run this SQL in Supabase SQL Editor:
// CREATE TABLE IF NOT EXISTS f1_cache (
//   key TEXT PRIMARY KEY,
//   value JSONB NOT NULL,
//   updated_at TIMESTAMPTZ DEFAULT NOW()
// );
// ALTER TABLE f1_cache ENABLE ROW LEVEL SECURITY;
// DROP POLICY IF EXISTS "Allow anon access" ON f1_cache;

const projectUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
const restUrl = projectUrl?.endsWith("/rest/v1") ? projectUrl : `${projectUrl}/rest/v1`;
const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const apiKey = secretKey || serviceRoleKey;

const headers = () => ({
  "apikey": apiKey || "",
  ...(!secretKey && serviceRoleKey ? { Authorization: `Bearer ${serviceRoleKey}` } : {}),
  "Content-Type": "application/json",
  "Prefer": "resolution=merge-duplicates",
});

function isConfigured(): boolean {
  return Boolean(projectUrl && apiKey);
}

export async function supabaseGet<T>(key: string): Promise<{ data: T; timestamp: number } | null> {
  if (!isConfigured()) return null;
  try {
    const res = await fetch(
      `${restUrl}/f1_cache?key=eq.${encodeURIComponent(key)}&select=value,updated_at`,
      { headers: headers(), cache: "no-store", signal: AbortSignal.timeout(2500) }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    if (!rows || rows.length === 0) return null;
    return { data: rows[0].value as T, timestamp: Date.parse(rows[0].updated_at) };
  } catch {
    return null;
  }
}

export async function supabaseSet<T>(key: string, value: T): Promise<boolean> {
  if (!isConfigured()) return false;
  try {
    const res = await fetch(`${restUrl}/f1_cache`, {
      method: "POST",
      signal: AbortSignal.timeout(2500),
      headers: headers(),
      body: JSON.stringify({
        key,
        value,
        updated_at: new Date().toISOString(),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function supabaseGetAll(): Promise<Record<string, unknown>> {
  if (!isConfigured()) return {};
  try {
    const res = await fetch(
      `${restUrl}/f1_cache?select=key,value`,
      { headers: headers(), cache: "no-store", signal: AbortSignal.timeout(2500) }
    );
    if (!res.ok) return {};
    const rows = await res.json();
    const result: Record<string, unknown> = {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const row of (rows || []) as any[]) {
      result[row.key] = row.value;
    }
    return result;
  } catch {
    return {};
  }
}

export { isConfigured as isSupabaseConfigured };
