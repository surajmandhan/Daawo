import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Image, StatusBar, ActivityIndicator, Alert, Animated, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Colors } from '../../constants/colors';
import { getWatchlist, removeFromWatchlist, WatchlistItem } from '../../services/watchlist';

export default function MyListScreen() {
  const router = useRouter();
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const scrollY = React.useRef(new Animated.Value(0)).current;

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  useFocusEffect(
    React.useCallback(() => {
      loadWatchlist();
    }, [])
  );

  const loadWatchlist = async () => {
    setLoading(true);
    const list = await getWatchlist();
    setWatchlist(list);
    setLoading(false);
  };

  const handleRemove = async (id: string, title: string) => {
    if (!id) return;
    
    console.log('Removing item:', id);
    
    // Optimistic Update: Update UI immediately
    setWatchlist((prev) => prev.filter((item) => String(item.id) !== String(id)));
    
    // Background Update: Update storage
    const success = await removeFromWatchlist(id);
    if (!success) {
      // If it failed, reload from storage
      loadWatchlist();
    }
  };

  const renderItem = ({ item }: { item: WatchlistItem }) => (
    <View style={styles.card}>
      <TouchableOpacity 
        style={styles.cardMainContent} 
        onPress={() => router.push(`/movie/${item.id}?type=${item.mediaType}`)}
        activeOpacity={0.8}
      >
        {item.poster ? (
          <Image
            source={{ uri: item.poster }}
            style={styles.poster}
          />
        ) : (
          <View style={[styles.poster, styles.posterPlaceholder]}>
            <Ionicons name="film-outline" size={28} color={Colors.textMuted} />
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.cardType}>{item.mediaType === 'movie' ? 'Movie' : 'TV Show'}</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity 
        style={styles.removeBtn} 
        onPress={(e) => {
          console.log('Trash icon clicked');
          handleRemove(item.id.toString(), item.title);
        }}
        activeOpacity={0.5}
      >
        <Ionicons name="trash-outline" size={24} color="#ff4444" />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Animated Header */}
      <View style={styles.header}>
        <Animated.View
          style={[
            styles.headerBg,
            { opacity: headerOpacity },
          ]}
        />
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Watchlist</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : watchlist.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="bookmark-outline" size={64} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Your list is empty</Text>
          <Text style={styles.emptySubtitle}>Add movies you want to watch later</Text>
          <TouchableOpacity style={styles.browseBtn} onPress={() => router.replace('/(tabs)')}>
            <Text style={styles.browseBtnText}>Browse Movies</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Animated.FlatList
          data={watchlist}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingTop: 110, paddingBottom: 100, gap: 12 }}
          showsVerticalScrollIndicator={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
        />
      )}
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
    paddingTop: 56,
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
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  emptyTitle: { color: Colors.text, fontSize: 20, fontWeight: '700' },
  emptySubtitle: { color: Colors.textSecondary, fontSize: 14, textAlign: 'center' },
  browseBtn: { backgroundColor: Colors.primary, paddingHorizontal: 28, paddingVertical: 12, borderRadius: 24, marginTop: 8 },
  browseBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  card: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border },
  poster: { width: 80, height: 120 },
  posterPlaceholder: { backgroundColor: Colors.border, justifyContent: 'center', alignItems: 'center' },
  cardInfo: { flex: 1, padding: 12, justifyContent: 'center', gap: 8 },
  cardTitle: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  cardType: { color: Colors.textMuted, fontSize: 12, fontWeight: '600' },
  cardMainContent: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  removeBtn: { 
    justifyContent: 'center', 
    paddingHorizontal: 20, 
    zIndex: 999,
    backgroundColor: 'rgba(255, 68, 68, 0.05)',
  },
});
