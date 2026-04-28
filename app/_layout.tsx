import { Stack, useRouter, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Colors } from '../constants/colors'
import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Session } from '@supabase/supabase-js'
import { syncWatchlistOnStart } from '../services/watchlist'
import { View, ActivityIndicator, Alert } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null)
  const [isGuest, setIsGuest] = useState(false)
  const [initialized, setInitialized] = useState(false)
  const segments = useSegments()
  const router = useRouter()

  const checkUserStatus = async (user: any) => {
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('is_blocked')
      .eq('id', user.id)
      .single();
    
    if (data?.is_blocked) {
      await supabase.auth.signOut();
      setSession(null);
      Alert.alert("Account Blocked", "Your account has been blocked by the administrator.");
    }
  };

  useEffect(() => {
    // Check initial session and guest flag in parallel
    const init = async () => {
      const [{ data: { session } }, guestFlag] = await Promise.all([
        supabase.auth.getSession(),
        AsyncStorage.getItem('guest_mode'),
      ])
      setSession(session)
      setIsGuest(guestFlag === 'true')
      setInitialized(true)
      if (session) {
        syncWatchlistOnStart()
        checkUserStatus(session.user)
      }
    }
    init()

    // Listen for auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) {
        // Real login clears guest mode
        AsyncStorage.removeItem('guest_mode')
        setIsGuest(false)
        syncWatchlistOnStart()
        checkUserStatus(session.user)
      }
    })

    return () => {
      authListener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!initialized) return

    const inAuthGroup = segments[0] === '(auth)'
    const isLoggedIn = !!session || isGuest

    if (!isLoggedIn && !inAuthGroup && segments[0] !== 'index') {
      // Redirect to sign-in if not authenticated and not in auth group or onboarding
      router.replace('/(auth)/sign-in')
    } else if (isLoggedIn && inAuthGroup) {
      // Redirect to home if authenticated (or guest) and trying to access auth screens
      router.replace('/')
    }
  }, [session, isGuest, initialized, segments])

  if (!initialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
        <ActivityIndicator size="large" color="#1F80E0" />
      </View>
    )
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="movie/[id]"
          options={{
            presentation: 'card',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="security-settings"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="cast/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="about-us"
          options={{
            animation: 'slide_from_bottom',
          }}
        />
      </Stack>
    </>
  )
}

