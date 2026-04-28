import { ThemedText } from '../../components/themed-text'
import { ThemedView } from '../../components/themed-view'
import { Link, useRouter } from 'expo-router'
import React, { useState } from 'react'
import { Pressable, StyleSheet, TextInput, View, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native'
import { supabase } from '../../lib/supabase'
import { Colors } from '../../constants/colors'
import { Ionicons } from '@expo/vector-icons'
import AsyncStorage from '@react-native-async-storage/async-storage'

export default function SignIn() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [guestLoading, setGuestLoading] = useState(false)

  async function continueAsGuest() {
    setGuestLoading(true)
    try {
      await AsyncStorage.setItem('guest_mode', 'true')
      router.replace('/')
    } catch (e) {
      Alert.alert('Error', 'Could not continue as guest. Please try again.')
    } finally {
      setGuestLoading(false)
    }
  }

  async function signInWithEmail() {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    })

    if (error) {
      Alert.alert('Error', error.message)
    } else {
      router.replace('/')
    }
    setLoading(false)
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            Welcome Back
          </ThemedText>
          <ThemedText style={styles.subtitle}>
            Sign in to continue to DAAWO
          </ThemedText>
        </View>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <ThemedText style={styles.label}>Email Address</ThemedText>
            <View style={styles.inputWrapper}>
              <Ionicons name="mail-outline" size={20} color="#666" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                autoCapitalize="none"
                value={email}
                placeholder="Enter your email"
                placeholderTextColor="#666"
                onChangeText={setEmail}
                keyboardType="email-address"
              />
            </View>
          </View>

          <View style={styles.inputContainer}>
            <ThemedText style={styles.label}>Password</ThemedText>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={20} color="#666" style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={password}
                placeholder="Enter your password"
                placeholderTextColor="#666"
                secureTextEntry={!showPassword}
                onChangeText={setPassword}
              />
              <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                <Ionicons 
                  name={showPassword ? "eye-off-outline" : "eye-outline"} 
                  size={20} 
                  color="#666" 
                />
              </Pressable>
            </View>
          </View>

          <Pressable 
            onPress={() => router.push('/(auth)/forgot-password')} 
            style={styles.forgotPassword}
          >
            <ThemedText style={styles.forgotPasswordText}>Forgot Password?</ThemedText>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.button,
              (loading || !email || !password) && styles.buttonDisabled,
              pressed && styles.buttonPressed,
            ]}
            onPress={signInWithEmail}
            disabled={loading || !email || !password}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText style={styles.buttonText}>Sign In</ThemedText>
            )}
          </Pressable>
        </View>

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <ThemedText style={styles.dividerText}>OR</ThemedText>
          <View style={styles.dividerLine} />
        </View>

        {/* Guest button */}
        <Pressable
          style={({ pressed }) => [
            styles.guestButton,
            pressed && styles.guestButtonPressed,
            guestLoading && styles.buttonDisabled,
          ]}
          onPress={continueAsGuest}
          disabled={guestLoading}
        >
          {guestLoading ? (
            <ActivityIndicator color="#1F80E0" />
          ) : (
            <View style={styles.guestButtonContent}>
              <Ionicons name="person-outline" size={20} color="#1F80E0" />
              <ThemedText style={styles.guestButtonText}>Continue as Guest</ThemedText>
            </View>
          )}
        </Pressable>

        <View style={styles.footer}>
          <ThemedText style={styles.footerText}>Don't have an account? </ThemedText>
          <Link href="/(auth)/sign-up" asChild>
            <Pressable>
              <ThemedText style={styles.linkText}>Sign Up</ThemedText>
            </Pressable>
          </Link>
        </View>
      </ThemedView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    backgroundColor: '#030B17',
    justifyContent: 'center',
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
  },
  form: {
    gap: 20,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ccc',
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1D21',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    height: 50,
    color: '#fff',
    fontSize: 16,
    flex: 1,
  },
  eyeIcon: {
    padding: 8,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
  },
  forgotPasswordText: {
    color: '#1F80E0',
    fontSize: 14,
    fontWeight: '500',
  },
  button: {
    backgroundColor: '#1F80E0',
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#1F80E0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
    gap: 4,
  },
  footerText: {
    color: '#999',
    fontSize: 15,
  },
  linkText: {
    color: '#1F80E0',
    fontSize: 15,
    fontWeight: 'bold',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 28,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  dividerText: {
    color: '#555',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1,
  },
  guestButton: {
    height: 56,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#1F80E0',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    backgroundColor: 'rgba(31, 128, 224, 0.08)',
  },
  guestButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  guestButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  guestButtonText: {
    color: '#1F80E0',
    fontSize: 17,
    fontWeight: '600',
  },
})
