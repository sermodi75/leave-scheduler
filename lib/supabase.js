import { createBrowserClient } from '@supabase/ssr'

// Browser/client-side Supabase client (uses cookies so server can read session)
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)
