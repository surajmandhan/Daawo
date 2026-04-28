import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image, TouchableOpacity,
  Dimensions, StatusBar, Modal, TouchableWithoutFeedback, ActivityIndicator,
  Linking, RefreshControl
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { getPersonDetails, getPersonCredits, getImageUrl, getPersonExternalIds } from '../../services/tmdb';
import MovieCard from '../../components/MovieCard';
import Skeleton from '../../components/Skeleton';

const { width, height } = Dimensions.get('window');

const CastSkeleton = () => {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>
      <View style={styles.profileHeader}>
      <Skeleton width={140} height={140} borderRadius={70} />
      <View style={{ height: 16 }} />
      <Skeleton width={200} height={32} />
      <View style={{ height: 16 }} />
      <View style={{ flexDirection: 'row', gap: 20 }}>
        <Skeleton width={40} height={40} borderRadius={20} />
        <Skeleton width={40} height={40} borderRadius={20} />
        <Skeleton width={40} height={40} borderRadius={20} />
      </View>
    </View>
    <View style={{ padding: 16, gap: 16 }}>
      <Skeleton width={120} height={24} />
      <Skeleton width="100%" height={100} />
      <Skeleton width={120} height={24} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Skeleton width={120} height={180} />
        <Skeleton width={120} height={180} />
        <Skeleton width={120} height={180} />
      </View>
    </View>
  </View>
  );
};

export default function CastProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const decodedId = decodeURIComponent(id || '');
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [credits, setCredits] = useState<any[]>([]);
  const [knownFor, setKnownFor] = useState<any[]>([]);
  const [externalIds, setExternalIds] = useState<any>(null);

  const [bioExpanded, setBioExpanded] = useState(false);
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  
  // Filters State
  const [mediaFilter, setMediaFilter] = useState<'all' | 'movie' | 'tv'>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  
  // Dropdown UI State
  const [dropdownType, setDropdownType] = useState<'none' | 'media' | 'department'>('none');

  useEffect(() => {
  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
        const [personDetails, personCredits, personExternalIds] = await Promise.all([
          getPersonDetails(decodedId),
          getPersonCredits(decodedId),
          getPersonExternalIds(decodedId),
        ]);

        if (personDetails) {
          // Process credits
          const allCredits = [...(personCredits?.cast || []), ...(personCredits?.crew || [])];
          
          // Map Known For (most popular movies/tv they were in)
          const sortedKnownFor = [...allCredits]
            .sort((a, b) => b.popularity - a.popularity)
            .filter((v, i, a) => a.findIndex(t => t.id === v.id) === i) // unique
            .slice(0, 10)
            .map(m => ({
              id: m.id.toString(),
              title: m.title || m.name,
              poster: getImageUrl(m.poster_path),
            }));

          // Process and format all acting/crew credits for the timeline
          const formattedCredits = allCredits.map(c => ({
            id: c.credit_id,
            movieId: c.id.toString(),
            title: c.title || c.name,
            character: c.character || c.job || '',
            department: c.department || (c.character ? 'Acting' : 'Crew'),
            mediaType: c.media_type,
            year: c.release_date ? c.release_date.substring(0, 4) : (c.first_air_date ? c.first_air_date.substring(0, 4) : 'TBA'),
            dateObj: c.release_date || c.first_air_date || '9999-12-31'
          })).sort((a, b) => new Date(b.dateObj).getTime() - new Date(a.dateObj).getTime());

          setProfile({
            ...personDetails,
            avatar: getImageUrl(personDetails.profile_path, 'h632') || 'https://ui-avatars.com/api/?name=' + personDetails.name,
            genderStr: personDetails.gender === 1 ? 'Female' : personDetails.gender === 2 ? 'Male' : 'Unknown',
            knownCredits: allCredits.length,
          });
          setKnownFor(sortedKnownFor);
          setCredits(formattedCredits);
          setExternalIds(personExternalIds);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };

    if (decodedId) fetchData();
  }, [decodedId]);

  // Derived state for dropdowns
  const departments = useMemo(() => {
    const counts: Record<string, number> = {};
    credits.forEach(c => {
      const dep = c.department;
      counts[dep] = (counts[dep] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [credits]);

  // Filter the credits
  const filteredCredits = useMemo(() => {
    return credits.filter(c => {
      const matchesMedia = mediaFilter === 'all' || c.mediaType === mediaFilter;
      const matchesDep = departmentFilter === 'All' || c.department === departmentFilter;
      return matchesMedia && matchesDep;
    });
  }, [credits, mediaFilter, departmentFilter]);

  if (loading || !profile) {
    return <CastSkeleton />;
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header Bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{profile.name}</Text>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchData(true)}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <TouchableOpacity activeOpacity={0.8} onPress={() => setImageViewerVisible(true)}>
            <Image source={{ uri: profile.avatar }} style={styles.avatarLarge} />
          </TouchableOpacity>
          <Text style={styles.name}>{profile.name}</Text>
          
          {/* Social Links */}
          {externalIds && (
            <View style={styles.socialRow}>
              {externalIds.instagram_id && (
                <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL(`https://instagram.com/${externalIds.instagram_id}`)}>
                  <Ionicons name="logo-instagram" size={24} color={Colors.text} />
                </TouchableOpacity>
              )}
              {externalIds.twitter_id && (
                <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL(`https://twitter.com/${externalIds.twitter_id}`)}>
                  <Ionicons name="logo-twitter" size={22} color={Colors.text} />
                </TouchableOpacity>
              )}
              {externalIds.facebook_id && (
                <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL(`https://facebook.com/${externalIds.facebook_id}`)}>
                  <Ionicons name="logo-facebook" size={24} color={Colors.text} />
                </TouchableOpacity>
              )}
              {externalIds.tiktok_id && (
                <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL(`https://tiktok.com/@${externalIds.tiktok_id}`)}>
                  <Ionicons name="logo-tiktok" size={22} color={Colors.text} />
                </TouchableOpacity>
              )}
              {externalIds.youtube_id && (
                <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL(`https://youtube.com/${externalIds.youtube_id}`)}>
                  <Ionicons name="logo-youtube" size={24} color={Colors.text} />
                </TouchableOpacity>
              )}
              {profile.homepage && (
                <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL(profile.homepage)}>
                  <Ionicons name="globe-outline" size={24} color={Colors.text} />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Biography */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Biography</Text>
          <Text style={styles.bioText} numberOfLines={bioExpanded ? undefined : 4}>
            {profile.biography || `We don't have a biography for ${profile.name}.`}
          </Text>
          {profile.biography?.length > 150 && (
            <TouchableOpacity onPress={() => setBioExpanded(!bioExpanded)}>
              <Text style={styles.readMore}>{bioExpanded ? 'Read Less' : 'Read More'}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Known For Grid */}
        {knownFor.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Known For</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.knownForScroll}>
              {knownFor.map((movie) => (
                <MovieCard 
                  key={movie.id} 
                  movie={movie} 
                  onPress={() => router.push(`/movie/${movie.id}`)} 
                />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Personal Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Info</Text>

          <View style={styles.infoGrid}>
            <View style={styles.infoCol}>
              <Text style={styles.infoLabel}>Known For</Text>
              <Text style={styles.infoValue}>{profile.known_for_department || '-'}</Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoLabel}>Known Credits</Text>
              <Text style={styles.infoValue}>{profile.knownCredits}</Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoLabel}>Gender</Text>
              <Text style={styles.infoValue}>{profile.genderStr}</Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoLabel}>Birthdate</Text>
              <Text style={styles.infoValue}>{profile.birthday || '-'}</Text>
            </View>
            <View style={styles.infoColFull}>
              <Text style={styles.infoLabel}>Place of Birth</Text>
              <Text style={styles.infoValue}>{profile.place_of_birth || '-'}</Text>
            </View>
          </View>
        </View>

        {/* Acting Credits Header with Filters */}
        <View style={[styles.section, { zIndex: 5 }]}>
          <View style={styles.creditsHeaderRow}>
            <Text style={styles.sectionTitle}>Credits</Text>
            <View style={styles.filterRow}>
              {/* Media Type Dropdown Toggle */}
              <TouchableOpacity style={styles.dropdownToggle} onPress={() => setDropdownType('media')}>
                <Text style={styles.dropdownToggleText}>
                  {mediaFilter === 'all' ? 'All' : mediaFilter === 'movie' ? 'Movies' : 'TV Shows'}
                </Text>
                <Ionicons name="chevron-down" size={14} color={Colors.text} />
              </TouchableOpacity>
              
              {/* Department Dropdown Toggle */}
              <TouchableOpacity style={styles.dropdownToggle} onPress={() => setDropdownType('department')}>
                <Text style={styles.dropdownToggleText}>
                  {departmentFilter === 'All' ? 'Department' : departmentFilter}
                </Text>
                <Ionicons name="chevron-down" size={14} color={Colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Credits List */}
          <View style={styles.creditsList}>
            {filteredCredits.length === 0 ? (
              <Text style={styles.noDataText}>No credits found for this filter.</Text>
            ) : (
              filteredCredits.map((credit, idx) => (
                <TouchableOpacity 
                  key={`${credit.id}-${idx}`} 
                  style={styles.creditItem}
                  activeOpacity={credit.movieId ? 0.7 : 1}
                  onPress={() => credit.movieId && router.push(`/movie/${credit.movieId}`)}
                >
                  <Text style={styles.creditYear}>{credit.year}</Text>
                  <View style={styles.creditLine}>
                    <View style={[styles.creditDot, !credit.movieId && { backgroundColor: Colors.textMuted }]} />
                    {idx !== filteredCredits.length - 1 && <View style={styles.creditLineConnector} />}
                  </View>
                  <View style={styles.creditDetails}>
                    <Text style={[styles.creditTitle, !credit.movieId && { color: Colors.textSecondary }]}>
                      {credit.title}
                    </Text>
                    <Text style={styles.creditChar}>
                      {credit.character ? `as ${credit.character}` : credit.department}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>

        <View style={{ height: 60 }} />
      </ScrollView>

      {/* Image Viewer Modal */}
      <Modal visible={imageViewerVisible} transparent={true} animationType="fade">
        <TouchableWithoutFeedback onPress={() => setImageViewerVisible(false)}>
          <View style={styles.imageViewerBg}>
            <TouchableOpacity style={styles.closeImageBtn} onPress={() => setImageViewerVisible(false)}>
              <Ionicons name="close" size={32} color="#fff" />
            </TouchableOpacity>
            <Image 
              source={{ uri: profile.avatar }} 
              style={styles.fullScreenImage} 
              resizeMode="contain" 
            />
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Custom Dropdown Modal (Apple Bottom Sheet Style) */}
      <Modal visible={dropdownType !== 'none'} transparent={true} animationType="slide">
        <View style={styles.dropdownOverlay}>
          <TouchableWithoutFeedback onPress={() => setDropdownType('none')}>
            <View style={styles.dropdownDismissArea} />
          </TouchableWithoutFeedback>
          <View style={styles.dropdownMenu}>
            <View style={styles.grabber} />
            <Text style={styles.dropdownTitle}>
              {dropdownType === 'media' ? 'Filter by Media' : 'Filter by Department'}
            </Text>

            <ScrollView bounces={false} showsVerticalScrollIndicator={false} style={styles.dropdownScroll}>
              {dropdownType === 'media' && (
                <>
                  <DropdownItem label="All" active={mediaFilter === 'all'} onPress={() => { setMediaFilter('all'); setDropdownType('none'); }} />
                  <DropdownItem label="Movies" active={mediaFilter === 'movie'} onPress={() => { setMediaFilter('movie'); setDropdownType('none'); }} />
                  <DropdownItem label="TV Shows" active={mediaFilter === 'tv'} onPress={() => { setMediaFilter('tv'); setDropdownType('none'); }} />
                </>
              )}

              {dropdownType === 'department' && (
                <>
                  <DropdownItem label="All Departments" active={departmentFilter === 'All'} onPress={() => { setDepartmentFilter('All'); setDropdownType('none'); }} />
                  {departments.map((dep) => (
                    <DropdownItem 
                      key={dep.name} 
                      label={`${dep.name} (${dep.count})`} 
                      active={departmentFilter === dep.name} 
                      onPress={() => { setDepartmentFilter(dep.name); setDropdownType('none'); }} 
                    />
                  ))}
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// Dropdown Helper Component
const DropdownItem = ({ label, active, onPress }: { label: string, active: boolean, onPress: () => void }) => (
  <TouchableOpacity style={[styles.dropdownItem, active && styles.dropdownItemActive]} onPress={onPress}>
    <Text style={[styles.dropdownItemText, active && styles.dropdownItemTextActive]}>{label}</Text>
    {active && <Ionicons name="checkmark" size={18} color="#fff" />}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerBar: { flexDirection: 'row', alignItems: 'center', paddingTop: 55, paddingBottom: 10, paddingHorizontal: 16, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 10 },
  backBtn: { padding: 4, marginRight: 12 },
  headerTitle: { color: Colors.text, fontSize: 20, fontWeight: '700' },
  profileHeader: { alignItems: 'center', paddingVertical: 24 },
  avatarLarge: { width: 140, height: 140, borderRadius: 70, borderWidth: 2, borderColor: Colors.border, marginBottom: 16 },
  name: { color: Colors.text, fontSize: 32, fontWeight: '800', textAlign: 'center' },
  socialRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 16 },
  socialBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  section: { paddingHorizontal: 16, marginBottom: 32 },
  sectionTitle: { color: Colors.text, fontSize: 20, fontWeight: '700', marginBottom: 16 },
  bioText: { color: Colors.textSecondary, fontSize: 15, lineHeight: 24 },
  readMore: { color: Colors.primary, fontSize: 15, fontWeight: '600', marginTop: 8 },
  knownForScroll: { paddingRight: 16, gap: 12 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: Colors.card, borderRadius: 12, padding: 16, gap: 16 },
  infoCol: { width: '45%' },
  infoColFull: { width: '100%' },
  infoLabel: { color: Colors.textMuted, fontSize: 13, marginBottom: 4 },
  infoValue: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  creditsHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  filterRow: { flexDirection: 'row', gap: 8 },
  dropdownToggle: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 4, borderWidth: 1, borderColor: Colors.border },
  dropdownToggleText: { color: Colors.text, fontSize: 12, fontWeight: '600' },
  creditsList: { backgroundColor: Colors.card, borderRadius: 12, paddingVertical: 16 },
  creditItem: { flexDirection: 'row', marginBottom: 20, paddingHorizontal: 16 },
  creditYear: { color: Colors.textMuted, fontSize: 15, fontWeight: '500', width: 50 },
  creditLine: { width: 20, alignItems: 'center', marginHorizontal: 10 },
  creditDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary, marginTop: 4 },
  creditLineConnector: { width: 2, flex: 1, backgroundColor: Colors.border, marginTop: 4, marginBottom: -24 },
  creditDetails: { flex: 1 },
  creditTitle: { color: Colors.text, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  creditChar: { color: Colors.textSecondary, fontSize: 14 },
  noDataText: { color: Colors.textMuted, textAlign: 'center', marginVertical: 20 },
  
  // Image Viewer Modal Styles
  imageViewerBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center', alignItems: 'center' },
  closeImageBtn: { position: 'absolute', top: 50, right: 20, zIndex: 100, padding: 10 },
  fullScreenImage: { width: width, height: height * 0.7 },

  // Dropdown Modal Styles
  dropdownOverlay: { flex: 1, justifyContent: 'flex-end' },
  dropdownDismissArea: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  dropdownMenu: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 40, maxHeight: height * 0.7 },
  grabber: { width: 40, height: 5, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 3, alignSelf: 'center', marginTop: 12, marginBottom: 16 },
  dropdownTitle: { color: Colors.textMuted, fontSize: 13, fontWeight: '700', marginBottom: 16, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 1 },
  dropdownScroll: { paddingBottom: 10 },
  dropdownItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(255,255,255,0.1)' },
  dropdownItemActive: { backgroundColor: 'rgba(255,255,255,0.05)', marginHorizontal: -12, paddingHorizontal: 12, borderRadius: 10 },
  dropdownItemText: { color: Colors.text, fontSize: 17, fontWeight: '500' },
  dropdownItemTextActive: { color: Colors.primary, fontWeight: '700' },
});
