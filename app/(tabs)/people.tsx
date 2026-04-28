import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, StyleSheet, StatusBar, FlatList, Image, TouchableOpacity, ActivityIndicator, TextInput, Animated, RefreshControl, Dimensions, Platform, ScrollView
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { getPopularPeople, searchPeople, getImageUrl } from '../../services/tmdb';
import Skeleton from '../../components/Skeleton';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

interface Person {
  id: string;
  name: string;
  profilePath: string;
  knownFor: string;
}

const PeopleSkeleton = () => (
  <View style={{ gap: 16, paddingHorizontal: 16 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Skeleton width={CARD_WIDTH} height={260} borderRadius={16} />
      <Skeleton width={CARD_WIDTH} height={260} borderRadius={16} />
    </View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Skeleton width={CARD_WIDTH} height={260} borderRadius={16} />
      <Skeleton width={CARD_WIDTH} height={260} borderRadius={16} />
    </View>
  </View>
);

const mapTMDBPerson = (p: any): Person | null => {
  if (!p.profile_path && !p.known_for) return null;
  return {
    id: p.id.toString(),
    name: p.name,
    profilePath: getImageUrl(p.profile_path, 'h632') || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.name)}&background=333&color=fff`,
    knownFor: p.known_for && p.known_for.length > 0 
      ? p.known_for.map((k: any) => k.title || k.name).filter(Boolean).join(', ') 
      : p.known_for_department || 'Unknown',
  };
};

export default function PeopleScreen() {
  const router = useRouter();
  const scrollViewRef = useRef<ScrollView>(null);

  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [people, setPeople] = useState<Person[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  // Debounce ref for search
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  const fetchPeople = async (pageNum: number, query: string, append = false, isRefresh = false) => {
    if (loadingMore && append) return;

    if (pageNum === 1 && !append && !isRefresh) setLoading(true);
    if (isRefresh) setRefreshing(true);
    if (append) setLoadingMore(true);

    try {
      let results: any[] = [];
      if (query.trim()) {
        results = await searchPeople(query, pageNum);
      } else {
        results = await getPopularPeople(pageNum);
      }

      if (!results || results.length === 0) {
        setHasMore(false);
      } else {
        const mapped = results.map(mapTMDBPerson).filter((p): p is Person => p !== null);
        
        if (pageNum === 1) {
          setPeople(mapped);
        } else {
          setPeople(prev => [...prev, ...mapped]);
        }
        
        setHasMore(results.length >= 20);
      }
    } catch (err) {
      setHasMore(false);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  // Initial Fetch
  useEffect(() => {
    if (!isSearching || (isSearching && !searchQuery.trim())) {
      setPage(1);
      setHasMore(true);
      setPeople([]); // Clear results
      fetchPeople(1, '', false);
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [isSearching]);

  useFocusEffect(
    useCallback(() => {
      // Reset state when tab is focused
      setIsSearching(false);
      setSearchQuery('');
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
      // Background refresh
      fetchPeople(1, '', false, true);
    }, [])
  );

  // Handle Search Input Debouncing
  useEffect(() => {
    if (isSearching && searchQuery.trim()) {
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
      
      searchTimeout.current = setTimeout(() => {
        setPage(1);
        setHasMore(true);
        setPeople([]); // Clear for skeleton
        fetchPeople(1, searchQuery, false); 
        scrollViewRef.current?.scrollTo({ y: 0, animated: false });
      }, 600);
    }
    return () => {
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    };
  }, [searchQuery, isSearching]);

  const onRefresh = useCallback(() => {
    setPage(1);
    setHasMore(true);
    fetchPeople(1, isSearching ? searchQuery : '', false, true);
  }, [searchQuery, isSearching]);

  const loadMore = () => {
    if (loading || loadingMore || !hasMore || people.length === 0) return;
    
    // Lock immediately
    setLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    fetchPeople(nextPage, isSearching ? searchQuery : '', true);
  };

  const scrollY = useRef(new Animated.Value(0)).current;

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const renderPerson = ({ item }: { item: Person }) => {
    return (
    <TouchableOpacity 
      style={styles.personCard}
      activeOpacity={0.8}
      onPress={() => router.push(`/cast/${encodeURIComponent(item.id)}`)}
    >
      <Image 
        source={{ uri: item.profilePath }} 
        style={styles.profileImage}
      />
      <View style={styles.infoContainer}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.knownFor} numberOfLines={2}>{item.knownFor}</Text>
      </View>
    </TouchableOpacity>
  );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Animated Header */}
      <View style={styles.header}>
        <View style={styles.headerBg} />
        <View style={[styles.headerContent, isSearching && styles.headerSearching]}>
          {!isSearching ? (
            <>
              <Text style={styles.headerTitle}>Popular People</Text>
              <TouchableOpacity 
                style={styles.searchBtn} 
                onPress={() => setIsSearching(true)}
              >
                <Ionicons name="search-outline" size={24} color={Colors.text} />
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.searchContainer}>
              <Ionicons name="search-outline" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search actors & directors..."
                placeholderTextColor={Colors.textMuted}
                autoFocus
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              <TouchableOpacity 
                onPress={() => {
                  setIsSearching(false);
                  setSearchQuery('');
                  setPage(1);
                  setHasMore(true);
                  fetchPeople(1, '');
                }}
              >
                <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.container}
        contentContainerStyle={[styles.listContent, { paddingTop: 120, paddingBottom: 120 }]}
        onScroll={(e) => {
          const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
          const isNearBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 600;
          
          if (isNearBottom && !loadingMore && hasMore && !loading) {
            loadMore();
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
            progressViewOffset={100}
          />
        }
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {people.length === 0 && !loading && (
            <View style={styles.emptyContainer}>
              <Ionicons name="person-outline" size={60} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No people found matching "{searchQuery}"</Text>
            </View>
          )}

          {loading && people.length === 0 && <PeopleSkeleton />}

          {people.map((item, index) => (
            <TouchableOpacity 
              key={`person-${item.id}-${index}`}
              style={[styles.personCard, { width: (Dimensions.get('window').width - 48) / 2, marginBottom: 16 }]}
              activeOpacity={0.8}
              onPress={() => router.push(`/cast/${encodeURIComponent(item.id)}`)}
            >
              <Image source={{ uri: item.profilePath }} style={styles.profileImage} />
              <View style={styles.infoContainer}>
                <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.knownFor} numberOfLines={2}>{item.knownFor}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {loadingMore && (
          <View style={styles.footerLoader}>
            <ActivityIndicator color={Colors.primary} size="small" />
          </View>
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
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
    backgroundColor: '#030B17',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
    height: 60,
    zIndex: 1,
  },
  headerSearching: {
    paddingBottom: 10,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  searchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    height: 50,
    borderRadius: 12,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 16,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  personCard: {
    width: '48%',
    backgroundColor: Colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  profileImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
    backgroundColor: Colors.surface,
  },
  infoContainer: {
    padding: 12,
    gap: 4,
  },
  name: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  knownFor: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  footerLoader: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  endText: {
    color: Colors.textMuted,
    fontSize: 14,
    fontStyle: 'italic',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 100,
    gap: 15,
    paddingHorizontal: 40,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  loadMoreBtn: { 
    marginVertical: 10, 
    padding: 15, 
    width: width - 40,
    backgroundColor: 'rgba(255,255,255,0.05)', 
    borderRadius: 12, 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  loadMoreText: { color: Colors.primary, fontWeight: '700', fontSize: 16 }
});
