import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, StyleSheet, FlatList, Image,
  TouchableOpacity, StatusBar, Dimensions, Animated, ActivityIndicator, ScrollView, RefreshControl, Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { discoverUpcomingMovies, getImageUrl } from '../../services/tmdb';
import Skeleton from '../../components/Skeleton';

const { width } = Dimensions.get('window');

const ComingSoonSkeleton = () => (
  <View style={{ paddingHorizontal: 0, gap: 30, paddingTop: 110 }}>
    {[1, 2].map(i => (
      <View key={i} style={{ gap: 12 }}>
        <Skeleton width="100%" height={width * 0.55} borderRadius={0} />
        <View style={{ paddingHorizontal: 16, flexDirection: 'row', gap: 14 }}>
          <View style={{ gap: 4, alignItems: 'center' }}>
            <Skeleton width={30} height={15} />
            <Skeleton width={40} height={30} />
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="70%" height={24} />
            <Skeleton width="40%" height={14} />
            <Skeleton width="100%" height={16} />
            <Skeleton width="100%" height={16} />
          </View>
        </View>
      </View>
    ))}
  </View>
);

const CATEGORIES = [
  { id: 'bollywood', label: 'Bollywood', params: { with_original_language: 'hi', region: 'IN' } },
  { id: 'hollywood', label: 'Hollywood', params: { with_original_language: 'en', region: 'US' } },
  { id: 'south', label: 'South Indian', params: { region: 'IN', with_original_language: 'te' } }, // Simplified to Telugu for better results
  { id: 'punjabi', label: 'Punjabi', params: { with_original_language: 'pa', region: 'IN' } },
];

export default function ComingSoonScreen() {
  const router = useRouter();
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<ScrollView>(null);
  
  const [movies, setMovies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0]);

  const fetchMovies = async (pageNumber: number, categoryParams: any, isRefresh = false) => {
    if (isFetchingMore && pageNumber > 1) return;

    if (pageNumber === 1 && !isRefresh) setLoading(true);
    if (isRefresh) setRefreshing(true);
    if (pageNumber > 1) setIsFetchingMore(true);

    try {
      const data = await discoverUpcomingMovies(pageNumber, categoryParams);
      
      if (!data || data.length === 0) {
        setHasMore(false);
        return;
      }

      const formatted = data
        .filter((m: any) => m.backdrop_path || m.poster_path)
        .map((m: any) => {
          const date = m.release_date ? new Date(m.release_date) : new Date();
          const diffDays = Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          return {
            ...m,
            releaseMonth: date.toLocaleString('default', { month: 'short' }).toUpperCase(),
            releaseDay: date.getDate().toString().padStart(2, '0'),
            releaseFullDate: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
            diffDays,
          };
        })
        .filter((m: any) => m.diffDays >= 0); // only future dates

      console.log(`[ComingSoon] Adding ${formatted.length} items to state`);

      if (pageNumber === 1) {
        setMovies(formatted);
      } else {
        setMovies(prev => [...prev, ...formatted]);
      }
      setHasMore(data.length >= 20);
    } catch (err) {
      setHasMore(false);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setIsFetchingMore(false);
    }
  };

  useEffect(() => {
    setPage(1);
    setHasMore(true);
    setMovies([]); // Clear movies to show skeleton immediately
    fetchMovies(1, activeCategory.params);
    scrollViewRef.current?.scrollTo({ y: 0, animated: false }); // Instant scroll
  }, [activeCategory]);

  useFocusEffect(
    useCallback(() => {
      // Reset state when tab is focused
      setActiveCategory(CATEGORIES[0]); // Reset to Bollywood
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
      // Background refresh
      fetchMovies(1, CATEGORIES[0].params, true);
    }, [])
  );

  const onRefresh = useCallback(() => {
    setPage(1);
    setHasMore(true);
    fetchMovies(1, activeCategory.params, true);
  }, [activeCategory]);

  const handleLoadMore = () => {
    if (isFetchingMore || !hasMore || loading) return;
    
    // Lock immediately
    setIsFetchingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    fetchMovies(nextPage, activeCategory.params);
  };

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Animated Header */}
      <View style={styles.header}>
        <View style={styles.headerBg} />
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Coming Soon</Text>
        </View>
        <View style={{ height: 46 }}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryContainer}
          >
            {CATEGORIES.map(cat => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryPill,
                  activeCategory.id === cat.id && styles.categoryPillActive
                ]}
                onPress={() => setActiveCategory(cat)}
              >
                <Text style={[
                  styles.categoryText,
                  activeCategory.id === cat.id && styles.categoryTextActive
                ]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 120, paddingTop: 110 }}
        onScroll={(e) => {
          const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
          const isNearBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 600;
          
          if (isNearBottom && !isFetchingMore && hasMore && !loading) {
            handleLoadMore();
          }
          scrollY.setValue(contentOffset.y);
        }}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
            backgroundColor="transparent"
            progressViewOffset={140}
          />
        }
      >
        {movies.length === 0 && !loading && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No upcoming movies found at this time.</Text>
          </View>
        )}

        {loading && movies.length === 0 && <ComingSoonSkeleton />}

        {movies.map((item, index) => {
          const backdropUri = getImageUrl(item.backdrop_path, 'original') || getImageUrl(item.poster_path);
          const daysLabel = item.diffDays === 0
            ? 'Releasing Today!'
            : item.diffDays === 1
            ? 'Releasing Tomorrow'
            : `In ${item.diffDays} days`;
          return (
            <TouchableOpacity 
              key={`movie-${item.id}-${index}`}
              style={styles.card} 
              onPress={() => router.push(`/movie/${item.id}?type=movie`)} 
              activeOpacity={0.9}
            >
              <Image source={{ uri: backdropUri }} style={styles.backdrop} resizeMode="cover" />
              {/* Upcoming badge overlay */}
              <View style={styles.upcomingBadge}>
                <View style={styles.upcomingDot} />
                <Text style={styles.upcomingBadgeTxt}>UPCOMING</Text>
              </View>
              <View style={styles.cardContent}>
                <View style={styles.dateRow}>
                  <View style={styles.dateBox}>
                    <Text style={styles.dateMonth}>{item.releaseMonth}</Text>
                    <Text style={styles.dateDay}>{item.releaseDay}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <View style={styles.releaseLine}>
                      <Text style={styles.calendarIcon}>📅</Text>
                      <Text style={styles.releaseDate}>{item.releaseFullDate}</Text>
                      <View style={styles.daysChip}>
                        <Text style={styles.daysChipTxt}>{daysLabel}</Text>
                      </View>
                    </View>
                  </View>
                </View>
                <Text style={styles.synopsis} numberOfLines={3}>{item.overview}</Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {isFetchingMore && (
          <View style={styles.footerLoader}>
            <ActivityIndicator size="small" color={Colors.primary} />
          </View>
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    paddingTop: Platform.OS === 'ios' ? 60 : 50,
    backgroundColor: '#030B17',
  },
  headerBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#030B17', // Solid background
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  headerContent: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    zIndex: 1,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  categoryContainer: {
    paddingHorizontal: 16,
    alignItems: 'center',
    paddingBottom: 10,
    gap: 8,
  },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  categoryPillActive: {
    backgroundColor: Colors.primary,
  },
  categoryText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  categoryTextActive: {
    color: '#fff',
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyContainer: {
    paddingTop: 100,
    alignItems: 'center',
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 16,
  },
  card: { marginBottom: 30, position: 'relative' },
  backdrop: { width, height: width * 0.55, backgroundColor: Colors.card },
  cardContent: { paddingHorizontal: 16, paddingTop: 12 },

  // Upcoming badge
  upcomingBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(31,128,224,0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  upcomingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
    opacity: 0.9,
  },
  upcomingBadgeTxt: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  dateRow: { flexDirection: 'row', gap: 14, marginBottom: 10 },
  dateBox: { alignItems: 'center', width: 40 },
  dateMonth: { color: Colors.textMuted, fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  dateDay: { color: Colors.text, fontSize: 28, fontWeight: '800' },
  cardTitle: { color: Colors.text, fontSize: 20, fontWeight: '700' },

  // Release line
  releaseLine: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, flexWrap: 'wrap' },
  calendarIcon: { fontSize: 11 },
  releaseDate: { color: Colors.textMuted, fontSize: 12 },
  daysChip: {
    backgroundColor: 'rgba(31,128,224,0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(31,128,224,0.25)',
  },
  daysChipTxt: { color: Colors.primary, fontSize: 10, fontWeight: '800' },

  synopsis: { color: Colors.textSecondary, fontSize: 13, lineHeight: 19 },
  loadMoreBtn: { 
    margin: 20, 
    padding: 15, 
    backgroundColor: 'rgba(255,255,255,0.05)', 
    borderRadius: 12, 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  loadMoreText: { color: Colors.primary, fontWeight: '700', fontSize: 16 }
});
