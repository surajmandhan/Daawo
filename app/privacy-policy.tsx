import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Animated, Dimensions, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../constants/colors';

const { width } = Dimensions.get('window');

export default function PrivacyPolicyScreen() {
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
          <Text style={styles.headerTitle}>Privacy Policy</Text>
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
            <Ionicons name="shield-checkmark" size={40} color={Colors.primary} />
          </View>
          <Text style={styles.mainTitle}>Privacy Policy</Text>
          <Text style={styles.lastUpdated}>Last updated: April 2026</Text>
        </View>

        <Text style={styles.introText}>
          We respect your privacy and are committed to protecting any information you share while using this application.
        </Text>

        <Section icon="list" title="1. Information We Collect">
          <Text style={styles.paragraph}>
            We do not collect unnecessary personal data. However, we may collect limited information such as:
          </Text>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <Ionicons name="search" size={14} color={Colors.primary} />
              <Text style={styles.bulletText}>Search history within the app</Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="phone-portrait-outline" size={14} color={Colors.primary} />
              <Text style={styles.bulletText}>Device information (for performance improvement)</Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="chatbox-ellipses-outline" size={14} color={Colors.primary} />
              <Text style={styles.bulletText}>User-submitted requests (like movie requests or support messages)</Text>
            </View>
          </View>
        </Section>

        <Section icon="settings-outline" title="2. How We Use Information">
          <Text style={styles.paragraph}>The information collected is used only to:</Text>
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <Ionicons name="rocket-outline" size={14} color={Colors.primary} />
              <Text style={styles.bulletText}>Improve app performance and user experience</Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="help-buoy-outline" size={14} color={Colors.primary} />
              <Text style={styles.bulletText}>Process movie requests and support queries</Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="bug-outline" size={14} color={Colors.primary} />
              <Text style={styles.bulletText}>Fix bugs and technical issues</Text>
            </View>
          </View>
          <Text style={[styles.paragraph, { marginTop: 10, fontWeight: '600' }]}>
            We do not sell, trade, or share your personal data with third parties.
          </Text>
        </Section>

        <Section icon="film-outline" title="3. Movie & Content Info">
          <Text style={styles.paragraph}>
            All movie data displayed in this app is collected from publicly available and verified sources. We do not host or distribute copyrighted video content.
          </Text>
        </Section>

        <Section icon="globe-outline" title="4. Third-Party Services">
          <Text style={styles.paragraph}>
            The app may use third-party services for analytics or performance monitoring. These services follow their own privacy policies.
          </Text>
        </Section>

        <Section icon="lock-closed-outline" title="5. Security">
          <Text style={styles.paragraph}>
            We take reasonable measures to protect your data, but no system is 100% secure.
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
