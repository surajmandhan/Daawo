import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';


const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

if (!supabaseUrl || !supabaseUrl.startsWith('http')) {
  console.warn('⚠️  EXPO_PUBLIC_SUPABASE_URL is missing or invalid. Check your .env file.');
}
if (!supabaseAnonKey) {
  console.warn('⚠️  EXPO_PUBLIC_SUPABASE_ANON_KEY is missing. Check your .env file.');
}

// Custom storage for Supabase to handle SSR and React Native
const customStorage = {
  getItem: (key: string) => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(key);
    }
    // Return null during SSR to prevent crashes
    if (typeof process !== 'undefined' && process.versions && process.versions.node) {
      return null;
    }
    return AsyncStorage.getItem(key);
  },
  setItem: (key: string, value: string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    } else if (typeof process === 'undefined' || !process.versions || !process.versions.node) {
      AsyncStorage.setItem(key, value);
    }
  },
  removeItem: (key: string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    } else if (typeof process === 'undefined' || !process.versions || !process.versions.node) {
      AsyncStorage.removeItem(key);
    }
  },
};



export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: customStorage as any,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});


// ──────────────────────────────────────────
// Profile helpers
// ──────────────────────────────────────────

/** Get the profile for the current user */
export async function getProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) console.error('getProfile error:', error);
  return data;
}

/** Update the profile for the current user */
export async function updateProfile(profile: {
  id: string;
  full_name?: string;
  avatar_url?: string;
}) {
  const { data, error } = await supabase
    .from('profiles')
    .upsert(profile)
    .select()
    .single();
  if (error) console.error('updateProfile error:', error);
  return data;
}

// ──────────────────────────────────────────
// Watchlist helpers
// ──────────────────────────────────────────

/** Fetch the watchlist for a user */
export async function getWatchlist(userId: string) {
  const { data, error } = await supabase
    .from('watchlist')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) console.error('getWatchlist error:', error);
  return data ?? [];
}

/** Add a movie to the watchlist */
export async function addToWatchlist(item: {
  user_id: string;
  movie_id: number;
  title: string;
  poster_path?: string;
  vote_average?: number;
}) {
  const { data, error } = await supabase
    .from('watchlist')
    .insert(item)
    .select()
    .single();
  if (error) console.error('addToWatchlist error:', error);
  return data;
}

/** Remove a movie from the watchlist */
export async function removeFromWatchlist(userId: string, movieId: number) {
  const { error } = await supabase
    .from('watchlist')
    .delete()
    .eq('user_id', userId)
    .eq('movie_id', movieId);
  if (error) console.error('removeFromWatchlist error:', error);
}

/** Check if a movie is in the watchlist */
export async function isInWatchlist(userId: string, movieId: number) {
  const { data } = await supabase
    .from('watchlist')
    .select('id')
    .eq('user_id', userId)
    .eq('movie_id', movieId)
    .single();
  return !!data;
}

