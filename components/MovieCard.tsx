import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Colors } from '../constants/colors';
import { Movie } from '../constants/types';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.3;
const CARD_HEIGHT = CARD_WIDTH * 1.5;

interface MovieCardProps {
  movie: Movie;
  onPress?: () => void;
  showRank?: boolean;
  rank?: number;
  isLarge?: boolean;
  showProgress?: boolean;
}

export default function MovieCard({
  movie,
  onPress,
  showRank,
  rank,
  isLarge = false,
  showProgress = false,
}: MovieCardProps) {
  const cardWidth = isLarge ? CARD_WIDTH * 1.2 : CARD_WIDTH;
  const cardHeight = isLarge ? CARD_HEIGHT * 1.1 : CARD_HEIGHT;

  return (
    <TouchableOpacity
      style={[styles.container, { width: cardWidth }]}
      onPress={() => {
        console.log('MovieCard pressed:', movie.title, movie.id);
        onPress?.();
      }}
      activeOpacity={0.85}
    >

      <View style={styles.cardWrapper}>
        {showRank && rank !== undefined && (
          <View style={styles.rankContainer}>
            <Text style={styles.rankText}>{rank}</Text>
          </View>
        )}
        <View
          style={[
            styles.imageContainer,
            { width: showRank ? cardWidth * 0.75 : cardWidth, height: cardHeight },
            showRank && styles.imageOffset,
          ]}
        >
          <Image
            source={{ uri: movie.poster }}
            style={styles.poster}
            resizeMode="cover"
          />
          {movie.isNew && (
            <View style={styles.newBadge}>
              <Text style={styles.newBadgeText}>NEW</Text>
            </View>
          )}
          {showProgress && movie.progress !== undefined && (
            <View style={styles.progressContainer}>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressBar,
                    { width: `${movie.progress * 100}%` },
                  ]}
                />
              </View>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    marginRight: 8,
  },
  cardWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  rankContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 36,
  },
  rankText: {
    color: Colors.text,
    fontSize: 72,
    fontWeight: '900',
    fontStyle: 'italic',
    textShadowColor: Colors.primary,
    textShadowOffset: { width: -2, height: 0 },
    textShadowRadius: 1,
    opacity: 0.9,
  },
  imageContainer: {
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: Colors.card,
  },
  imageOffset: {
    marginLeft: -10,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  newBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
  },
  newBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  progressContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 0,
  },
  progressTrack: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  progressBar: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderBottomLeftRadius: 8,
  },
});
