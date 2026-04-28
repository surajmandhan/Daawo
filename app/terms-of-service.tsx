import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Animated, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../constants/colors';

export default function TermsOfServiceScreen() {
  const router = useRouter();
  const scrollY = React.useRef(new Animated.Value(0)).current;

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const Section = ({ icon, title, children }: { icon: any, title: string, children: React.ReactNode }) => (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <View style={styles.iconWrapper}>
          <Ionicons name={icon} size={20} color={Colors.primary} />
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.sectionContent}>
        {children}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Animated Header */}
      <View style={styles.header}>
        <Animated.View style={[styles.headerBg, { opacity: headerOpacity }]} />
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Terms of Service</Text>
        </View>
      </View>

      <Animated.ScrollView 
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={{ height: 110 }} />
        
        <View style={styles.heroSection}>
          <View style={styles.heroIconCircle}>
            <Ionicons name="document-text" size={40} color={Colors.primary} />
          </View>
          <Text style={styles.mainTitle}>Terms of Service</Text>
          <Text style={styles.lastUpdated}>Last updated: April 2026</Text>
        </View>

        <Text style={styles.introText}>
          By using this application, you agree to the following terms and conditions.
        </Text>

        <Section icon="hand-left-outline" title="1. Use of the App">
          <Text style={styles.paragraph}>
            This app is intended for personal, non-commercial use only. Users must not misuse the platform or attempt to harm its functionality.
          </Text>
        </Section>

        <Section icon="checkmark-done-circle-outline" title="2. Content Accuracy">
          <Text style={styles.paragraph}>
            We aim to provide accurate movie information, but we do not guarantee that all data (such as release dates or cast details) is always 100% error-free.
          </Text>
        </Section>

        <Section icon="paper-plane-outline" title="3. User Requests">
          <Text style={styles.paragraph}>
            Users can submit movie requests or report issues. We reserve the right to accept or reject any request.
          </Text>
        </Section>

        <Section icon="close-circle-outline" title="4. Prohibited Activity">
          <Text style={styles.paragraph}>You agree not to:</Text>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <Ionicons name="alert-circle-outline" size={14} color={Colors.primary} />
              <Text style={styles.bulletText}>Misuse the app for illegal purposes</Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="hammer-outline" size={14} color={Colors.primary} />
              <Text style={styles.bulletText}>Attempt to hack or disrupt services</Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="mail-unread-outline" size={14} color={Colors.primary} />
              <Text style={styles.bulletText}>Submit harmful or spam content</Text>
            </View>
          </View>
        </Section>

        <Section icon="shield-outline" title="5. Limitation of Liability">
          <Text style={styles.paragraph}>
            We are not responsible for any loss or damage caused by the use of this app.
          </Text>
        </Section>

        <Section icon="refresh-outline" title="6. Changes to Terms">
          <Text style={styles.paragraph}>
            We may update these terms at any time. Continued use of the app means you accept the updated terms.
          </Text>
        </Section>

        <Section icon="mail-outline" title="📩 Contact">
          <Text style={styles.paragraph}>
            If you have any questions regarding Privacy Policy or Terms, please use the Help & Support section in the app.
          </Text>
        </Section>

        <View style={styles.footer}>
          <Image source={require('../assets/images/daawo_logo.png')} style={styles.footerLogo} resizeMode="contain" />
          <Text style={styles.footerText}>Thank you for using Daawo 🎬</Text>
        </View>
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
    paddingTop: 56,
  },
  headerBg: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.background },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
    zIndex: 1,
  },
  headerTitle: { color: Colors.text, fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 60 },
  
  heroSection: { alignItems: 'center', marginVertical: 30 },
  heroIconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primary + '15', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  mainTitle: { color: Colors.text, fontSize: 32, fontWeight: '900', letterSpacing: -1 },
  lastUpdated: { color: Colors.textMuted, fontSize: 13, marginTop: 4 },
  
  introText: { color: Colors.textSecondary, fontSize: 16, lineHeight: 24, textAlign: 'center', paddingHorizontal: 10, marginBottom: 30 },
  
  sectionContainer: { backgroundColor: Colors.card, borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: Colors.border },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, gap: 12 },
  iconWrapper: { width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.primary + '10', justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  sectionContent: { paddingLeft: 2 },
  paragraph: { color: Colors.textSecondary, fontSize: 14, lineHeight: 22 },
  
  bulletList: { marginTop: 12, gap: 10 },
  bulletItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bulletText: { flex: 1, color: Colors.textSecondary, fontSize: 14, lineHeight: 20 },
  
  footer: { marginTop: 40, alignItems: 'center', paddingVertical: 30, borderTopWidth: 1, borderTopColor: Colors.border },
  footerLogo: { width: 100, height: 32, marginBottom: 12, opacity: 0.8 },
  footerText: { color: Colors.primary, fontSize: 15, fontWeight: '700' },
});
