import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Image, TouchableOpacity,
  StatusBar, ActivityIndicator, Dimensions, Animated, ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../constants/colors';
import { supabase } from '../../lib/supabase';
import { fetchPlaylistPage, fetchAllPlaylistEpisodes } from '../../services/youtube';

const { width, height } = Dimensions.get('window');
const PAGE_SIZE = 100;

interface Episode {
  id: string; title: string; thumbnail: string;
  duration: string; episodeNumber: number;
}

export default function TvShowScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [show,          setShow]          = useState<any>(null);
  const [seasons,       setSeasons]       = useState<{ name: string; playlist_url: string }[]>([]);
  const [activeSeason,  setActiveSeason]  = useState(0);
  const [episodes,      setEpisodes]      = useState<Episode[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [epLoading,     setEpLoading]     = useState(false);
  const [loadingMore,   setLoadingMore]   = useState(false);
  const [hasMore,       setHasMore]       = useState(false);
  const [dbOffset,      setDbOffset]      = useState(0);
  const [movieDbId,     setMovieDbId]     = useState<number | null>(null);
  const [importing,     setImporting]     = useState(false);
  const [importCount,   setImportCount]   = useState(0);
  const [error,         setError]         = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { loadShow(); }, [id]);
  useEffect(() => {
    if (seasons.length > 0) loadSeason(activeSeason);
  }, [activeSeason, seasons]);

  // ── Load show metadata ──────────────────────────────────────────────────────
  const loadShow = async () => {
    setLoading(true);
    const { data } = await supabase.from('movies').select('*').eq('tmdb_id', parseInt(id)).maybeSingle();
    if (!data) { setError('Show not found.'); setLoading(false); return; }
    setShow(data);
    let s: { name: string; playlist_url: string }[] = [];
    if (Array.isArray(data.seasons) && data.seasons.length > 0)
      s = data.seasons.filter((x: any) => x.playlist_url);
    else if (data.playlist_url)
      s = [{ name: 'Season 1', playlist_url: data.playlist_url }];
    setSeasons(s);
    setLoading(false);
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  };

  // ── Load episodes page from Supabase ────────────────────────────────────────
  const loadFromDb = async (movieId: number, seasonIdx: number, offset: number, append: boolean) => {
    if (offset === 0) setEpLoading(true); else setLoadingMore(true);
    const { data } = await supabase
      .from('episodes')
      .select('youtube_id, title, thumbnail, duration, episode_number')
      .eq('movie_id', movieId).eq('season_index', seasonIdx)
      .order('episode_number', { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    const mapped: Episode[] = (data || []).map((e: any) => ({
      id: e.youtube_id, title: e.title,
      thumbnail: e.thumbnail || `https://img.youtube.com/vi/${e.youtube_id}/mqdefault.jpg`,
      duration: e.duration || '', episodeNumber: e.episode_number,
    }));
    setEpisodes(prev => append ? [...prev, ...mapped] : mapped);
    setDbOffset(offset + mapped.length);
    setHasMore(mapped.length === PAGE_SIZE);
    setEpLoading(false); setLoadingMore(false);
  };

  // ── Auto-import from YouTube → save to DB → show ────────────────────────────
  const autoImportAndShow = async (movieId: number, seasonIdx: number, playlistUrl: string) => {
    setImporting(true);
    setImportCount(0);
    setError(null);
    try {
      // Delete old episodes for this season first
      await supabase.from('episodes').delete()
        .eq('movie_id', movieId).eq('season_index', seasonIdx);

      const allEps = await fetchAllPlaylistEpisodes(playlistUrl, (count) => {
        setImportCount(count);
      });

      if (!allEps.length) { setError('No episodes found in this playlist.'); return; }

      // Save to DB in chunks of 100
      for (let i = 0; i < allEps.length; i += 100) {
        const chunk = allEps.slice(i, i + 100).map((ep, idx) => ({
          movie_id: movieId, season_index: seasonIdx,
          youtube_id: ep.id, title: ep.title,
          thumbnail: ep.thumbnail, duration: ep.duration,
          episode_number: i + idx + 1, // Number based on original order
        }));
        await supabase.from('episodes').upsert(chunk, { onConflict: 'movie_id,season_index,youtube_id' });
      }

      // Now load from DB
      setImporting(false);
      await loadFromDb(movieId, seasonIdx, 0, false);
    } catch (e: any) {
      setImporting(false);
      setError(e.message || 'Could not fetch playlist. Please try again.');
    }
  };

  // ── Main season load ─────────────────────────────────────────────────────────
  const loadSeason = async (seasonIdx: number) => {
    setError(null); setEpisodes([]); setDbOffset(0); setHasMore(false);
    setImporting(false); setImportCount(0);

    const { data: row } = await supabase.from('movies').select('id').eq('tmdb_id', parseInt(id)).maybeSingle();
    if (!row?.id) { setError('Show not found in database.'); return; }
    setMovieDbId(row.id);

    // Check if episodes exist in DB
    const { count } = await supabase
      .from('episodes').select('id', { count: 'exact', head: true })
      .eq('movie_id', row.id).eq('season_index', seasonIdx);

    if (count && count > 0) {
      // ✅ Already in DB — load from Supabase (fast!)
      await loadFromDb(row.id, seasonIdx, 0, false);
    } else {
      // 🔄 Not in DB — auto-fetch from YouTube and cache
      const playlistUrl = seasons[seasonIdx]?.playlist_url;
      if (playlistUrl) {
        await autoImportAndShow(row.id, seasonIdx, playlistUrl);
      } else {
        setError('No playlist URL set for this season.');
      }
    }
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore || !movieDbId) return;
    await loadFromDb(movieDbId, activeSeason, dbOffset, true);
  };

  const retryImport = async () => {
    if (!movieDbId) return;
    const playlistUrl = seasons[activeSeason]?.playlist_url;
    if (playlistUrl) await autoImportAndShow(movieDbId, activeSeason, playlistUrl);
  };

  // ── Loading screen ──────────────────────────────────────────────────────────
  if (loading) return (
    <View style={styles.center}>
      <StatusBar barStyle="light-content" />
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={styles.loadingText}>Loading show...</Text>
    </View>
  );

  if (!show) return (
    <View style={styles.center}>
      <Ionicons name="alert-circle-outline" size={52} color={Colors.textMuted} />
      <Text style={{ color: Colors.text, fontWeight: '700', marginTop: 12 }}>Show not found</Text>
      <TouchableOpacity style={styles.retryBtn} onPress={() => router.back()}>
        <Text style={styles.retryTxt}>Go Back</Text>
      </TouchableOpacity>
    </View>
  );

  const backdropUrl = show.backdrop_path
    ? `https://image.tmdb.org/t/p/original${show.backdrop_path}`
    : show.poster_path ? `https://image.tmdb.org/t/p/w780${show.poster_path}` : null;

  // ── Episode Card ────────────────────────────────────────────────────────────
  const EpisodeCard = ({ item }: { item: Episode }) => (
    <TouchableOpacity style={styles.epCard} activeOpacity={0.75} onPress={() => router.push(`/player/${item.id}`)}>
      <View style={styles.thumbWrap}>
        <Image source={{ uri: item.thumbnail }} style={styles.thumb} resizeMode="cover" />
        <View style={styles.playOvr}>
          <View style={styles.playCircle}><Ionicons name="play" size={18} color="#fff" /></View>
        </View>
        {item.duration ? <View style={styles.durBadge}><Text style={styles.durTxt}>{item.duration}</Text></View> : null}
      </View>
      <View style={styles.epInfo}>
        <Text style={styles.epNum}>S{activeSeason + 1} E{item.episodeNumber}</Text>
        <Text style={styles.epTitle} numberOfLines={2}>{item.title}</Text>
        <View style={styles.progressBg}><View style={[styles.progressFill, { width: '0%' }]} /></View>
      </View>
    </TouchableOpacity>
  );

  // ── Importing progress screen ────────────────────────────────────────────────
  const ImportingView = () => (
    <View style={styles.importBox}>
      <View style={styles.importIconWrap}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
      <Text style={styles.importTitle}>Loading Episodes</Text>
      <Text style={styles.importCount}>{importCount} episodes found</Text>
      <Text style={styles.importSub}>
        Fetching from YouTube playlist...{'\n'}This only happens once — next time it loads instantly!
      </Text>
      <View style={styles.importProgress}>
        <View style={[styles.importBar, { width: Math.min((importCount / 500) * 100, 98) + '%' }]} />
      </View>
    </View>
  );

  // ── List Header ─────────────────────────────────────────────────────────────
  const ListHeader = () => (
    <View>
      {/* Hero */}
      <View style={styles.hero}>
        {backdropUrl
          ? <Image source={{ uri: backdropUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
          : <View style={[StyleSheet.absoluteFillObject, { backgroundColor: Colors.card }]} />}
        <LinearGradient
          colors={['rgba(3,11,23,0.15)', 'rgba(3,11,23,0.6)', Colors.background]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFillObject}
        />
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}
        >
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={styles.heroContent}>
          <View style={styles.catTag}><Text style={styles.catTagTxt}>{show.sub_category?.toUpperCase()} · TV SERIES</Text></View>
          <Text style={styles.showTitle}>{show.title}</Text>
          <View style={styles.metaRow}>
            {show.release_year ? <Text style={styles.metaChip}>{show.release_year}</Text> : null}
            {seasons.length > 0 && <Text style={styles.metaChip}>{seasons.length} Season{seasons.length > 1 ? 's' : ''}</Text>}
            {episodes.length > 0 && <Text style={styles.metaChip}>{episodes.length}{hasMore ? '+' : ''} Episodes</Text>}
          </View>
          {show.description ? <Text style={styles.showDesc} numberOfLines={2}>{show.description}</Text> : null}
          {episodes.length > 0 && (
            <TouchableOpacity style={styles.playBtn} onPress={() => router.push(`/player/${episodes[0].id}`)}>
              <Ionicons name="play" size={18} color="#000" />
              <Text style={styles.playBtnTxt}>Play S{activeSeason + 1} E1</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Season tabs */}
      {seasons.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.seasonTabs} style={styles.seasonTabsWrap}>
          {seasons.map((s, i) => (
            <TouchableOpacity key={i}
              style={[styles.seasonTab, activeSeason === i && styles.seasonTabActive]}
              onPress={() => setActiveSeason(i)}>
              <Text style={[styles.seasonTabTxt, activeSeason === i && styles.seasonTabTxtActive]}>{s.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Episodes header */}
      <View style={styles.epHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={styles.epHeaderTitle}>{seasons[activeSeason]?.name || 'Episodes'}</Text>
          {episodes.length > 0 && !importing && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity 
                style={styles.actionBtn} 
                onPress={() => movieDbId && autoImportAndShow(movieDbId, activeSeason, seasons[activeSeason].playlist_url)}
              >
                <Ionicons name="refresh" size={18} color={Colors.primary} />
                <Text style={styles.actionBtnTxt}>Re-sync</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.actionBtn} 
                onPress={async () => {
                  if (!movieDbId) return;
                  setImporting(true);
                  const reversed = [...episodes].reverse().map((ep, idx) => ({
                    movie_id: movieDbId, season_index: activeSeason,
                    youtube_id: ep.id, title: ep.title,
                    thumbnail: ep.thumbnail, duration: ep.duration,
                    episode_number: idx + 1
                  }));
                  await supabase.from('episodes').delete().eq('movie_id', movieDbId).eq('season_index', activeSeason);
                  await supabase.from('episodes').insert(reversed);
                  setImporting(false);
                  loadSeason(activeSeason);
                }}
              >
                <Ionicons name="swap-vertical" size={18} color={Colors.primary} />
                <Text style={styles.actionBtnTxt}>Reverse</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        {epLoading
          ? <ActivityIndicator size="small" color={Colors.primary} />
          : episodes.length > 0
            ? <View style={styles.countBadge}><Text style={styles.countTxt}>{episodes.length}{hasMore ? '+' : ''} episodes</Text></View>
            : null}
      </View>

      {/* Importing progress */}
      {importing && <ImportingView />}

      {/* Error */}
      {error && !importing && (
        <View style={styles.errorBox}>
          <View style={styles.errorIconWrap}><Ionicons name="alert-circle-outline" size={40} color="#f87171" /></View>
          <Text style={styles.errorTitle}>Could Not Load Episodes</Text>
          <Text style={styles.errorTxt}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={retryImport}>
            <Ionicons name="refresh" size={16} color="#fff" />
            <Text style={styles.retryTxt}>Try Again</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* No playlist */}
      {!seasons.length && !error && (
        <View style={styles.errorBox}>
          <Ionicons name="tv-outline" size={40} color={Colors.textMuted} />
          <Text style={styles.errorTitle}>Coming Soon</Text>
          <Text style={styles.errorTxt}>Episodes for this show will be available shortly.</Text>
        </View>
      )}

      {/* Skeleton while loading from DB */}
      {epLoading && episodes.length === 0 && (
        <View style={{ padding: 16, gap: 16 }}>
          {[1, 2, 3, 4].map(i => (
            <View key={i} style={styles.skeleton}>
              <View style={styles.skThumb} />
              <View style={{ flex: 1, gap: 8 }}>
                <View style={[styles.skLine, { width: '30%' }]} />
                <View style={[styles.skLine, { width: '85%' }]} />
                <View style={[styles.skLine, { width: '60%' }]} />
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  // ── Load More Footer ────────────────────────────────────────────────────────
  const ListFooter = () => {
    if (!hasMore && !loadingMore) return null;
    return (
      <View style={styles.loadMoreWrap}>
        {loadingMore
          ? <View style={styles.loadMoreLoading}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.loadMoreTxt}>Loading more episodes...</Text>
            </View>
          : <TouchableOpacity style={styles.loadMoreBtn} onPress={loadMore}>
              <Ionicons name="chevron-down" size={18} color={Colors.primary} />
              <Text style={styles.loadMoreBtnTxt}>Load More Episodes</Text>
            </TouchableOpacity>}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Animated.FlatList
        data={episodes}
        keyExtractor={item => `${item.id}-${item.episodeNumber}`}
        renderItem={({ item }) => <EpisodeCard item={item} />}
        ListHeaderComponent={<ListHeader />}
        ListFooterComponent={<ListFooter />}
        ListEmptyComponent={!epLoading && !error && !importing && seasons.length > 0
          ? <View style={styles.errorBox}><Text style={styles.errorTxt}>No episodes found.</Text></View>
          : null}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        contentContainerStyle={{ paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
        style={{ opacity: fadeAnim }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600', marginTop: 8 },

  hero: { width, height: height * 0.5, position: 'relative' },
  backBtn: { position: 'absolute', top: 52, left: 16, zIndex: 10, width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  heroContent: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, gap: 10 },
  catTag: { backgroundColor: Colors.primary, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  catTagTxt: { color: '#fff', fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  showTitle: { color: '#fff', fontSize: 28, fontWeight: '900', lineHeight: 32 },
  metaRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  metaChip: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  showDesc: { color: Colors.textSecondary, fontSize: 13, lineHeight: 19 },
  playBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', alignSelf: 'flex-start', paddingHorizontal: 22, paddingVertical: 12, borderRadius: 8, marginTop: 4 },
  playBtnTxt: { color: '#000', fontWeight: '900', fontSize: 14 },

  seasonTabsWrap: { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  seasonTabs: { paddingHorizontal: 16, gap: 8, paddingVertical: 14 },
  seasonTab: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  seasonTabActive: { backgroundColor: 'rgba(31,128,224,0.15)', borderColor: Colors.primary },
  seasonTabTxt: { color: Colors.textMuted, fontWeight: '700', fontSize: 13 },
  seasonTabTxtActive: { color: Colors.primary },

  epHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 14 },
  epHeaderTitle: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  countBadge: { backgroundColor: 'rgba(31,128,224,0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  countTxt: { color: Colors.primary, fontSize: 12, fontWeight: '700' },

  // Import progress
  importBox: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 32, gap: 12 },
  importIconWrap: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(31,128,224,0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  importTitle: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  importCount: { color: Colors.primary, fontSize: 28, fontWeight: '900' },
  importSub: { color: Colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  importProgress: { width: '100%', height: 4, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden', marginTop: 4 },
  importBar: { height: '100%', backgroundColor: Colors.primary, borderRadius: 2 },

  epCard: { marginHorizontal: 16, marginBottom: 20, flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  thumbWrap: { width: 160, height: 96, borderRadius: 10, overflow: 'hidden', position: 'relative', flexShrink: 0 },
  thumb: { width: '100%', height: '100%', backgroundColor: Colors.card },
  playOvr: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
  playCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', justifyContent: 'center', alignItems: 'center' },
  durBadge: { position: 'absolute', bottom: 5, right: 6, backgroundColor: 'rgba(0,0,0,0.8)', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 },
  durTxt: { color: '#fff', fontSize: 10, fontWeight: '700' },
  epInfo: { flex: 1, gap: 4, paddingTop: 2 },
  epNum: { color: Colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  epTitle: { color: Colors.text, fontSize: 14, fontWeight: '700', lineHeight: 19 },
  progressBg: { height: 3, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 2, marginTop: 8 },
  progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 2 },

  skeleton: { flexDirection: 'row', gap: 14, marginHorizontal: 16 },
  skThumb: { width: 160, height: 96, borderRadius: 10, backgroundColor: Colors.card },
  skLine: { height: 12, borderRadius: 6, backgroundColor: Colors.card },

  errorBox: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 32, gap: 10 },
  errorIconWrap: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(248,113,113,0.1)', justifyContent: 'center', alignItems: 'center' },
  errorTitle: { color: Colors.text, fontSize: 17, fontWeight: '800' },
  errorTxt: { color: Colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  retryBtn: { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
  retryTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(31,128,224,0.1)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(31,128,224,0.2)' },
  actionBtnTxt: { color: Colors.primary, fontSize: 11, fontWeight: '800' },

  loadMoreWrap: { paddingVertical: 20, alignItems: 'center' },
  loadMoreBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(31,128,224,0.12)', borderWidth: 1, borderColor: 'rgba(31,128,224,0.3)', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  loadMoreBtnTxt: { color: Colors.primary, fontWeight: '700', fontSize: 14 },
  loadMoreLoading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  loadMoreTxt: { color: Colors.textMuted, fontSize: 13 },
});
