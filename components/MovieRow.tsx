import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import MovieCard from './MovieCard';
import { Movie } from '../constants/types';
import { Colors } from '../constants/colors';

interface MovieRowProps {
  title: string;
  movies: Movie[];
  onMoviePress?: (movie: Movie) => void;
  showRank?: boolean;
  isLarge?: boolean;
  showProgress?: boolean;
  options?: string[];
  activeOption?: string;
  onOptionChange?: (option: string) => void;
}

export default function MovieRow({
  title,
  movies,
  onMoviePress,
  showRank = false,
  isLarge = false,
  showProgress = false,
  options,
  activeOption,
  onOptionChange,
}: MovieRowProps) {
  if (movies.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
        {options && options.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.toggleContainer}>
            <View style={styles.toggleWrapper}>
              {options.map((option) => {
                const isActive = activeOption === option;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[styles.toggleOption, isActive && styles.activeToggleOption]}
                    onPress={() => onOptionChange?.(option)}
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
        )}
      </View>
      <FlatList
        data={movies}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <MovieCard
            movie={item}
            onPress={() => onMoviePress?.(item)}
            showRank={showRank}
            rank={showRank ? index + 1 : undefined}
            isLarge={isLarge}
            showProgress={showProgress}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 32,
  },
  headerRow: {
    flexDirection: 'column',
    marginBottom: 12,
  },
  title: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 16,
    marginBottom: 10,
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
  listContent: {
    paddingLeft: 16,
    paddingRight: 8,
  },
});
