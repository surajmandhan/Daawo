import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../constants/colors';
import { getMoviesBySubCategory } from '../services/dbMovies';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  title: string;
  subCategory: string;
  isLarge?: boolean;
}

export default function DbMovieRow({ title, subCategory, isLarge = false }: Props) {
  const router = useRouter();
  const [allMovies, setAllMovies] = useState<any[]>([]);
  const [movies, setMovies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeOption, setActiveOption] = useState('Movies');
  const options = ['Movies', 'TV Shows'];

  useEffect(() => {
    getMoviesBySubCategory(subCategory).then(data => {
      setAllMovies(data);
      setLoading(false);
    });
  }, [subCategory]);

  useEffect(() => {
    const filtered = allMovies.filter(m => {
      if (activeOption === 'Movies') return m.category === 'Movies';
      return m.category === 'TV & Series';
    });
    setMovies(filtered);
  }, [activeOption, allMovies]);

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.rowTitle}>{title}</Text>
        <View style={styles.loadingRow}>
          <ActivityIndicator color={Colors.primary} size="small" />
        </View>
      </View>
    );
  }

  // Removed: if (movies.length === 0) return null;

  const handlePress = (m: any) => {
    if (m.category === 'TV & Series') {
      // Navigate to TV show episodes screen
      router.push(`/tv-show/${m.id}`);
    } else {
      // Navigate to movie detail screen
      router.push(`/movie/${m.id}?type=movie`);
    }
  };

  return (
    <View style={styles.container}>
      {/* Row Header */}
      <View style={styles.headerRow}>
        <Text style={styles.rowTitle}>{title}</Text>
        
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.toggleContainer}
        >
          <View style={styles.toggleWrapper}>
            {options.map((option) => {
              const isActive = activeOption === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.toggleOption, isActive && styles.activeToggleOption]}
                  onPress={() => setActiveOption(option)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.toggleText, isActive && styles.activeToggleText]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {movies.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          {movies.map(m => (
            <TouchableOpacity
              key={m.id}
              style={[styles.card, { width: isLarge ? 135 : 112 }]}
              activeOpacity={0.8}
              onPress={() => handlePress(m)}
            >
              {/* Poster */}
              <View style={[styles.posterWrap, { width: isLarge ? 135 : 112, height: isLarge ? 200 : 164 }]}>
                <Image
                  source={{ uri: m.poster || m.backdrop }}
                  style={[styles.poster, { width: isLarge ? 135 : 112, height: isLarge ? 200 : 164 }]}
                  resizeMode="cover"
                />
                {/* Play badge if movie has URL */}
                {m.youtubeUrl && m.category !== 'TV & Series' && (
                  <View style={styles.playBadge}>
                    <Ionicons name="play" size={8} color="#fff" />
                  </View>
                )}
                {/* Episodes badge for TV shows */}
                {m.category === 'TV & Series' && (
                  <View style={styles.tvOverlay}>
                    <Ionicons name="play-circle" size={28} color="rgba(255,255,255,0.9)" />
                  </View>
                )}
              </View>
              <Text style={styles.movieTitle} numberOfLines={2}>{m.title}</Text>
              {m.year ? <Text style={styles.yearText}>{m.year}</Text> : null}
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.emptyContainer}>
          <View style={[styles.emptyCard, { width: isLarge ? 135 : 112, height: isLarge ? 200 : 164 }]}>
            <Ionicons name="film-outline" size={24} color={Colors.textMuted} />
            <Text style={styles.emptyText}>Coming Soon</Text>
          </View>
          <TouchableOpacity 
            style={styles.refreshBtn} 
            onPress={() => {
              setLoading(true);
              getMoviesBySubCategory(subCategory).then(data => {
                setMovies(data);
                setLoading(false);
              });
            }}
          >
            <Ionicons name="refresh-outline" size={18} color={Colors.primary} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 32 },
  headerRow: {
    flexDirection: 'column',
    marginBottom: 12,
  },
  rowTitle: { 
    color: Colors.text, 
    fontSize: 20, 
    fontWeight: '700', 
    marginLeft: 16, 
    marginBottom: 10 
  },
  toggleContainer: {
    paddingHorizontal: 16,
  },
  toggleWrapper: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 30,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  toggleOption: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 30,
  },
  activeToggleOption: {
    backgroundColor: Colors.primary,
  },
  toggleText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  activeToggleText: {
    color: '#FFFFFF',
  },
  loadingRow: { paddingHorizontal: 16, paddingVertical: 12 },
  scroll: { paddingHorizontal: 16, gap: 10, paddingBottom: 4 },
  card: { width: 112, gap: 6 },
  posterWrap: { position: 'relative', width: 112, height: 164, borderRadius: 12, overflow: 'hidden' },
  poster: { width: 112, height: 164, backgroundColor: Colors.card },
  playBadge: {
    position: 'absolute', top: 6, right: 6,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  tvOverlay: {
    position: 'absolute', inset: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center', alignItems: 'center',
  },
  movieTitle: { color: Colors.textSecondary, fontSize: 11, fontWeight: '600', lineHeight: 15 },
  yearText: { color: Colors.textMuted, fontSize: 10 },
  emptyContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 16, 
    gap: 12 
  },
  emptyCard: { 
    width: 112, 
    height: 164, 
    borderRadius: 12, 
    backgroundColor: 'rgba(255,255,255,0.03)', 
    borderWidth: 1, 
    borderColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center', 
    alignItems: 'center',
    gap: 8
  },
  emptyText: { 
    color: Colors.textMuted, 
    fontSize: 10, 
    fontWeight: '700', 
    letterSpacing: 0.5 
  },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(31,128,224,0.1)',
    justifyContent: 'center',
    alignItems: 'center'
  }
});
