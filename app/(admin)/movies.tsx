import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Image,
  TextInput, ActivityIndicator, Alert, StatusBar, ScrollView, RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { supabase } from '../../lib/supabase';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w92';

export default function AdminMovies() {
  const router = useRouter();
  const [movies, setMovies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string | null>(null);

  const fetchMovies = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('movies')
      .select('id, tmdb_id, title, poster_path, category, sub_category, release_year, youtube_url, playlist_url')
      .order('created_at', { ascending: false });
    setMovies(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchMovies(); }, []);

  const handleDelete = (item: any) => {
    Alert.alert(
      'Delete Content',
      `"${item.title}" ko permanently delete karna chahte ho?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            await supabase.from('movies').delete().eq('id', item.id);
            fetchMovies();
          },
        },
      ]
    );
  };

  const filtered = movies.filter(m => {
    const q = search.toLowerCase();
    const matchSearch = !q || m.title?.toLowerCase().includes(q);
    const matchCat = !filterCat || m.category === filterCat;
    return matchSearch && matchCat;
  });

  const isTV = (cat: string) => cat === 'TV & Series';

  const renderRow = ({ item, index }: { item: any; index: number }) => (
    <View style={[styles.card, index % 2 === 0 ? styles.cardEven : styles.cardOdd]}>
      {/* Poster */}
      <View style={styles.posterWrap}>
        {item.poster_path
          ? <Image source={{ uri: `${TMDB_IMG}${item.poster_path}` }} style={styles.poster} />
          : (
            <View style={styles.posterPlaceholder}>
              <Ionicons name={isTV(item.category) ? 'tv-outline' : 'film-outline'} size={18} color={Colors.textMuted} />
            </View>
          )
        }
        {/* TV vs Movie badge */}
        <View style={[styles.typeBadge, { backgroundColor: isTV(item.category) ? 'rgba(168,85,247,0.85)' : 'rgba(31,128,224,0.85)' }]}>
          <Ionicons name={isTV(item.category) ? 'tv' : 'film'} size={9} color="#fff" />
        </View>
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
        <View style={styles.metaRow}>
          {item.release_year
            ? <Text style={styles.year}>{item.release_year}</Text>
            : null
          }
          <View style={[styles.chip, { backgroundColor: isTV(item.category) ? 'rgba(168,85,247,0.12)' : 'rgba(31,128,224,0.1)' }]}>
            <Text style={[styles.chipTxt, { color: isTV(item.category) ? '#c084fc' : Colors.primary }]}>
              {item.sub_category || item.category}
            </Text>
          </View>
        </View>
        {/* URL status */}
        <View style={styles.urlRow}>
          {item.youtube_url || item.playlist_url ? (
            <View style={styles.urlBadgeOk}>
              <Ionicons name="checkmark-circle" size={11} color="#4ade80" />
              <Text style={styles.urlBadgeOkTxt}>URL Set</Text>
            </View>
          ) : (
            <View style={styles.urlBadgeNo}>
              <Ionicons name="alert-circle-outline" size={11} color="#f87171" />
              <Text style={styles.urlBadgeNoTxt}>No URL</Text>
            </View>
          )}
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => router.push(`/(admin)/edit/${item.id}`)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="create-outline" size={17} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.delBtn}
          onPress={() => handleDelete(item)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="trash-outline" size={17} color="#f87171" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerSub}>ADMIN</Text>
          <Text style={styles.headerTitle}>Content Manager</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/(admin)/edit/new')}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addBtnTxt}>Add New</Text>
        </TouchableOpacity>
      </View>

      {/* ── Search ── */}
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search content..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* ── Filter Tabs ── */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {[
          { key: null,           label: 'All',         icon: 'apps-outline' as const },
          { key: 'Movies',       label: 'Movies',      icon: 'film-outline' as const },
          { key: 'TV & Series',  label: 'TV Series',   icon: 'tv-outline' as const },
        ].map(f => (
          <TouchableOpacity
            key={f.key ?? 'all'}
            style={[styles.filterTab, filterCat === f.key && styles.filterTabActive]}
            onPress={() => setFilterCat(f.key)}
          >
            <Ionicons
              name={f.icon}
              size={13}
              color={filterCat === f.key ? Colors.primary : Colors.textMuted}
            />
            <Text style={[styles.filterTxt, filterCat === f.key && styles.filterTxtActive]}>
              {f.label}
              {' '}
              <Text style={styles.filterCount}>
                ({f.key === null ? movies.length : movies.filter(m => m.category === f.key).length})
              </Text>
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ── List ── */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingTxt}>Loading content...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={i => i.id.toString()}
          renderItem={renderRow}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={fetchMovies}
              tintColor={Colors.primary}
              colors={[Colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="film-outline" size={36} color={Colors.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No Content Yet</Text>
              <Text style={styles.emptyTxt}>Add your first movie or TV show</Text>
              <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/(admin)/edit/new')}>
                <Ionicons name="add" size={18} color="#fff" />
                <Text style={styles.addBtnTxt}>Add First Content</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingTop: 60 },
  loadingTxt: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },

  // Header
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 56, paddingBottom: 14,
  },
  headerSub: { color: Colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  headerTitle: { color: Colors.text, fontSize: 22, fontWeight: '900' },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: Colors.primary, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12,
  },
  addBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 13 },

  // Search
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.card, marginHorizontal: 16, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 11,
    borderWidth: 1, borderColor: Colors.border, marginBottom: 10,
  },
  searchInput: { flex: 1, color: Colors.text, fontSize: 14 },

  // Filters
  filterRow: { paddingHorizontal: 16, gap: 8, marginBottom: 12 },
  filterTab: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 12, backgroundColor: Colors.card,
    borderWidth: 1, borderColor: Colors.border,
  },
  filterTabActive: { backgroundColor: 'rgba(31,128,224,0.12)', borderColor: Colors.primary },
  filterTxt: { color: Colors.textMuted, fontWeight: '700', fontSize: 12 },
  filterTxtActive: { color: Colors.primary },
  filterCount: { color: Colors.textMuted, fontWeight: '600', fontSize: 11 },

  // List
  listContent: { paddingHorizontal: 16, paddingBottom: 100, gap: 2 },

  // Card
  card: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: 4,
    gap: 12,
    borderRadius: 0,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  cardEven: { backgroundColor: Colors.background },
  cardOdd: { backgroundColor: 'rgba(255,255,255,0.018)' },

  // Poster
  posterWrap: { position: 'relative', width: 44, height: 64, borderRadius: 8, overflow: 'hidden' },
  poster: { width: 44, height: 64, borderRadius: 8 },
  posterPlaceholder: {
    width: 44, height: 64, borderRadius: 8,
    backgroundColor: Colors.card,
    justifyContent: 'center', alignItems: 'center',
  },
  typeBadge: {
    position: 'absolute', top: 3, right: 3,
    width: 16, height: 16, borderRadius: 4,
    justifyContent: 'center', alignItems: 'center',
  },

  // Info
  info: { flex: 1, gap: 4 },
  title: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  year: { color: Colors.textMuted, fontSize: 11 },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  chipTxt: { fontSize: 10, fontWeight: '800' },
  urlRow: { flexDirection: 'row' },
  urlBadgeOk: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: 'rgba(74,222,128,0.1)',
    paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5,
  },
  urlBadgeOkTxt: { color: '#4ade80', fontSize: 10, fontWeight: '700' },
  urlBadgeNo: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: 'rgba(248,113,113,0.1)',
    paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5,
  },
  urlBadgeNoTxt: { color: '#f87171', fontSize: 10, fontWeight: '700' },

  // Actions
  actions: { gap: 8 },
  editBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  delBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: 'rgba(239,68,68,0.1)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)',
  },

  // Empty
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyIconWrap: {
    width: 72, height: 72, borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 4,
  },
  emptyTitle: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  emptyTxt: { color: Colors.textMuted, fontSize: 14 },
});
