import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  Image, ActivityIndicator, Alert, StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../../constants/colors';
import { supabase } from '../../../lib/supabase';

const TMDB_KEY = '3cee0531414a8fc46e1a72241227df76';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w200';

const CATEGORIES: Record<string, string[]> = {
  'Movies': ['Hollywood', 'Bollywood', 'South Indian (Dubbed)', 'Punjabi', 'Old is Gold', 'Devotional'],
  'TV & Series': ['Hindi', 'Bollywood', 'Punjabi', 'Old is Gold', 'South Indian (Dubbed)', 'Hollywood', 'Funny', 'Devotional', 'Korean'],
};

export default function EditContentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const isNew = id === 'new';

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [tmdbQuery, setTmdbQuery] = useState('');
  const [tmdbResults, setTmdbResults] = useState<any[]>([]);
  const [tmdbLoading, setTmdbLoading] = useState(false);

  const [form, setForm] = useState({
    db_id: null as number | null,
    tmdb_id: '', title: '', description: '',
    poster_path: '', backdrop_path: '',
    youtube_url: '', trailer_url: '', 
    release_year: new Date().getFullYear().toString(),
    category: 'Movies', sub_category: 'Hollywood',
    seasons: [{ name: 'Season 1', playlist_url: '' }],
  });

  useEffect(() => {
    if (!isNew) loadContent();
  }, [id]);

  const loadContent = async () => {
    const { data, error } = await supabase.from('movies').select('*').eq('id', parseInt(id)).maybeSingle();
    if (error || !data) { Alert.alert('Error', 'Content not found'); router.back(); return; }
    setForm({
      db_id: data.id,
      tmdb_id: data.tmdb_id?.toString() || '',
      title: data.title || '',
      description: data.description || '',
      poster_path: data.poster_path || '',
      backdrop_path: data.backdrop_path || '',
      youtube_url: data.youtube_url || '',
      trailer_url: data.trailer_url || '',
      release_year: data.release_year?.toString() || '',
      category: data.category || 'Movies',
      sub_category: data.sub_category || 'Hollywood',
      seasons: Array.isArray(data.seasons) && data.seasons.length > 0
        ? data.seasons
        : [{ name: 'Season 1', playlist_url: data.playlist_url || '' }],
    });
    setLoading(false);
  };

  const searchTmdb = async () => {
    if (!tmdbQuery.trim()) return;
    setTmdbLoading(true);
    const res = await fetch(`https://api.themoviedb.org/3/search/multi?api_key=${TMDB_KEY}&query=${encodeURIComponent(tmdbQuery)}&language=en-US`);
    const data = await res.json();
    setTmdbResults((data.results || []).filter((r: any) => r.media_type === 'movie' || r.media_type === 'tv').slice(0, 8));
    setTmdbLoading(false);
  };

  const pickTmdb = async (item: any) => {
    setTmdbLoading(true);
    let trailerUrl = '';
    
    try {
      const type = item.media_type || (form.category === 'TV & Series' ? 'tv' : 'movie');
      const videoRes = await fetch(`https://api.themoviedb.org/3/${type}/${item.id}/videos?api_key=${TMDB_KEY}`);
      const videoData = await videoRes.json();
      const trailer = (videoData.results || []).find((v: any) => v.type === 'Trailer' && v.site === 'YouTube');
      if (trailer) trailerUrl = `https://www.youtube.com/watch?v=${trailer.key}`;
    } catch (e) {
      console.log('Trailer fetch failed');
    }

    setForm(f => ({
      ...f,
      tmdb_id: item.id.toString(),
      title: item.title || item.name || '',
      description: item.overview || '',
      poster_path: item.poster_path || '',
      backdrop_path: item.backdrop_path || '',
      release_year: (item.release_date || item.first_air_date || '').slice(0, 4) || f.release_year,
      trailer_url: trailerUrl || f.trailer_url,
    }));
    setTmdbResults([]);
    setTmdbQuery('');
    setTmdbLoading(false);
  };

  const updateSeason = (i: number, field: string, value: string) =>
    setForm(f => ({ ...f, seasons: f.seasons.map((s, idx) => idx === i ? { ...s, [field]: value } : s) }));

  const addSeason = () =>
    setForm(f => ({ ...f, seasons: [...f.seasons, { name: `Season ${f.seasons.length + 1}`, playlist_url: '' }] }));

  const removeSeason = (i: number) =>
    setForm(f => ({ ...f, seasons: f.seasons.filter((_, idx) => idx !== i) }));

  const handleSave = async () => {
    if (!form.title.trim()) { Alert.alert('Required', 'Title cannot be empty'); return; }
    setSaving(true);
    const validSeasons = form.seasons.filter(s => s.playlist_url.trim());
    const payload: any = {
      tmdb_id: parseInt(form.tmdb_id) || null,
      title: form.title.trim(),
      description: form.description.trim(),
      poster_path: form.poster_path,
      backdrop_path: form.backdrop_path,
      release_year: parseInt(form.release_year) || new Date().getFullYear(),
      category: form.category,
      sub_category: form.sub_category,
      trailer_url: form.trailer_url.trim() || null,
      youtube_url: form.category === 'Movies' ? (form.youtube_url.trim() || null) : null,
      playlist_url: form.category === 'TV & Series' ? (validSeasons[0]?.playlist_url || null) : null,
      seasons: form.category === 'TV & Series' ? validSeasons : [],
    };

    // Duplicate Check for NEW entries
    if (!form.db_id && form.tmdb_id) {
      const { data: existing } = await supabase
        .from('movies')
        .select('id, title')
        .eq('tmdb_id', parseInt(form.tmdb_id))
        .maybeSingle();

      if (existing) {
        setSaving(false);
        Alert.alert(
          'Duplicate Content',
          `"${existing.title}" (TMDB #${form.tmdb_id}) pehle se hi add hai.\n\nAap isse dubara add nahi kar sakte.`,
          [{ text: 'OK' }]
        );
        return;
      }
    }

    let error;
    if (form.db_id) {
      ({ error } = await supabase.from('movies').update(payload).eq('id', form.db_id));
    } else {
      ({ error } = await supabase.from('movies').insert(payload));
    }
    setSaving(false);
    if (error) { Alert.alert('Save Failed', error.message); return; }
    Alert.alert('✓ Saved', form.db_id ? 'Content updated successfully!' : 'Content added!', [
      { text: 'OK', onPress: () => router.back() }
    ]);
  };

  if (loading) return (
    <View style={styles.center}>
      <StatusBar barStyle="light-content" />
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── Top Bar ── */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topBarSub}>{isNew ? 'ADD NEW' : 'EDITING'}</Text>
          <Text style={styles.topBarTitle} numberOfLines={1}>{isNew ? 'New Content' : form.title}</Text>
        </View>
        <TouchableOpacity style={styles.saveTopBtn} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveTopBtnTxt}>Save</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">

        {/* ── TMDB Search (always visible for easy update) ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🔍 TMDB Search</Text>
          <Text style={styles.cardSub}>Title auto-fill karne ke liye search karo</Text>
          <View style={styles.tmdbRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Movie ya show ka naam..."
              placeholderTextColor={Colors.textMuted}
              value={tmdbQuery}
              onChangeText={setTmdbQuery}
              onSubmitEditing={searchTmdb}
              returnKeyType="search"
            />
            <TouchableOpacity style={styles.searchBtn} onPress={searchTmdb}>
              {tmdbLoading ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons name="search" size={19} color="#fff" />}
            </TouchableOpacity>
          </View>
          {tmdbResults.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
              {tmdbResults.map(r => (
                <TouchableOpacity key={r.id} style={styles.tmdbCard} onPress={() => pickTmdb(r)}>
                  <Image source={{ uri: r.poster_path ? `${TMDB_IMG}${r.poster_path}` : '' }} style={styles.tmdbPoster} />
                  <Text style={styles.tmdbName} numberOfLines={2}>{r.title || r.name}</Text>
                  <Text style={styles.tmdbYear}>{(r.release_date || r.first_air_date || '').slice(0, 4)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
          {form.poster_path ? (
            <View style={styles.selectedRow}>
              <Image source={{ uri: `${TMDB_IMG}${form.poster_path}` }} style={styles.selectedPoster} />
              <View style={{ flex: 1 }}>
                <Text style={styles.selectedName}>{form.title}</Text>
                <Text style={styles.selectedMeta}>TMDB #{form.tmdb_id} · {form.release_year}</Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* ── Category ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📁 Category</Text>
          <View style={styles.chipRow}>
            {Object.keys(CATEGORIES).map(cat => (
              <TouchableOpacity key={cat}
                style={[styles.chip, form.category === cat && styles.chipActive]}
                onPress={() => setForm(f => ({ ...f, category: cat, sub_category: CATEGORIES[cat][0] }))}
              >
                <Text style={[styles.chipTxt, form.category === cat && styles.chipTxtActive]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>Sub-Category</Text>
          <View style={styles.chipRow}>
            {CATEGORIES[form.category].map(sub => (
              <TouchableOpacity key={sub}
                style={[styles.chip, form.sub_category === sub && styles.chipActive]}
                onPress={() => setForm(f => ({ ...f, sub_category: sub }))}
              >
                <Text style={[styles.chipTxt, form.sub_category === sub && styles.chipTxtActive]}>{sub}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Basic Info ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📝 Basic Info</Text>
          <Text style={styles.label}>Title *</Text>
          <TextInput style={styles.input} value={form.title} onChangeText={t => setForm(f => ({ ...f, title: t }))} placeholder="Title..." placeholderTextColor={Colors.textMuted} />
          <Text style={styles.label}>Release Year</Text>
          <TextInput style={styles.input} value={form.release_year} onChangeText={t => setForm(f => ({ ...f, release_year: t }))} keyboardType="numeric" placeholder="2024" placeholderTextColor={Colors.textMuted} />
          <Text style={styles.label}>Description</Text>
          <TextInput style={[styles.input, { height: 90, textAlignVertical: 'top' }]} value={form.description} onChangeText={t => setForm(f => ({ ...f, description: t }))} multiline placeholder="Short description..." placeholderTextColor={Colors.textMuted} />
        </View>

        {/* ── Links ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🔗 Links & Media</Text>
          
          <Text style={styles.label}>Trailer URL (YouTube)</Text>
          <TextInput
            style={styles.input}
            value={form.trailer_url}
            onChangeText={t => setForm(f => ({ ...f, trailer_url: t }))}
            placeholder="https://youtube.com/watch?v=..."
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="none"
          />
          <Text style={styles.cardSub}>TMDB se auto-fetch ho jata hai, par aap change bhi kar sakte hain.</Text>

          {form.category === 'Movies' && (
            <>
              <View style={{ height: 10 }} />
              <Text style={styles.label}>Full Movie URL (YouTube)</Text>
              <TextInput
                style={styles.input}
                value={form.youtube_url}
                onChangeText={t => setForm(f => ({ ...f, youtube_url: t }))}
                placeholder="https://youtube.com/watch?v=..."
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
              />
            </>
          )}
        </View>

        {/* ── Seasons & Playlists (TV Only) ── */}
        {form.category === 'TV & Series' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📺 Seasons & Playlists</Text>
            {form.seasons.map((s, i) => (
              <View key={i} style={styles.seasonBox}>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={s.name}
                    onChangeText={v => updateSeason(i, 'name', v)}
                    placeholder="Season 1"
                    placeholderTextColor={Colors.textMuted}
                  />
                  {form.seasons.length > 1 && (
                    <TouchableOpacity style={styles.removeBtn} onPress={() => removeSeason(i)}>
                      <Ionicons name="trash-outline" size={17} color="#f87171" />
                    </TouchableOpacity>
                  )}
                </View>
                <TextInput
                  style={styles.input}
                  value={s.playlist_url}
                  onChangeText={v => updateSeason(i, 'playlist_url', v)}
                  placeholder="youtube.com/playlist?list=PLxxxxxx"
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="none"
                />
                {s.playlist_url ? <Text style={styles.urlOk}>✓ Playlist URL set</Text> : null}
              </View>
            ))}
            <TouchableOpacity style={styles.addSeasonBtn} onPress={addSeason}>
              <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
              <Text style={{ color: Colors.primary, fontWeight: '700' }}>Add Season</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Save Button ── */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtnTxt}>{form.db_id ? '✓  Update Content' : '✓  Add Content'}</Text>
          }
        </TouchableOpacity>

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },

  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 54, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border },
  backBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  topBarSub: { color: Colors.primary, fontSize: 9, fontWeight: '900', letterSpacing: 2 },
  topBarTitle: { color: Colors.text, fontSize: 17, fontWeight: '900' },
  saveTopBtn: { backgroundColor: Colors.primary, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 12 },
  saveTopBtnTxt: { color: '#fff', fontWeight: '900', fontSize: 14 },

  body: { padding: 16, gap: 14 },

  card: { backgroundColor: Colors.card, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: Colors.border, gap: 10 },
  cardTitle: { color: Colors.text, fontSize: 15, fontWeight: '900' },
  cardSub: { color: Colors.textMuted, fontSize: 12, marginTop: -6 },

  label: { color: Colors.textMuted, fontSize: 10, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 6 },
  input: { backgroundColor: Colors.surface, color: Colors.text, padding: 13, borderRadius: 11, fontSize: 14, borderWidth: 1, borderColor: Colors.border },

  // TMDB
  tmdbRow: { flexDirection: 'row', gap: 10 },
  searchBtn: { backgroundColor: Colors.primary, width: 48, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  tmdbCard: { width: 86, marginRight: 10 },
  tmdbPoster: { width: 86, height: 124, borderRadius: 10, backgroundColor: Colors.surface },
  tmdbName: { color: Colors.text, fontSize: 11, fontWeight: '600', marginTop: 5 },
  tmdbYear: { color: Colors.textMuted, fontSize: 10 },
  selectedRow: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: 'rgba(31,128,224,0.06)', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: 'rgba(31,128,224,0.2)' },
  selectedPoster: { width: 40, height: 56, borderRadius: 8 },
  selectedName: { color: Colors.text, fontWeight: '700', fontSize: 13 },
  selectedMeta: { color: Colors.textMuted, fontSize: 11, marginTop: 2 },

  // Chips
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  chipActive: { backgroundColor: 'rgba(31,128,224,0.15)', borderColor: Colors.primary },
  chipTxt: { color: Colors.textMuted, fontWeight: '700', fontSize: 13 },
  chipTxtActive: { color: Colors.primary },

  // Season
  seasonBox: { backgroundColor: 'rgba(31,128,224,0.04)', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: 'rgba(31,128,224,0.15)', gap: 6, marginBottom: 10 },
  removeBtn: { width: 42, height: 42, borderRadius: 10, backgroundColor: 'rgba(239,68,68,0.1)', justifyContent: 'center', alignItems: 'center' },
  urlOk: { color: '#4ade80', fontSize: 11, fontWeight: '700' },
  addSeasonBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 11, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(31,128,224,0.3)', justifyContent: 'center' },

  // Save
  saveBtn: { backgroundColor: Colors.primary, padding: 18, borderRadius: 16, alignItems: 'center' },
  saveBtnTxt: { color: '#fff', fontSize: 16, fontWeight: '900' },
});
