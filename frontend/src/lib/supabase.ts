import { createClient } from '@supabase/supabase-js';

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
const rawAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';

const isPlaceholder = (value: string) =>
  !value ||
  value.includes('your-project') ||
  value.includes('your_supabase') ||
  value.includes('placeholder');

export const isSupabaseConfigured =
  !isPlaceholder(rawUrl) && !isPlaceholder(rawAnonKey);

const supabaseUrl = isSupabaseConfigured
  ? rawUrl
  : 'https://placeholder.supabase.co';
const supabaseAnonKey = isSupabaseConfigured
  ? rawAnonKey
  : 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
