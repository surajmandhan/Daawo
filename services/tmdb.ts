const TMDB_API_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY || '';
const BASE_URL = 'https://api.themoviedb.org/3';

const fetchFromTMDB = async (endpoint: string, params: Record<string, string> = {}) => {
  if (!TMDB_API_KEY) {
    console.warn('TMDB API Key is missing. Please add EXPO_PUBLIC_TMDB_API_KEY to your .env file.');
    return null;
  }

  const queryParams = new URLSearchParams({
    api_key: TMDB_API_KEY,
    language: 'en-US',
    ...params,
  });

  try {
    const response = await fetch(`${BASE_URL}${endpoint}?${queryParams}`);
    if (!response.ok) {
      throw new Error(`TMDB API Error: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching from TMDB:', error);
    return null;
  }
};

export const getMovieDetails = async (movieId: string | number, type: string = 'movie') => {
  if (typeof movieId === 'string' && isNaN(Number(movieId))) {
    return null;
  }
  return fetchFromTMDB(`/${type}/${movieId}`);
};

export const getMovieVideos = async (movieId: string | number, type: string = 'movie') => {
  if (typeof movieId === 'string' && isNaN(Number(movieId))) return null;
  const data = await fetchFromTMDB(`/${type}/${movieId}/videos`);
  return data?.results || [];
};

export const getMovieImages = async (movieId: string | number, type: string = 'movie') => {
  if (typeof movieId === 'string' && isNaN(Number(movieId))) return null;
  const data = await fetchFromTMDB(`/${type}/${movieId}/images`, { include_image_language: 'en,null' });
  return data || { backdrops: [], posters: [] };
};

export const getSimilarMovies = async (movieId: string | number, type: string = 'movie') => {
  if (typeof movieId === 'string' && isNaN(Number(movieId))) return null;
  const data = await fetchFromTMDB(`/${type}/${movieId}/similar`);
  return data?.results || [];
};

export const getMovieCredits = async (movieId: string | number, type: string = 'movie') => {
  if (typeof movieId === 'string' && isNaN(Number(movieId))) return null;
  const data = await fetchFromTMDB(`/${type}/${movieId}/credits`);
  return data?.cast || [];
};

export const getTrendingMovies = async (timeWindow: 'day' | 'week' = 'day') => {
  const data = await fetchFromTMDB(`/trending/all/${timeWindow}`);
  return data?.results || [];
};

export const getPopularMovies = async () => {
  const data = await fetchFromTMDB('/movie/popular');
  return data?.results || [];
};

export const getTopRatedMovies = async () => {
  const data = await fetchFromTMDB('/movie/top_rated');
  return data?.results || [];
};

export const getUpcomingMovies = async (page: number = 1) => {
  const data = await fetchFromTMDB('/movie/upcoming', { page: page.toString() });
  return data?.results || [];
};

export const discoverUpcomingMovies = async (page: number = 1, extraParams: any = {}) => {
  const today = new Date().toISOString().split('T')[0];
  // Show only next 6 months of releases for relevance
  const sixMonths = new Date();
  sixMonths.setMonth(sixMonths.getMonth() + 6);
  const maxDate = sixMonths.toISOString().split('T')[0];

  const params: any = {
    page: page.toString(),
    'primary_release_date.gte': today,
    'primary_release_date.lte': maxDate,
    sort_by: 'primary_release_date.asc',
    ...extraParams,
  };

  const data = await fetchFromTMDB('/discover/movie', params);
  return data?.results || [];
};

export const searchMovies = async (query: string) => {
  if (!query) return [];
  const data = await fetchFromTMDB('/search/movie', { query });
  return data?.results || [];
};

export const searchPeople = async (query: string, page: number = 1) => {
  if (!query) return [];
  const data = await fetchFromTMDB('/search/person', { query, page: page.toString() });
  return data?.results || [];
};

export const getPopularPeople = async (page: number = 1) => {
  const data = await fetchFromTMDB('/person/popular', { page: page.toString() });
  return data?.results || [];
};

export const getMoviesByGenre = async (genreId: string | number) => {
  const data = await fetchFromTMDB('/discover/movie', { with_genres: genreId.toString() });
  return data?.results || [];
};

export const discoverMovies = async (params: any = {}) => {
  const data = await fetchFromTMDB('/discover/movie', params);
  return data?.results || [];
};

export const discoverTv = async (params: any = {}) => {
  const data = await fetchFromTMDB('/discover/tv', params);
  return data?.results || [];
};

export const getImageUrl = (path: string, size: 'w500' | 'original' | 'h632' | 'w185' = 'w500') => {
  if (!path) return null;
  return `https://image.tmdb.org/t/p/${size}${path}`;
};

export const getPersonDetails = async (personId: string | number) => {
  return await fetchFromTMDB(`/person/${personId}`);
};

export const getPersonCredits = async (personId: string | number) => {
  return await fetchFromTMDB(`/person/${personId}/combined_credits`);
};

export const getPersonExternalIds = async (personId: string | number) => {
  return await fetchFromTMDB(`/person/${personId}/external_ids`);
};
