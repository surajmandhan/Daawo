import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

const WATCHLIST_KEY = '@daawo_watchlist';

export interface WatchlistItem {
  id: string;
  title: string;
  poster: string;
  mediaType: string;
  addedAt: number;
}

// Local cache to provide instant UI updates
let localWatchlist: WatchlistItem[] = [];
let isInitialized = false;

// Initialize the local cache from AsyncStorage
const initCache = async () => {
  if (isInitialized) return;
  try {
    const jsonValue = await AsyncStorage.getItem(WATCHLIST_KEY);
    localWatchlist = jsonValue != null ? JSON.parse(jsonValue) : [];
    isInitialized = true;
  } catch (e) {
    console.error('Error initializing watchlist cache', e);
  }
};

// Background sync function
const syncWithSupabase = async (item: WatchlistItem, action: 'add' | 'remove') => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;

    if (action === 'add') {
      await supabase
        .from('watchlist')
        .upsert({
          user_id: session.user.id,
          movie_id: parseInt(item.id),
          title: item.title,
          poster_path: item.poster,
          media_type: item.mediaType,
        }, { onConflict: 'user_id, movie_id' });
    } else {
      await supabase
        .from('watchlist')
        .delete()
        .eq('user_id', session.user.id)
        .eq('movie_id', parseInt(item.id));
    }
  } catch (e) {
    console.error('Background sync failed', e);
  }
};

export const getWatchlist = async (): Promise<WatchlistItem[]> => {
  await initCache();
  
  // Try to sync full list from Supabase in background if logged in
  const fetchRemote = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const { data, error } = await supabase
          .from('watchlist')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false });
        
        if (!error && data) {
          const remoteList = data.map(item => ({
            id: String(item.movie_id),
            title: item.title,
            poster: item.poster_path,
            mediaType: item.media_type || 'movie',
            addedAt: new Date(item.created_at).getTime(),
          }));
          
          // Update local cache and storage
          localWatchlist = remoteList;
          await AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(remoteList));
        }
      }
    } catch (e) {
      console.error('Remote sync failed', e);
    }
  };

  fetchRemote(); // Fire and forget
  return localWatchlist;
};

export const addToWatchlist = async (item: WatchlistItem) => {
  await initCache();
  
  const exists = localWatchlist.some((i) => String(i.id) === String(item.id));
  if (exists) return true;

  // 1. Update local cache immediately
  localWatchlist = [item, ...localWatchlist];
  
  // 2. Update AsyncStorage immediately
  AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(localWatchlist));

  // 3. Sync with Supabase in background
  syncWithSupabase(item, 'add');

  return true;
};

export const removeFromWatchlist = async (id: string) => {
  await initCache();
  
  const itemToRemove = localWatchlist.find(i => String(i.id) === String(id));
  if (!itemToRemove) return true;

  // 1. Update local cache immediately
  localWatchlist = localWatchlist.filter((i) => String(i.id) !== String(id));
  
  // 2. Update AsyncStorage immediately
  AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(localWatchlist));

  // 3. Sync with Supabase in background
  syncWithSupabase(itemToRemove, 'remove');

  return true;
};

export const isInWatchlist = async (id: string) => {
  await initCache();
  return localWatchlist.some((i) => String(i.id) === String(id));
};

// Call this on app start to sync everything
export const syncWatchlistOnStart = async () => {
  await getWatchlist();
};


