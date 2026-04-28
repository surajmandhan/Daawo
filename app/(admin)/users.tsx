import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Image, ActivityIndicator, Alert, TextInput, StatusBar, RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { supabase } from '../../lib/supabase';

export default function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const fetchUsers = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    setUsers(data || []);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const toggleBlock = async (user: any) => {
    const { error } = await supabase
      .from('profiles')
      .update({ is_blocked: !user.is_blocked })
      .eq('id', user.id);
    if (error) Alert.alert('Error', error.message);
    else fetchUsers();
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert('Delete User', `"${name}" ko permanently delete karna chahte ho?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await supabase.from('profiles').delete().eq('id', id);
          fetchUsers();
        },
      },
    ]);
  };

  const filtered = users.filter(u =>
    (u.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.toLowerCase())
  );

  const renderUser = ({ item }: { item: any }) => {
    const initials = (item.full_name || item.email || 'U').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
    const joinDate = new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

    return (
      <View style={styles.userCard}>
        {/* Avatar */}
        {item.avatar_url ? (
          <Image
            source={{ uri: item.avatar_url }}
            style={styles.avatar}
          />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarInitials}>{initials}</Text>
          </View>
        )}

        {/* User Info */}
        <View style={styles.userInfo}>
          <Text style={styles.userName} numberOfLines={1}>{item.full_name || 'Anonymous'}</Text>
          <View style={styles.emailRow}>
            <Ionicons name="mail-outline" size={11} color={Colors.textMuted} />
            <Text style={styles.userEmail} numberOfLines={1}>{item.email || '—'}</Text>
          </View>
          <View style={styles.metaRow}>
            {/* Status badge */}
            {item.is_blocked ? (
              <View style={styles.blockedBadge}>
                <Ionicons name="ban-outline" size={10} color="#f87171" />
                <Text style={styles.blockedTxt}>Blocked</Text>
              </View>
            ) : (
              <View style={styles.activeBadge}>
                <Ionicons name="checkmark-circle-outline" size={10} color="#4ade80" />
                <Text style={styles.activeTxt}>Active</Text>
              </View>
            )}
            <View style={styles.joinRow}>
              <Ionicons name="calendar-outline" size={10} color={Colors.textMuted} />
              <Text style={styles.joinDate}>{joinDate}</Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, item.is_blocked ? styles.unblockBtn : styles.blockBtn]}
            onPress={() => toggleBlock(item)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons
              name={item.is_blocked ? 'lock-open-outline' : 'lock-closed-outline'}
              size={16}
              color={item.is_blocked ? '#4ade80' : '#fbbf24'}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => handleDelete(item.id, item.full_name || item.email || 'User')}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons name="trash-outline" size={16} color="#f87171" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerSub}>ADMIN</Text>
          <Text style={styles.headerTitle}>User Manager</Text>
        </View>
        <View style={styles.countBadge}>
          <Ionicons name="people" size={14} color={Colors.primary} />
          <Text style={styles.countTxt}>{users.length}</Text>
        </View>
      </View>

      {/* ── Search ── */}
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or email..."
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

      {/* ── Summary chips ── */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryChip}>
          <Ionicons name="checkmark-circle" size={12} color="#4ade80" />
          <Text style={styles.summaryChipTxt}>
            Active: {users.filter(u => !u.is_blocked).length}
          </Text>
        </View>
        <View style={styles.summaryChip}>
          <Ionicons name="ban" size={12} color="#f87171" />
          <Text style={styles.summaryChipTxt}>
            Blocked: {users.filter(u => u.is_blocked).length}
          </Text>
        </View>
      </View>

      {/* ── List ── */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingTxt}>Loading users...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderUser}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchUsers(true)}
              tintColor={Colors.primary}
              colors={[Colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="people-outline" size={36} color={Colors.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No Users Found</Text>
              <Text style={styles.emptyTxt}>No users match your search</Text>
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
  countBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(31,128,224,0.1)',
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1, borderColor: 'rgba(31,128,224,0.2)',
  },
  countTxt: { color: Colors.primary, fontWeight: '900', fontSize: 16 },

  // Search
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.card, marginHorizontal: 16, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 11,
    borderWidth: 1, borderColor: Colors.border, marginBottom: 10,
  },
  searchInput: { flex: 1, color: Colors.text, fontSize: 14 },

  // Summary chips
  summaryRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  summaryChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: Colors.card,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
    borderWidth: 1, borderColor: Colors.border,
  },
  summaryChipTxt: { color: Colors.textSecondary, fontSize: 12, fontWeight: '700' },

  // List
  listContent: { paddingHorizontal: 16, paddingBottom: 100, gap: 8 },

  // User Card
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.card,
    padding: 12, borderRadius: 18,
    borderWidth: 1, borderColor: Colors.border,
  },

  // Avatar
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarFallback: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(31,128,224,0.2)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(31,128,224,0.3)',
  },
  avatarInitials: { color: Colors.primary, fontWeight: '900', fontSize: 16 },

  // User info
  userInfo: { flex: 1, gap: 3 },
  userName: { color: Colors.text, fontSize: 14, fontWeight: '800' },
  emailRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  userEmail: { color: Colors.textMuted, fontSize: 12, flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 2 },
  activeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: 'rgba(74,222,128,0.1)',
    paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6,
  },
  activeTxt: { color: '#4ade80', fontSize: 10, fontWeight: '700' },
  blockedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: 'rgba(248,113,113,0.1)',
    paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6,
  },
  blockedTxt: { color: '#f87171', fontSize: 10, fontWeight: '700' },
  joinRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  joinDate: { color: Colors.textMuted, fontSize: 10 },

  // Actions
  actions: { gap: 6 },
  actionBtn: {
    width: 36, height: 36, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  blockBtn: {
    backgroundColor: 'rgba(251,191,36,0.1)',
    borderWidth: 1, borderColor: 'rgba(251,191,36,0.2)',
  },
  unblockBtn: {
    backgroundColor: 'rgba(74,222,128,0.1)',
    borderWidth: 1, borderColor: 'rgba(74,222,128,0.2)',
  },
  deleteBtn: {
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
