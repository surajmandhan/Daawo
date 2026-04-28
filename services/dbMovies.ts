import { supabase } from '../lib/supabase';

export const CATEGORIES = {
  Movies: ['Hollywood', 'Bollywood', 'Hindi & Bollywood', 'South Indian (Dubbed)', 'Punjabi', 'Old is Gold', 'Devotional'],
  'TV & Series': ['Hindi', 'Bollywood', 'Punjabi', 'Old is Gold', 'South Indian (Dubbed)', 'Hollywood', 'Funny', 'Devotional', 'Korean'],
} as const;

export type MainCategory = keyof typeof CATEGORIES;

export async function getMoviesBySubCategory(subCategory: string): Promise<any[]> {
  const { data, error } = await supabase
    .from('movies')
    .select('*')
    .eq('sub_category', subCategory)
    .order('created_at', { ascending: false });

  if (error) { console.error('getMoviesBySubCategory error:', error); return []; }
  return (data || []).map(m => ({
    id: m.tmdb_id?.toString() || m.id?.toString(),
    dbId: m.id,
    title: m.title,
    poster: m.poster_path ? `https://image.tmdb.org/t/p/w400${m.poster_path}` : '',
    backdrop: m.backdrop_path ? `https://image.tmdb.org/t/p/original${m.backdrop_path}` : '',
    year: m.release_year,
    youtubeUrl: m.youtube_url,
    category: m.category,
    subCategory: m.sub_category,
    mediaType: m.category === 'TV & Series' ? 'tv' : 'movie',
  }));
}

export async function getAllDbMovies(): Promise<any[]> {
  const { data, error } = await supabase
    .from('movies')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) { console.error('getAllDbMovies error:', error); return []; }
  return data || [];
}

export async function getDbMovieByTmdbId(tmdbId: number): Promise<{ youtube_url?: string; category?: string; sub_category?: string } | null> {
  const { data } = await supabase
    .from('movies')
    .select('youtube_url, category, sub_category')
    .eq('tmdb_id', tmdbId)
    .maybeSingle();
  return data;
}
