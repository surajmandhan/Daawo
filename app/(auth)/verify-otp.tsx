import { ThemedText } from '../../components/themed-text'
import { ThemedView } from '../../components/themed-view'
import { useLocalSearchParams, useRouter } from 'expo-router'
import React, { useState } from 'react'
import { Pressable, StyleSheet, TextInput, View, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native'
import { supabase } from '../../lib/supabase'
import { Ionicons } from '@expo/vector-icons'

export default function VerifyOTP() {
  const router = useRouter()
  const { email, type } = useLocalSearchParams<{ email: string, type: string }>()
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)

  async function verifyOTP() {
    if (!token) {
      Alert.alert('Error', 'Please enter the verification code')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.verifyOtp({
      email: email as string,
      token,
      type: (type as any) || 'signup',
    })

    if (error) {
      Alert.alert('Error', error.message)
    } else {
      Alert.alert('Success', 'Email verified successfully!')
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
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </Pressable>

        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            Verify Email
          </ThemedText>
          <ThemedText style={styles.subtitle}>
            Enter the 6-digit code sent to {email}
          </ThemedText>
        </View>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <ThemedText style={styles.label}>Verification Code</ThemedText>
            <View style={styles.inputWrapper}>
              <Ionicons name="keypad-outline" size={20} color="#666" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={token}
                placeholder="000000"
                placeholderTextColor="#666"
                onChangeText={setToken}
                keyboardType="number-pad"
                maxLength={6}
              />
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.button,
              (loading || token.length < 6) && styles.buttonDisabled,
              pressed && styles.buttonPressed,
            ]}
            onPress={verifyOTP}
            disabled={loading || token.length < 6}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText style={styles.buttonText}>Verify & Continue</ThemedText>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <ThemedText style={styles.footerText}>Didn't receive code? </ThemedText>
          <Pressable onPress={() => Alert.alert('Info', 'Resend feature coming soon')}>
            <ThemedText style={styles.linkText}>Resend</ThemedText>
          </Pressable>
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
  backButton: {
    position: 'absolute',
    top: 60,
    left: 24,
    zIndex: 1,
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
    lineHeight: 22,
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
    fontSize: 24,
    letterSpacing: 8,
    flex: 1,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#1F80E0',
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  buttonPressed: {
    opacity: 0.8,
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
    marginTop: 40,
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
})
