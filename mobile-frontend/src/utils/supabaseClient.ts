import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-url-polyfill/auto';

// Use the environment variables with fallback to hardcoded values for development
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://duelbcyslgvpdmjudvmx.supabase.co';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR1ZWxiY3lzbGd2cGRtanVkdm14Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgxNzQ3NTIsImV4cCI6MjA3Mzc1MDc1Mn0.l6sn67kJ6vz8w0lyvuf4MdEDGK0suWB2a7csi4PaOqI';

// Validate that we have the required environment variables
if (!SUPABASE_URL) {
  console.warn('Supabase URL not found in environment variables. Please set EXPO_PUBLIC_SUPABASE_URL');
}

if (!SUPABASE_ANON_KEY) {
  console.warn('Supabase ANON KEY not found in environment variables. Please set EXPO_PUBLIC_SUPABASE_ANON_KEY');
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
