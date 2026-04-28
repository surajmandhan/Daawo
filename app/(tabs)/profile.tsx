import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, StatusBar, TouchableOpacity, Image, Animated, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import ProfileOption from '../../components/ProfileOption';
import { Colors } from '../../constants/colors';
import { supabase } from '../../lib/supabase';
import { User } from '@supabase/supabase-js';

import { useFocusEffect } from '@react-navigation/native';

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const scrollY = React.useRef(new Animated.Value(0)).current;

  useFocusEffect(
    React.useCallback(() => {
      fetchUserData();
    }, [])
  );

  async function fetchUserData() {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    
    if (user) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (!error) setProfile(data);
    }
    setLoading(false);
  }


  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: async () => {
            await supabase.auth.signOut();
            router.replace('/(auth)/sign-in');
          }
        },
      ]
    );
  };

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const avatarUrl = profile?.avatar_url || `https://ui-avatars.com/api/?name=${profile?.full_name || user?.email || 'User'}&background=1F80E0&color=fff&size=200`;
  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Animated Header */}
      <View style={styles.header}>
        <Animated.View
          style={[
            styles.headerBg,
            { opacity: headerOpacity },
          ]}
        />
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>My Profile</Text>
          <TouchableOpacity onPress={() => router.push('/security-settings')}>
            <Ionicons name="settings-outline" size={24} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <Animated.ScrollView 
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
      >
        <View style={{ height: 110 }} />

        {/* Profile Avatar */}
        <View style={styles.profileSection}>
          <TouchableOpacity style={styles.avatarContainer}>
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          </TouchableOpacity>
          <Text style={styles.profileName}>{displayName}</Text>
          <Text style={styles.profileEmail}>{user?.email}</Text>
        </View>

        {/* Settings */}
        <View style={styles.settingsSection}>
          {user?.email === 'suraj@gmail.com' && (
            <ProfileOption 
              icon="shield-checkmark" 
              title="Admin Panel" 
              subtitle="Manage movies and users" 
              iconColor={Colors.primary}
              onPress={() => router.push('/(admin)')} 
            />
          )}
          <ProfileOption icon="shield-checkmark-outline" title="Settings" subtitle="App preferences" onPress={() => router.push('/security-settings')} />
          <ProfileOption icon="bookmark-outline" title="My Watchlist" subtitle="Movies you saved" onPress={() => router.push('/(tabs)/my-list')} />
          <ProfileOption icon="help-circle-outline" title="Help & Support" onPress={() => router.push('/help-support')} />
          <ProfileOption icon="information-circle-outline" title="About Us" subtitle="Meet the creator" onPress={() => router.push('/about-us')} />
          <ProfileOption icon="log-out-outline" title="Logout" iconColor="#ff4444" onPress={handleLogout} />
        </View>


        {/* App Info */}
        <View style={styles.appInfo}>
          <Image 
            source={require('../../assets/images/daawo_logo.png')} 
            style={styles.footerLogo} 
            resizeMode="contain" 
          />
          <Text style={styles.appVersion}>Version 1.0.0</Text>
          <Text style={styles.originText}>Born in Haryana, built for India 🇮🇳</Text>
        </View>

        <View style={{ height: 40 }} />
      </Animated.ScrollView>
    </View>
  );
}


const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    paddingTop: 55,
  },
  headerBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.background,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    zIndex: 1,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  profileSection: { alignItems: 'center', paddingVertical: 20 },
  avatarContainer: { position: 'relative', marginBottom: 12 },
  avatar: { width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: Colors.primary },
  profileName: { color: Colors.text, fontSize: 22, fontWeight: '800', marginBottom: 4 },
  profileEmail: { color: Colors.textMuted, fontSize: 13, fontWeight: '500' },
  settingsSection: { marginTop: 10 },
  appInfo: { alignItems: 'center', paddingTop: 40 },
  footerLogo: { width: 120, height: 40, marginBottom: 4 },
  appVersion: { color: Colors.textMuted, fontSize: 12, marginBottom: 8 },
  originText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
});
