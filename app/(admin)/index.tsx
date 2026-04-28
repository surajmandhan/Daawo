import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated, StatusBar, ActivityIndicator, Dimensions, RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../constants/colors';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');

const STAT_CARDS = [
  { key: 'movies',    label: 'Content',  icon: 'film',            focusedIcon: 'film',            color: '#1F80E0', bg: 'rgba(31,128,224,0.12)' },
  { key: 'users',     label: 'Users',    icon: 'people',          focusedIcon: 'people',          color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  { key: 'watchlist', label: 'Watchlist',icon: 'bookmark',        focusedIcon: 'bookmark',        color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
];

const QUICK_ACTIONS = [
  {
    title: 'Add Movie',
    subtitle: 'Upload & categorize',
    icon: 'add-circle' as const,
    iconBg: 'rgba(31,128,224,0.15)',
    iconColor: '#60a5fa',
    route: '/(admin)/edit/new',
  },
  {
    title: 'Manage Content',
    subtitle: 'Edit or remove',
    icon: 'film' as const,
    iconBg: 'rgba(168,85,247,0.15)',
    iconColor: '#c084fc',
    route: '/(admin)/movies',
  },
  {
    title: 'Manage Users',
    subtitle: 'Block or delete',
    icon: 'people' as const,
    iconBg: 'rgba(245,158,11,0.15)',
    iconColor: '#fbbf24',
    route: '/(admin)/users',
  },
  {
    title: 'Analytics',
    subtitle: 'View insights',
    icon: 'bar-chart' as const,
    iconBg: 'rgba(16,185,129,0.15)',
    iconColor: '#34d399',
    route: '/(admin)/index',
  },
];

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState({ movies: 0, users: 0, watchlist: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 80],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const fetchStats = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    const [moviesRes, usersRes, watchlistRes] = await Promise.all([
      supabase.from('movies').select('id', { count: 'exact', head: true }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('watchlist').select('id', { count: 'exact', head: true }),
    ]);
    setStats({
      movies: moviesRes.count || 0,
      users: usersRes.count || 0,
      watchlist: watchlistRes.count || 0,
    });
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { fetchStats(); }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingTxt}>Loading Dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Sticky animated header */}
      <Animated.View style={[styles.stickyHeader, { opacity: headerOpacity }]}>
        <Text style={styles.stickyTitle}>Admin Dashboard</Text>
      </Animated.View>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchStats(true)}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
            progressViewOffset={80}
          />
        }
      >
        {/* ── Hero Banner ── */}
        <View style={styles.hero}>
          <LinearGradient
            colors={['rgba(31,128,224,0.4)', 'rgba(31,128,224,0.05)', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={styles.heroInner}>
            <View style={styles.heroBadge}>
              <Ionicons name="shield-checkmark" size={12} color="#60a5fa" />
              <Text style={styles.heroBadgeTxt}>ADMIN PANEL</Text>
            </View>
            <Text style={styles.heroTitle}>Control Center</Text>
            <Text style={styles.heroSub}>Manage your streaming platform</Text>
          </View>
          {/* Back to app */}
          <TouchableOpacity
            style={styles.backToApp}
            onPress={() => router.replace('/(tabs)/profile')}
          >
            <Ionicons name="exit-outline" size={16} color="rgba(255,255,255,0.7)" />
            <Text style={styles.backToAppTxt}>Exit Admin</Text>
          </TouchableOpacity>
        </View>

        {/* ── Stats Row ── */}
        <View style={styles.statsRow}>
          {STAT_CARDS.map(s => (
            <View key={s.key} style={styles.statCard}>
              <View style={[styles.statIconWrap, { backgroundColor: s.bg }]}>
                <Ionicons name={s.icon as any} size={20} color={s.color} />
              </View>
              <Text style={styles.statVal}>{(stats as any)[s.key]}</Text>
              <Text style={styles.statLbl}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* ── Quick Actions ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            {QUICK_ACTIONS.map(a => (
              <TouchableOpacity
                key={a.title}
                style={styles.actionCard}
                activeOpacity={0.8}
                onPress={() => router.push(a.route as any)}
              >
                <View style={[styles.actionIconWrap, { backgroundColor: a.iconBg }]}>
                  <Ionicons name={a.icon} size={28} color={a.iconColor} />
                </View>
                <Text style={styles.actionTitle}>{a.title}</Text>
                <Text style={styles.actionSub}>{a.subtitle}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Platform Summary ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Platform Summary</Text>
          <View style={styles.summaryCard}>
            {[
              { icon: 'film-outline' as const,     label: 'Total Content',   value: stats.movies,    color: '#60a5fa' },
              { icon: 'people-outline' as const,   label: 'Total Users',     value: stats.users,     color: '#34d399' },
              { icon: 'bookmark-outline' as const, label: 'Saved Items',     value: stats.watchlist, color: '#fbbf24' },
            ].map((r, i) => (
              <View key={r.label} style={[styles.summaryRow, i < 2 && styles.summaryDivider]}>
                <View style={styles.summaryIcon}>
                  <Ionicons name={r.icon} size={18} color={r.color} />
                </View>
                <Text style={styles.summaryLabel}>{r.label}</Text>
                <Text style={[styles.summaryValue, { color: r.color }]}>{r.value}</Text>
                <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.2)" />
              </View>
            ))}
          </View>
        </View>

        <View style={{ height: 20 }} />
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, backgroundColor: Colors.background },
  loadingTxt: { color: Colors.textMuted, fontSize: 14, fontWeight: '600' },

  // Sticky header
  stickyHeader: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100,
    paddingTop: 52, paddingBottom: 14, paddingHorizontal: 20,
    backgroundColor: Colors.background,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  stickyTitle: { color: Colors.text, fontSize: 17, fontWeight: '900' },

  scrollContent: { paddingTop: 0, paddingBottom: 20 },

  // Hero
  hero: {
    minHeight: 180,
    marginTop: 0,
    paddingTop: 58,
    paddingHorizontal: 20,
    paddingBottom: 24,
    overflow: 'hidden',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(31,128,224,0.12)',
    gap: 0,
  },
  heroInner: { gap: 6, flex: 1 },
  heroBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(31,128,224,0.15)',
    borderRadius: 20, alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 4,
    marginBottom: 8,
    borderWidth: 1, borderColor: 'rgba(31,128,224,0.25)',
  },
  heroBadgeTxt: { color: '#60a5fa', fontSize: 9, fontWeight: '900', letterSpacing: 2 },
  heroTitle: { color: Colors.text, fontSize: 30, fontWeight: '900', letterSpacing: -0.5 },
  heroSub: { color: Colors.textMuted, fontSize: 14 },
  backToApp: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    alignSelf: 'flex-start', marginTop: 16,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  backToAppTxt: { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '700' },

  // Stats
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statIconWrap: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  statVal: { color: Colors.text, fontSize: 22, fontWeight: '900' },
  statLbl: { color: Colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },

  // Sections
  section: { paddingHorizontal: 16, marginTop: 8, marginBottom: 20 },
  sectionTitle: { color: Colors.text, fontSize: 18, fontWeight: '900', marginBottom: 14, letterSpacing: -0.2 },

  // Quick Actions Grid
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionCard: {
    width: (width - 42) / 2,
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionIconWrap: { width: 52, height: 52, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  actionTitle: { color: Colors.text, fontSize: 14, fontWeight: '800', marginTop: 4 },
  actionSub: { color: Colors.textMuted, fontSize: 12 },

  // Summary
  summaryCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  summaryDivider: { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  summaryIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center' },
  summaryLabel: { flex: 1, color: Colors.text, fontSize: 14, fontWeight: '600' },
  summaryValue: { fontSize: 16, fontWeight: '900' },
});
