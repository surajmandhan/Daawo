import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, StyleSheet, ScrollView, StatusBar, ActivityIndicator, Animated, Image, TouchableOpacity, Text, RefreshControl, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import MovieRow from '../../components/MovieRow';
import HeroBanner from '../../components/HeroBanner';
import Skeleton from '../../components/Skeleton';
import DbMovieRow from '../../components/DbMovieRow';
import { 
  getTrendingMovies, discoverMovies, discoverTv, getImageUrl
} from '../../services/tmdb';
import { supabase } from '../../lib/supabase';

const { width } = Dimensions.get('window');

const mapToMovie = (m: any) => ({
  id: m.id.toString(),
  mediaType: m.media_type || (m.first_air_date ? 'tv' : 'movie'),
  title: m.title || m.name,
  poster: getImageUrl(m.poster_path) || '',
  backdrop: getImageUrl(m.backdrop_path, 'original') || getImageUrl(m.poster_path) || '',
  videoUrl: '',
  synopsis: m.overview,
  year: m.release_date ? parseInt(m.release_date.substring(0, 4)) : (m.first_air_date ? parseInt(m.first_air_date.substring(0, 4)) : new Date().getFullYear()),
  duration: '1h 55m',
  maturityRating: 'U/A 13+',
  genre: m.genre_ids ? ['Trending'] : [],
  match: Math.floor(Math.random() * 20) + 80,
  isNew: false,
});

const HomeSkeleton = () => (
  <View style={styles.container}>
    <Skeleton width="100%" height={300} borderRadius={0} />
    <View style={{ padding: 16, gap: 20 }}>
      <View style={{ gap: 10 }}>
        <Skeleton width={150} height={20} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Skeleton width={110} height={160} />
          <Skeleton width={110} height={160} />
          <Skeleton width={110} height={160} />
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <Skeleton width={150} height={20} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Skeleton width={150} height={220} />
          <Skeleton width={150} height={220} />
        </View>
      </View>
    </View>
  </View>
);

export default function HomeScreen() {
  const router = useRouter();
  const scrollY = useRef(new Animated.Value(0)).current;
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [featured, setFeatured] = useState<any>(null);

  // States for dynamic rows
  const [recentlyAddedOption, setRecentlyAddedOption] = useState('Today');
  const [recentlyAdded, setRecentlyAdded] = useState<any[]>([]);

  const [trailersOption, setTrailersOption] = useState('Popular');
  const [latestTrailers, setLatestTrailers] = useState<any[]>([]);

  const [popularOption, setPopularOption] = useState('Streaming');
  const [popularMovies, setPopularMovies] = useState<any[]>([]);

  const [freeOption, setFreeOption] = useState('Movies');
  const [freeMovies, setFreeMovies] = useState<any[]>([]);

  const [topRatedOption, setTopRatedOption] = useState('Movies');
  const [topRatedContent, setTopRatedContent] = useState<any[]>([]);

  const [upcomingOption, setUpcomingOption] = useState('Movies');
  const [upcomingContent, setUpcomingContent] = useState<any[]>([]);

  const [genreOption, setGenreOption] = useState('Action');
  const [genreMovies, setGenreMovies] = useState<any[]>([]);

  // States for regional rows
  const [bollywood, setBollywood] = useState<any[]>([]);
  const [punjabi, setPunjabi] = useState<any[]>([]);
  const [southIndian, setSouthIndian] = useState<any[]>([]);

  // Header opacity interpolation
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const fetchRecentlyAdded = async (option: string) => {
    try {
      let query = supabase.from('movies').select('*');
      
      const now = new Date();
      if (option === 'Today') {
        const today = new Date(now.setHours(0, 0, 0, 0)).toISOString();
        query = query.gte('created_at', today);
      } else if (option === 'This Week') {
        const weekAgo = new Date(now.setDate(now.getDate() - 7)).toISOString();
        query = query.gte('created_at', weekAgo);
      } else if (option === 'Last Month') {
        const monthAgo = new Date(now.setMonth(now.getMonth() - 1)).toISOString();
        query = query.gte('created_at', monthAgo);
      }

      const { data, error } = await query
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (!error && data) {
        const mapped = data.map(m => ({
          id: m.tmdb_id.toString(), // Use TMDB ID for navigation
          db_id: m.id,
          title: m.title,
          poster: m.poster_path ? getImageUrl(m.poster_path) : '',
          backdrop: m.backdrop_path ? getImageUrl(m.backdrop_path, 'original') : (m.poster_path ? getImageUrl(m.poster_path) : ''),
          synopsis: m.description,
          year: m.release_year,
          mediaType: m.category === 'TV & Series' ? 'tv' : 'movie',
          genre: [m.sub_category],
        }));
        setRecentlyAdded(mapped);
      }
    } catch (err) {
      console.error('Recently Added fetch error:', err);
    }
  };

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      // Fetch TMDB Trending for Hero Banner
      const trend = await getTrendingMovies('day');
      if (trend.length > 0) setFeatured(mapToMovie(trend[0]));
      
      const lastYear = new Date();
      lastYear.setFullYear(lastYear.getFullYear() - 1);
      const minDate = lastYear.toISOString().split('T')[0];

      const [bolly, panj, south] = await Promise.all([
        discoverMovies({ with_original_language: 'hi', 'primary_release_date.gte': minDate, sort_by: 'popularity.desc' }),
        discoverMovies({ with_original_language: 'pa', 'primary_release_date.gte': minDate, sort_by: 'popularity.desc' }),
        discoverMovies({ with_original_language: 'te|ta|ml|kn', 'primary_release_date.gte': minDate, sort_by: 'popularity.desc' })
      ]);
      setBollywood(bolly.map(mapToMovie));
      setPunjabi(panj.map(mapToMovie));
      setSouthIndian(south.map(mapToMovie));
      
      // Fetch Recently Added from DB
      await fetchRecentlyAdded(recentlyAddedOption);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = useCallback(() => {
    fetchData(true);
  }, [recentlyAddedOption]);

  // Effect for Recently Added
  useEffect(() => {
    if (!loading) {
      fetchRecentlyAdded(recentlyAddedOption);
    }
  }, [recentlyAddedOption, loading]);
  useEffect(() => {
    if (!loading) {
      const fetchTrailers = async () => {
        let params: any = { sort_by: 'popularity.desc', watch_region: 'IN' };
        if (trailersOption === 'Streaming') params.with_watch_monetization_types = 'flatrate';
        if (trailersOption === 'On TV') {
          const res = await discoverTv({ sort_by: 'popularity.desc', watch_region: 'IN', with_watch_providers: '8|119|384' }); 
          setLatestTrailers(res.map(mapToMovie));
          return;
        }
        if (trailersOption === 'For Rent') params.with_watch_monetization_types = 'rent';
        if (trailersOption === 'In Theatres') params.with_release_type = '3';
        
        const res = await discoverMovies(params);
        setLatestTrailers(res.map(mapToMovie));
      };
      fetchTrailers();
    }
  }, [trailersOption, loading]);

  // Effect for Popular
  useEffect(() => {
    if (!loading) {
      const fetchPopular = async () => {
        let params: any = { sort_by: 'popularity.desc', watch_region: 'IN' };
        if (popularOption === 'Streaming') params.with_watch_monetization_types = 'flatrate';
        if (popularOption === 'On TV') {
          const res = await discoverTv({ sort_by: 'popularity.desc', watch_region: 'IN' });
          setPopularMovies(res.map(mapToMovie));
          return;
        }
        if (popularOption === 'For Rent') params.with_watch_monetization_types = 'rent';
        if (popularOption === 'In Theatres') params.with_release_type = '3';

        const res = await discoverMovies(params);
        setPopularMovies(res.map(mapToMovie));
      };
      fetchPopular();
    }
  }, [popularOption, loading]);

  // Effect for Free
  useEffect(() => {
    if (!loading) {
      const fetchFree = async () => {
        if (freeOption === 'Movies') {
          const res = await discoverMovies({ watch_region: 'IN', with_watch_monetization_types: 'free', sort_by: 'popularity.desc' });
          setFreeMovies(res.map(mapToMovie));
        } else {
          const res = await discoverTv({ watch_region: 'IN', with_watch_monetization_types: 'free', sort_by: 'popularity.desc' });
          setFreeMovies(res.map(mapToMovie));
        }
      };
      fetchFree();
    }
  }, [freeOption, loading]);

  // Effect for Top Rated
  useEffect(() => {
    if (!loading) {
      const fetchTopRated = async () => {
        if (topRatedOption === 'Movies') {
          const res = await discoverMovies({ sort_by: 'vote_average.desc', 'vote_count.gte': 1000 });
          setTopRatedContent(res.map(mapToMovie));
        } else {
          const res = await discoverTv({ sort_by: 'vote_average.desc', 'vote_count.gte': 500 });
          setTopRatedContent(res.map(mapToMovie));
        }
      };
      fetchTopRated();
    }
  }, [topRatedOption, loading]);

  // Effect for Upcoming
  useEffect(() => {
    if (!loading) {
      const fetchUpcoming = async () => {
        const today = new Date().toISOString().split('T')[0];
        if (upcomingOption === 'Movies') {
          const res = await discoverMovies({ 'primary_release_date.gte': today, sort_by: 'primary_release_date.asc' });
          setUpcomingContent(res.map(mapToMovie));
        } else {
          const res = await discoverTv({ 'first_air_date.gte': today, sort_by: 'first_air_date.asc' });
          setUpcomingContent(res.map(mapToMovie));
        }
      };
      fetchUpcoming();
    }
  }, [upcomingOption, loading]);

  // Effect for Genres
  useEffect(() => {
    if (!loading) {
      const fetchGenre = async () => {
        const genreMap: Record<string, number> = {
          'Action': 28,
          'Comedy': 35,
          'Horror': 27,
          'Drama': 18,
          'Animation': 16,
        };
        const res = await discoverMovies({ with_genres: genreMap[genreOption].toString(), sort_by: 'popularity.desc' });
        setGenreMovies(res.map(mapToMovie));
      };
      fetchGenre();
    }
  }, [genreOption, loading]);

  const handleMoviePress = (movie: any) => {
    console.log('Navigating to movie:', movie.id, movie.mediaType);
    router.push(`/movie/${movie.id}?type=${movie.mediaType}`);
  };


  if (loading && !featured) {
    return <HomeSkeleton />;
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      {/* Animated Header */}
      <View style={styles.header} pointerEvents="box-none">

        <Animated.View
          style={[
            styles.headerBg,
            { opacity: headerOpacity },
          ]}
        />
        <View style={styles.headerContent}>
          <Image 
            source={require('../../assets/images/daawo_logo.png')} 
            style={styles.logo} 
            resizeMode="contain" 
          />
          <View style={styles.headerLinks}>
            <TouchableOpacity onPress={() => router.push('/tv-shows')}>
              <Text style={styles.headerLinkText}>TV Shows</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/movies')}>
              <Text style={styles.headerLinkText}>Movies</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <Animated.ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
            backgroundColor="transparent"
            progressViewOffset={80}
          />
        }
      >
        {featured && (
          <HeroBanner 
            movie={featured} 
            onPlay={() => handleMoviePress(featured)}
            onInfo={() => handleMoviePress(featured)}
          />
        )}

        <View style={styles.rowsContainer}>
          <MovieRow 
            title="Recently Added" 
            movies={recentlyAdded} 
            onMoviePress={handleMoviePress}
            options={['Today', 'This Week', 'Last Month']}
            activeOption={recentlyAddedOption}
            onOptionChange={setRecentlyAddedOption}
            isLarge
          />
          
          <MovieRow 
            title="Latest Trailers" 
            movies={latestTrailers} 
            onMoviePress={handleMoviePress}
            options={['Popular', 'Streaming', 'On TV', 'For Rent', 'In Theatres']}
            activeOption={trailersOption}
            onOptionChange={setTrailersOption}
            isLarge
          />

          {/* Admin Panel Content */}
          <DbMovieRow title="Hollywood" subCategory="Hollywood" isLarge />
          <DbMovieRow title="Bollywood" subCategory="Bollywood" isLarge />
          <DbMovieRow title="South Indian (Dubbed)" subCategory="South Indian (Dubbed)" isLarge />
          <DbMovieRow title="Punjabi Movies" subCategory="Punjabi" isLarge />
          <DbMovieRow title="Old is Gold" subCategory="Old is Gold" isLarge />
          <DbMovieRow title="Korean Dramas" subCategory="Korean" isLarge />
          <DbMovieRow title="Hindi Series" subCategory="Hindi" isLarge />
          <DbMovieRow title="Devotional" subCategory="Devotional" isLarge />
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    paddingTop: 50,
  },
  headerBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.background,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    zIndex: 1,
  },
  logo: {
    width: 90,
    height: 32,
  },
  headerLinks: {
    flexDirection: 'row',
    gap: 15,
  },
  headerLinkText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  rowsContainer: {
    marginTop: 20,
    gap: 10,
  },
});
