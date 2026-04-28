import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  ImageBackground,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Movie } from '../constants/types';
import { Colors } from '../constants/colors';

const { width, height } = Dimensions.get('window');
const BANNER_HEIGHT = height * 0.55;

interface HeroBannerProps {
  movie: Movie;
  onPlay?: () => void;
  onInfo?: () => void;
}

export default function HeroBanner({ movie, onPlay, onInfo }: HeroBannerProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <ImageBackground
        source={{ uri: movie.backdrop }}
        style={styles.backdrop}
        resizeMode="cover"
      >
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.85)', '#000000']}
          style={styles.gradient}
        >
          <Animated.View
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {movie.isNew && (
              <View style={styles.newBadge}>
                <Text style={styles.newBadgeText}>NEW</Text>
              </View>
            )}
            <Text style={styles.title}>{movie.title}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.matchText}>{movie.match}% Match</Text>
              <Text style={styles.metaText}>{movie.year}</Text>
              <View style={styles.ratingBadge}>
                <Text style={styles.ratingText}>{movie.maturityRating}</Text>
              </View>
              <Text style={styles.metaText}>{movie.duration}</Text>
            </View>
            <View style={styles.genreRow}>
              {movie.genre.map((g, i) => (
                <React.Fragment key={g}>
                  {i > 0 && <Text style={styles.genreDot}>•</Text>}
                  <Text style={styles.genreText}>{g}</Text>
                </React.Fragment>
              ))}
            </View>
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.playButton}
                onPress={onPlay}
                activeOpacity={0.8}
              >
                <Ionicons name="play" size={22} color="#000" />
                <Text style={styles.playText}>Trailer</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.infoButton}
                onPress={onInfo}
                activeOpacity={0.8}
              >
                <Ionicons name="information-circle-outline" size={22} color="#fff" />
                <Text style={styles.infoText}>Info</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: BANNER_HEIGHT,
    width: '100%',
  },
  backdrop: {
    width: '100%',
    height: '100%',
  },
  gradient: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  content: {
    gap: 8,
  },
  newBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 3,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  newBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: Colors.text,
    fontSize: 32,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  matchText: {
    color: Colors.success,
    fontSize: 14,
    fontWeight: '700',
  },
  metaText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  ratingBadge: {
    borderWidth: 1,
    borderColor: Colors.textMuted,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 3,
  },
  ratingText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  genreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  genreText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  genreDot: {
    color: Colors.textMuted,
    fontSize: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 6,
    gap: 6,
    flex: 1,
    justifyContent: 'center',
  },
  playText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
  infoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(109,109,110,0.7)',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 6,
    gap: 6,
    flex: 1,
    justifyContent: 'center',
  },
  infoText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
