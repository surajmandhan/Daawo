import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, StatusBar, TouchableOpacity, Image, Animated, ActivityIndicator, FlatList, Dimensions, RefreshControl
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { supabase } from '../lib/supabase';
import { discoverTv, getImageUrl } from '../services/tmdb';
import HeroBanner from '../components/HeroBanner';
import Skeleton from '../components/Skeleton';

const { width } = Dimensions.get('window');
const POSTER_WIDTH = (width - 48) / 3;

const TVSkeleton = () => {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </View>
      <Skeleton width="100%" height={300} borderRadius={0} />
    <View style={{ padding: 16, gap: 15 }}>
      <Skeleton width={150} height={20} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[1, 2, 3, 4, 5, 6].map(i => (
          <Skeleton key={i} width={POSTER_WIDTH} height={POSTER_WIDTH * 1.5} />
        ))}
      </View>
    </View>
  </View>
  );
};

export default function TVShowsScreen() {
  const router = useRouter();
  const scrollY = useRef(new Animated.Value(0)).current;

  const [shows, setShows] = useState<any[]>([]);
  const [featured, setFeatured] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [activeCategory, setActiveCategory] = useState('Bollywood');
  const categories = [
    { id: 'Bollywood', subCategory: 'Bollywood' },
    { id: 'Punjabi', subCategory: 'Punjabi' },
    { id: 'Old is Gold', subCategory: 'Old is Gold' },
    { id: 'South Indian (Dubbed)', subCategory: 'South Indian (Dubbed)' },
    { id: 'Hollywood', subCategory: 'Hollywood' },
    { id: 'Devotional', subCategory: 'Devotional' },
  ];

  const fetchShows = async (pageNum: number, categoryId: string, append = false, isRefresh = false) => {
    if (pageNum === 1 && !append && !isRefresh) setLoading(true);
    if (isRefresh) setRefreshing(true);
    if (append) setLoadingMore(true);

    try {
      const category = categories.find(c => c.id === categoryId);
      const { data, error } = await supabase
        .from('movies')
        .select('*')
        .eq('category', 'TV & Series')
        .eq('sub_category', category?.subCategory)
        .order('created_at', { ascending: false })
        .range((pageNum - 1) * 20, pageNum * 20 - 1);

      if (error) throw error;
      const results = data || [];

      if (results.length === 0) {
        setHasMore(false);
      } else {
        const mapped = results.map((m: any) => ({
          ...m,
          id: (m.tmdb_id || m.id).toString(),
          dbId: m.id,
          mediaType: 'tv',
          title: m.title,
          poster: m.poster_path ? `https://image.tmdb.org/t/p/w400${m.poster_path}` : '',
          backdrop: m.backdrop_path ? `https://image.tmdb.org/t/p/original${m.backdrop_path}` : '',
          vote_average: m.vote_average || 8.0,
          match: Math.floor(Math.random() * 20) + 80,
          year: m.release_year || '',
          duration: 'TV Series',
          maturityRating: '13+',
          genre: ['TV Show'],
        }));

        if (append) {
          setShows(prev => {
            const existingIds = new Set(prev.map(p => p.id));
            const newUnique = mapped.filter(p => !existingIds.has(p.id));
            return [...prev, ...newUnique];
          });
        } else {
          setShows(mapped);
          if (pageNum === 1) setFeatured(mapped[0]);
          setHasMore(results.length === 20);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    setPage(1);
    setHasMore(true);
    fetchShows(1, activeCategory, false);
  }, [activeCategory]);

  useEffect(() => {
    if (page > 1) {
      fetchShows(page, activeCategory, true);
    }
  }, [page]);

  const onRefresh = useCallback(() => {
    setPage(1);
    setHasMore(true);
    fetchShows(1, activeCategory, false, true);
  }, [activeCategory]);

  const loadMore = () => {
    if (!loading && !loadingMore && hasMore) {
      setPage(prev => prev + 1);
    }
  };

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const renderShow = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.movieCard}
      onPress={() => item.dbId ? router.push(`/tv-show/${item.dbId}`) : router.push(`/movie/${item.id}?type=tv`)}
      activeOpacity={0.8}
    >
      <Image source={{ uri: item.poster }} style={styles.poster} />
      <View style={styles.ratingBadge}>
        <Ionicons name="star" size={10} color={Colors.accent} />
        <Text style={styles.ratingText}>{item.vote_average.toFixed(1)}</Text>
      </View>
    </TouchableOpacity>
  );

  if (loading && page === 1) {
    return <TVSkeleton />;
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Animated Header */}
      <View style={styles.header} pointerEvents="box-none">
        <Animated.View style={[styles.headerBg, { opacity: headerOpacity }]} />
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>TV Shows</Text>
        </View>
        
        <FlatList
          data={categories}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={[styles.categoryPill, activeCategory === item.id && styles.activePill]}
              onPress={() => setActiveCategory(item.id)}
            >
              <Text style={[styles.categoryText, activeCategory === item.id && styles.activeText]}>{item.id}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <Animated.FlatList
        data={shows}
        renderItem={renderShow}
        keyExtractor={(item) => `tv-${item.id}`}
        numColumns={3}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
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
            progressViewOffset={100}
          />
        }
        ListHeaderComponent={
          featured ? (
            <View>
              <HeroBanner 
                movie={featured} 
                onPlay={() => featured.dbId ? router.push(`/tv-show/${featured.dbId}`) : router.push(`/movie/${featured.id}?type=tv`)}
                onInfo={() => featured.dbId ? router.push(`/tv-show/${featured.dbId}`) : router.push(`/movie/${featured.id}?type=tv`)}
              />
              <Text style={styles.sectionTitle}>{activeCategory} TV Shows</Text>
            </View>
          ) : <View style={{ height: 120 }} />
        }
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator color={Colors.primary} size="large" />
            </View>
          ) : <View style={{ height: 100 }} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
    zIndex: 1,
  },
  headerTitle: { color: Colors.text, fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  categoryRow: {
    paddingHorizontal: 16,
    paddingBottom: 15,
    gap: 10,
  },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  activePill: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryText: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '600' },
  activeText: { color: '#fff' },
  listContent: {
    paddingBottom: 20,
  },
  columnWrapper: {
    paddingHorizontal: 16,
    justifyContent: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  movieCard: {
    width: POSTER_WIDTH,
    height: POSTER_WIDTH * 1.5,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: Colors.card,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  ratingBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 2,
  },
  ratingText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 15,
  },
  footerLoader: {
    paddingVertical: 40,
    alignItems: 'center',
  },
});
