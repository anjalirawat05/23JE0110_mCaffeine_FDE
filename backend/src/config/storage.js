import { createClient } from '@supabase/supabase-js';

// Server-only credentials. Keep the service role key out of frontend environment variables.
export function getPdfBucket() {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_STORAGE_BUCKET } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_STORAGE_BUCKET) {
    throw new Error('Supabase Storage is not configured');
  }
  const client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client.storage.from(SUPABASE_STORAGE_BUCKET);
}
