import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, StyleSheet, TextInput, Image, TouchableOpacity, ScrollView, StatusBar, Dimensions, ActivityIndicator, Animated, RefreshControl
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { searchMovies, getTrendingMovies, getImageUrl } from '../../services/tmdb';
import Skeleton from '../../components/Skeleton';

const { width } = Dimensions.get('window');
const GRID_ITEM_WIDTH = (width - 48) / 3;

const SearchSkeleton = () => (
  <View style={{ gap: 12 }}>
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {[1, 2, 3].map(i => (
        <Skeleton key={i} width={GRID_ITEM_WIDTH} height={GRID_ITEM_WIDTH * 1.5} />
      ))}
    </View>
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {[1, 2, 3].map(i => (
        <Skeleton key={i} width={GRID_ITEM_WIDTH} height={GRID_ITEM_WIDTH * 1.5} />
      ))}
    </View>
  </View>
);

export default function SearchScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const flatListRef = useRef<Animated.FlatList<any>>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scrollY = useRef(new Animated.Value(0)).current;
  const [isHeaderSearchVisible, setIsHeaderSearchVisible] = useState(false);
  const searchInputRef = useRef<TextInput>(null);
  const headerSearchInputRef = useRef<TextInput>(null);

  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [trendingResults, setTrendingResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTrending = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    const data = await getTrendingMovies('week');
    setTrendingResults(data || []);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchTrending();
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Reset state when tab is focused
      setSearchQuery('');
      setSearchResults([]);
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      // Background refresh
      fetchTrending(true);
    }, [])
  );

  const onRefresh = useCallback(() => {
    if (searchQuery.trim().length > 1) {
      // Re-run search if search query is present
      const refreshSearch = async () => {
        setRefreshing(true);
        const data = await searchMovies(searchQuery);
        setSearchResults(data || []);
        setRefreshing(false);
      };
      refreshSearch();
    } else {
      fetchTrending(true);
    }
  }, [searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim().length > 1) {
        setLoading(true);
        const data = await searchMovies(searchQuery);
        setSearchResults(data || []);
        setLoading(false);
      } else {
        setSearchResults([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const startListening = () => {
    if (isListening) return;
    setIsListening(true);
    setSearchQuery('');

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.3,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Simulate voice input processing
    setTimeout(() => {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
      setIsListening(false);
      setSearchQuery('Action');
    }, 2500);
  };

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 80],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const searchIconOpacity = scrollY.interpolate({
    inputRange: [100, 150],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const searchIconTranslate = scrollY.interpolate({
    inputRange: [100, 150],
    outputRange: [10, 0],
    extrapolate: 'clamp',
  });

  const displayedMovies = searchQuery.trim().length > 1 ? searchResults : trendingResults;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Animated Header */}
      <View style={styles.header} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.headerBg,
            { opacity: headerOpacity },
          ]}
        />
        <View style={styles.headerContent}>
          {!isHeaderSearchVisible ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <Text style={styles.headerTitle}>Search</Text>
              <Animated.View style={{ opacity: searchIconOpacity, transform: [{ translateY: searchIconTranslate }] }}>
                <TouchableOpacity onPress={() => setIsHeaderSearchVisible(true)}>
                  <Ionicons name="search" size={24} color={Colors.text} />
                </TouchableOpacity>
              </Animated.View>
            </View>
          ) : (
            <View style={styles.headerSearchWrapper}>
              <View style={styles.headerSearchBar}>
                <Ionicons name="search" size={18} color={Colors.textMuted} />
                <TextInput
                  ref={headerSearchInputRef}
                  style={styles.headerSearchInput}
                  placeholder="Search movies..."
                  placeholderTextColor={Colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoFocus
                />
                <TouchableOpacity onPress={() => setIsHeaderSearchVisible(false)}>
                  <Text style={{ color: Colors.primary, fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>

      <Animated.FlatList
        ref={flatListRef}
        data={displayedMovies}
        numColumns={3}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.gridContainer}
        keyExtractor={(item) => `search-${item.id}`}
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
          <View>
            <View style={{ height: 110 }} />
            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <View style={styles.searchBar}>
                <Ionicons name="search" size={20} color={Colors.textMuted} />
                <TextInput
                  ref={searchInputRef}
                  style={styles.searchInput}
                  placeholder={isListening ? "Listening..." : "Search movies, shows..."}
                  placeholderTextColor={isListening ? Colors.primary : Colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  selectionColor={Colors.primary}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
              <TouchableOpacity style={styles.micButton} onPress={startListening} activeOpacity={0.8}>
                <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                  <Ionicons
                    name={isListening ? "mic" : "mic-outline"}
                    size={22}
                    color={isListening ? Colors.primary : Colors.text}
                  />
                </Animated.View>
              </TouchableOpacity>
            </View>

            {/* Title for Results */}
            <Text style={styles.sectionTitle}>
              {searchQuery.trim().length > 1 ? 'Search Results' : 'Trending Searches'}
            </Text>
          </View>
        }
        ListFooterComponent={
          <View style={{ height: 100 }} />
        }
        renderItem={({ item }) => {
          const posterUri = getImageUrl(item.poster_path);
          if (!posterUri) return null;

          return (
            <TouchableOpacity
              style={styles.gridItem}
              onPress={() => router.push(`/movie/${item.id}?type=${item.media_type || 'movie'}`)}
              activeOpacity={0.8}
            >
              <Image
                source={{ uri: posterUri }}
                style={styles.gridPoster}
                resizeMode="cover"
              />
              <View style={styles.gridOverlay}>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={10} color={Colors.accent} />
                  <Text style={styles.ratingText}>{(item.vote_average || 0).toFixed(1)}</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <SearchSkeleton />
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="film-outline" size={64} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No results found</Text>
              <Text style={styles.emptySubText}>Try searching for a different movie or genre</Text>
            </View>
          )
        }
      />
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
    paddingTop: 55,
  },
  headerBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.background,
  },
  headerContent: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    zIndex: 1,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  headerSearchWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
  },
  headerSearchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  headerSearchInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 14,
    padding: 0,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 20,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  searchInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 15,
    padding: 0,
  },
  micButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '700',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  gridContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  gridItem: {
    width: GRID_ITEM_WIDTH,
    height: GRID_ITEM_WIDTH * 1.5,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 8,
    marginBottom: 8,
  },
  gridPoster: {
    width: '100%',
    height: '100%',
  },
  gridOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 6,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginTop: 60,
  },
  emptyText: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  emptySubText: {
    color: Colors.textMuted,
    fontSize: 14,
  },
  loaderContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});
