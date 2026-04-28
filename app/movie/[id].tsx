import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image, TouchableOpacity,
  Dimensions, StatusBar, Animated, Alert, ActivityIndicator,
  Modal, TouchableWithoutFeedback, RefreshControl
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Skeleton from '../../components/Skeleton';
import { Colors } from '../../constants/colors';
import { 
  getMovieDetails, getSimilarMovies, getMovieCredits, 
  getMovieVideos, getMovieImages, getImageUrl 
} from '../../services/tmdb';
import { addToWatchlist, removeFromWatchlist, isInWatchlist as checkWatchlist } from '../../services/watchlist';
import { supabase } from '../../lib/supabase';

const { width, height } = Dimensions.get('window');
const BACKDROP_H = height * 0.6;

const AdPlaceholder = ({ text }: { text: string }) => (
  <View style={styles.adContainer}>
    <Text style={styles.adText}>{text}</Text>
  </View>
);


const DetailSkeleton = () => {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>
      <Skeleton width="100%" height={BACKDROP_H} borderRadius={0} />
    <View style={{ padding: 16, gap: 12, marginTop: -40 }}>
      <Skeleton width="80%" height={32} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Skeleton width={80} height={20} />
        <Skeleton width={60} height={20} />
        <Skeleton width={40} height={20} />
      </View>
      <View style={{ gap: 8, marginVertical: 10 }}>
        <Skeleton width="100%" height={50} />
        <Skeleton width="100%" height={50} />
      </View>
      <View style={{ gap: 6 }}>
        <Skeleton width="100%" height={16} />
        <Skeleton width="100%" height={16} />
        <Skeleton width="100%" height={16} />
        <Skeleton width="60%" height={16} />
      </View>
    </View>
  </View>
  );
};

export default function MovieDetailScreen() {
  const { id, type } = useLocalSearchParams<{ id: string, type?: string }>();
  const mediaType = type || 'movie';
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [movie, setMovie] = useState<any>(null);
  const [similar, setSimilar] = useState<any[]>([]);
  const [cast, setCast] = useState<any[]>([]);
  const [trailerId, setTrailerId] = useState<string | null>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [images, setImages] = useState<{ backdrops: any[], posters: any[] }>({ backdrops: [], posters: [] });
  const [activeMediaTab, setActiveMediaTab] = useState<'Videos' | 'Backdrops' | 'Posters'>('Videos');
  const [dbMovieUrl, setDbMovieUrl] = useState<string | null>(null);
  const [dbTrailerUrl, setDbTrailerUrl] = useState<string | null>(null);
  const [imageViewerUrl, setImageViewerUrl] = useState<string | null>(null);

  const checkStatus = async () => {
    if (id) {
      const status = await checkWatchlist(id);
      setIsInWatchlist(status);
      
      const { data, error } = await supabase
        .from('movies')
        .select('youtube_url, trailer_url')
        .eq('tmdb_id', parseInt(id))
        .maybeSingle();

      if (!error && data) {
        setDbMovieUrl(data.youtube_url || null);
        setDbTrailerUrl(data.trailer_url || null);
        return { movieUrl: data.youtube_url, trailerUrl: data.trailer_url };
      } else {
        setDbMovieUrl(null);
        setDbTrailerUrl(null);
        return { movieUrl: null, trailerUrl: null };
      }
    }
    return { movieUrl: null, trailerUrl: null };
  };

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    
    try {
      const dbLinks = await checkStatus();
      const tmdbData = await getMovieDetails(id, mediaType);

      
      if (tmdbData) {
        setMovie(tmdbData);
        
        const [similarData, creditsData, videosData, imagesData] = await Promise.all([
          getSimilarMovies(id, mediaType),
          getMovieCredits(id, mediaType),
          getMovieVideos(id, mediaType),
          getMovieImages(id, mediaType)
        ]);
        
        setSimilar(similarData.slice(0, 9));
        setCast(creditsData.slice(0, 10));
        setVideos(videosData.slice(0, 10));
        setImages({
          backdrops: imagesData?.backdrops?.slice(0, 10) || [],
          posters: imagesData?.posters?.slice(0, 10) || []
        });
        
        if (dbLinks.trailerUrl) {
          // Extract YouTube ID from DB trailer URL
          const videoId = dbLinks.trailerUrl.includes('v=') 
            ? dbLinks.trailerUrl.split('v=')[1].split('&')[0] 
            : dbLinks.trailerUrl.split('/').pop();
          setTrailerId(videoId || null);
        } else {
          const trailer = videosData.find((v: any) => v.site === 'YouTube' && v.type === 'Trailer') 
                       || videosData.find((v: any) => v.site === 'YouTube');
                       
          if (trailer) {
            setTrailerId(trailer.key);
          } else {
            setTrailerId(null);
          }
        }
      }
      
      setLoading(false);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
      ]).start();
      
      setRefreshing(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (id) fetchData();
  }, [id]);

  const handlePlay = () => {
    if (dbMovieUrl) {
      // If it's a youtube URL, we can use the same player pattern
      const videoId = dbMovieUrl.includes('v=') 
        ? dbMovieUrl.split('v=')[1].split('&')[0] 
        : dbMovieUrl.split('/').pop();
      
      router.push(`/player/${videoId}`);
    } else {
      Alert.alert(
        "Movie Not Available",
        "This full movie has not been added to our library yet. You can still watch the trailer below!",
        [{ text: "OK", style: "default" }]
      );
    }
  };

  const toggleWatchlist = async () => {
    if (!movie) return;

    const previousStatus = isInWatchlist;
    
    // 1. Update UI Optimistically
    setIsInWatchlist(!previousStatus);

    if (previousStatus) {
      // Remove in background
      const success = await removeFromWatchlist(id);
      if (!success) {
        setIsInWatchlist(true); // Rollback if failed
        Alert.alert("Error", "Could not remove from watchlist.");
      }
    } else {
      // Add in background
      const success = await addToWatchlist({
        id,
        title: movie.title || movie.name,
        poster: getImageUrl(movie.poster_path) || '',
        mediaType,
        addedAt: Date.now()
      });
      if (!success) {
        setIsInWatchlist(false); // Rollback if failed
        Alert.alert("Error", "Could not add to watchlist.");
      }
    }
  };


  if (loading || !movie) {
    return <DetailSkeleton />;
  }

  const title = movie.title;
  const backdrop = getImageUrl(movie.backdrop_path, 'original');
  const poster = getImageUrl(movie.poster_path);
  const year = movie.release_date ? movie.release_date.substring(0, 4) : '';
  const duration = movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : '';
  const synopsis = movie.overview;
  const genres = movie.genres?.map((g: any) => g.name);
  const matchPercent = Math.round((movie.vote_average || 0) * 10);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      {/* Back Button */}
      <TouchableOpacity style={styles.backBtn} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
        <Ionicons name="arrow-back" size={24} color={Colors.text} />
      </TouchableOpacity>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        bounces={true}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchData(true)}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        {/* Backdrop */}
        <View style={styles.backdropWrap}>
          <Image source={{ uri: backdrop || poster }} style={styles.backdrop} resizeMode="cover" />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.6)', '#000']} style={styles.gradient} />
        </View>

        <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          {/* Title & Meta */}
          <Text style={styles.title}>{title}</Text>
          <View style={styles.metaRow}>
            {matchPercent > 0 && <Text style={styles.matchText}>{matchPercent}% Match</Text>}
            <Text style={styles.metaText}>{year}</Text>
            <View style={styles.ratingBadge}><Text style={styles.ratingBadgeText}>13+</Text></View>
            <Text style={styles.metaText}>{duration}</Text>
            <View style={styles.hdBadge}><Text style={styles.hdText}>HD</Text></View>
          </View>

          {/* Action Buttons */}
          <View style={[styles.mainActions, { zIndex: 10 }]}>
            <TouchableOpacity 
              style={[styles.trailerBtn, !trailerId && { opacity: 0.5 }]} 
              activeOpacity={0.8}
              disabled={!trailerId}
              onPress={() => {
                if (trailerId) {
                  router.push(`/player/${trailerId}`);
                }
              }}
            >
              <Ionicons name="play-circle-outline" size={22} color={Colors.text} />
              <Text style={styles.trailerText}>
                {trailerId ? "Trailer" : "Trailer Unavailable"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.playBtn, !dbMovieUrl && { opacity: 0.8 }]} 
              activeOpacity={0.8}
              onPress={handlePlay}
            >
              <Ionicons 
                name={dbMovieUrl ? "play" : "lock-closed"} 
                size={20} 
                color="#000" 
              />
              <Text style={styles.playText}>
                {dbMovieUrl ? "Watch Full Movie" : "Not Available"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Synopsis */}
          <Text style={styles.synopsis}>{synopsis}</Text>

          {/* Genre */}
          {genres && (
            <Text style={styles.genreText}>
              {genres.map((g: string, i: number) => (
                <Text key={g}>{i > 0 ? ' • ' : ''}<Text style={styles.genreHighlight}>{g}</Text></Text>
              ))}
            </Text>
          )}

          {/* Ad Placeholder 1 */}
          <AdPlaceholder text="Advertisement - Banner Ad 1" />

          {/* Bottom Action Row */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionItem} onPress={toggleWatchlist}>
              <Ionicons 
                name={isInWatchlist ? "checkmark" : "add"} 
                size={28} 
                color={isInWatchlist ? Colors.primary : Colors.textSecondary} 
              />
              <Text style={[styles.actionLabel, isInWatchlist && { color: Colors.primary }]}>
                {isInWatchlist ? 'Added' : 'My List'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Media Section */}
          <View style={styles.mediaSection}>
            <Text style={styles.sectionTitle}>Media</Text>
            
            {/* Tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mediaTabs}>
              {['Videos', 'Backdrops', 'Posters'].map(tab => {
                const count = tab === 'Videos' ? videos.length : (tab === 'Backdrops' ? images.backdrops.length : images.posters.length);
                if (count === 0) return null;
                
                return (
                  <TouchableOpacity 
                    key={tab} 
                    style={[styles.mediaTab, activeMediaTab === tab && styles.mediaTabActive]}
                    onPress={() => setActiveMediaTab(tab as any)}
                  >
                    <Text style={[styles.mediaTabText, activeMediaTab === tab && styles.mediaTabTextActive]}>
                      {tab} <Text style={styles.mediaTabCount}>{count}</Text>
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Media Content */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mediaScroll}>
              {activeMediaTab === 'Videos' && videos.map(v => (
                <TouchableOpacity 
                  key={v.id} 
                  style={styles.mediaVideoItem}
                  onPress={() => router.push(`/player/${v.key}`)}
                  activeOpacity={0.8}
                >
                  <Image source={{ uri: `https://img.youtube.com/vi/${v.key}/hqdefault.jpg` }} style={styles.mediaBackdrop} />
                  <View style={styles.playIconOverlay}>
                    <Ionicons name="play-circle" size={40} color="#fff" />
                  </View>
                </TouchableOpacity>
              ))}
              
              {activeMediaTab === 'Backdrops' && images.backdrops.map((b, i) => (
                <TouchableOpacity key={i} activeOpacity={0.8} onPress={() => setImageViewerUrl(getImageUrl(b.file_path, 'original'))}>
                  <Image source={{ uri: getImageUrl(b.file_path, 'w500') }} style={styles.mediaBackdrop} />
                </TouchableOpacity>
              ))}

              {activeMediaTab === 'Posters' && images.posters.map((p, i) => (
                <TouchableOpacity key={i} activeOpacity={0.8} onPress={() => setImageViewerUrl(getImageUrl(p.file_path, 'original'))}>
                  <Image source={{ uri: getImageUrl(p.file_path, 'w500') }} style={styles.mediaPoster} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Cast */}
          {cast.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Cast</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.castRow}>
                {cast.map((c) => (
                  <TouchableOpacity 
                    key={c.id || c.name} 
                    style={styles.castItem} 
                    onPress={() => router.push(`/cast/${encodeURIComponent(c.id.toString())}`)}
                    activeOpacity={0.8}
                  >
                    <Image source={{ uri: c.avatar || getImageUrl(c.profile_path) || 'https://ui-avatars.com/api/?name=' + c.name }} style={styles.castAvatar} />
                    <Text style={styles.castName} numberOfLines={1}>{c.name}</Text>
                    <Text style={styles.castChar} numberOfLines={1}>{c.character}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}

          {/* Ad Placeholder 2 */}
          <AdPlaceholder text="Advertisement - Native Ad 2" />

          {/* More Like This */}
          {similar.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>More Like This</Text>
              <View style={styles.similarGrid}>
                {similar.map((m) => (
                  <TouchableOpacity key={m.id} style={styles.similarItem} onPress={() => router.push(`/movie/${m.id}?type=${mediaType}`)} activeOpacity={0.8}>
                    <Image source={{ uri: m.poster || getImageUrl(m.poster_path) }} style={styles.similarPoster} resizeMode="cover" />
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <View style={{ height: 60 }} />
        </Animated.View>
      </ScrollView>

      {/* Fullscreen Image Viewer Modal */}
      <Modal visible={!!imageViewerUrl} transparent={true} animationType="fade" onRequestClose={() => setImageViewerUrl(null)}>
        <TouchableWithoutFeedback onPress={() => setImageViewerUrl(null)}>
          <View style={styles.imageViewerBg}>
            <TouchableOpacity style={styles.closeImageBtn} onPress={() => setImageViewerUrl(null)}>
              <Ionicons name="close" size={32} color="#fff" />
            </TouchableOpacity>
            {imageViewerUrl && (
              <Image 
                source={{ uri: imageViewerUrl }} 
                style={styles.fullScreenImage} 
                resizeMode="contain" 
              />
            )}
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centerAll: { justifyContent: 'center', alignItems: 'center' },
  backBtn: { position: 'absolute', top: 50, left: 16, zIndex: 100, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  backdropWrap: { height: BACKDROP_H, backgroundColor: '#000' },
  backdrop: { width, height: BACKDROP_H },
  gradient: { ...StyleSheet.absoluteFillObject, top: BACKDROP_H * 0.4 },
  videoContainer: { width, height: BACKDROP_H, paddingTop: 40 },
  content: { paddingHorizontal: 16, marginTop: -40, zIndex: 1 },
  title: { color: Colors.text, fontSize: 28, fontWeight: '800', marginBottom: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  matchText: { color: Colors.success, fontSize: 14, fontWeight: '700' },
  metaText: { color: Colors.textSecondary, fontSize: 13 },
  ratingBadge: { borderWidth: 1, borderColor: Colors.textMuted, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 3 },
  ratingBadgeText: { color: Colors.textSecondary, fontSize: 11, fontWeight: '600' },
  hdBadge: { borderWidth: 1, borderColor: Colors.textMuted, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 3 },
  hdText: { color: Colors.textSecondary, fontSize: 10, fontWeight: '700' },
  mainActions: { gap: 8, marginBottom: 14 },
  playBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', paddingVertical: 12, borderRadius: 6, gap: 8 },
  playText: { color: '#000', fontSize: 16, fontWeight: '700' },
  trailerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.card, paddingVertical: 12, borderRadius: 6, gap: 8 },
  trailerText: { color: Colors.text, fontSize: 16, fontWeight: '600' },
  synopsis: { color: Colors.textSecondary, fontSize: 14, lineHeight: 21, marginBottom: 8 },
  genreText: { color: Colors.textMuted, fontSize: 12, marginBottom: 16 },
  genreHighlight: { color: Colors.textSecondary },
  actionRow: { flexDirection: 'row', paddingVertical: 16, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: Colors.border, marginBottom: 20 },
  actionItem: { alignItems: 'center', gap: 6, width: 80 },
  actionLabel: { color: Colors.textMuted, fontSize: 11 },
  sectionTitle: { color: Colors.text, fontSize: 18, fontWeight: '700', marginBottom: 14 },
  castRow: { paddingBottom: 20, gap: 16 },
  castItem: { alignItems: 'center', width: 70 },
  castAvatar: { width: 56, height: 56, borderRadius: 28, marginBottom: 6, borderWidth: 2, borderColor: Colors.border },
  castName: { color: Colors.text, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  castChar: { color: Colors.textMuted, fontSize: 10, textAlign: 'center' },
  similarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  similarItem: { width: (width - 48) / 3, height: ((width - 48) / 3) * 1.5, borderRadius: 6, overflow: 'hidden' },
  similarPoster: { width: '100%', height: '100%' },
  adContainer: { width: '100%', height: 60, backgroundColor: Colors.card, borderRadius: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed', marginVertical: 16 },
  adText: { color: Colors.textMuted, fontSize: 12, fontWeight: '600', letterSpacing: 1 },
  mediaSection: { marginBottom: 24 },
  mediaTabs: { flexDirection: 'row', gap: 20, marginBottom: 16, paddingHorizontal: 4 },
  mediaTab: { paddingBottom: 6 },
  mediaTabActive: { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  mediaTabText: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600' },
  mediaTabTextActive: { color: Colors.text, fontWeight: '700' },
  mediaTabCount: { color: Colors.textMuted, fontSize: 13, fontWeight: '400' },
  mediaScroll: { gap: 12, paddingRight: 16 },
  mediaVideoItem: { width: 280, height: 160, borderRadius: 8, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  mediaBackdrop: { width: 280, height: 160, borderRadius: 8, backgroundColor: Colors.card, marginRight: 12 },
  mediaPoster: { width: 140, height: 210, borderRadius: 8, backgroundColor: Colors.card, marginRight: 12 },
  playIconOverlay: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.4)', width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  imageViewerBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center', alignItems: 'center' },
  closeImageBtn: { position: 'absolute', top: 50, right: 20, zIndex: 100, padding: 10 },
  fullScreenImage: { width: width, height: height * 0.7 },
});
