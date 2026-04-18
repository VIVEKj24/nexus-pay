import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Browser client (for use in components)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Check if we have valid Supabase credentials
export const hasSupabaseCredentials = () => {
  return (
    supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your_url') &&
    !supabaseAnonKey.includes('your_anon_key')
  );
};
