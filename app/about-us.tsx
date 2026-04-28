import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image, TouchableOpacity,
  Dimensions, StatusBar, Animated, Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../constants/colors';

const { width } = Dimensions.get('window');

export default function AboutUsScreen() {
  const router = useRouter();
  const scrollY = React.useRef(new Animated.Value(0)).current;

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const openLink = (url: string) => {
    Linking.openURL(url);
  };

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
          <Text style={styles.headerTitle}>About Us</Text>
        </View>
      </View>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
      >
        <View style={styles.profileSection}>
          <LinearGradient
            colors={[Colors.primary + '30', 'transparent']}
            style={styles.profileGradient}
          />
          <View style={styles.imageContainer}>
            <Image
              source={{ uri: 'https://media.licdn.com/dms/image/v2/D5603AQFmAVsnVR3yMg/profile-displayphoto-crop_800_800/B56ZnaKp5CKAAI-/0/1760301851719?e=1778112000&v=beta&t=zd8SSji112kkgK6yKwQBOK7Hg9-S6QA_Q6K_yfS1R6Y' }}
              style={styles.profileImage}
            />
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
            </View>
          </View>
          
          <Text style={styles.name}>Suraj Mandhan</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>IT Software Engineer</Text>
          </View>
          
          <Text style={styles.intro}>
            Hi, I’m Suraj Mandhan, an IT Software Engineer and a passionate movie enthusiast.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons name="rocket-outline" size={24} color={Colors.primary} />
            <Text style={styles.sectionTitle}>Why I Built This App</Text>
          </View>
          <Text style={styles.cardText}>
            To solve the problem of scattered movie details and fake trailers, I created this platform where everything is available in one place, clean and reliable.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons name="sparkles-outline" size={24} color={Colors.primary} />
            <Text style={styles.sectionTitle}>What You'll Find Here</Text>
          </View>
          
          <View style={styles.featureList}>
            {[
              { icon: 'film-outline', text: 'Complete movie details' },
              { icon: 'calendar-outline', text: 'Accurate release dates' },
              { icon: 'people-outline', text: 'Full cast & crew information' },
              { icon: 'person-circle-outline', text: 'Detailed actor profiles' },
              { icon: 'play-circle-outline', text: 'Only real and official trailers' },
              { icon: 'search-outline', text: 'Simple & user-friendly search' },
            ].map((item, index) => (
              <View key={index} style={styles.featureItem}>
                <Ionicons name={item.icon as any} size={18} color={Colors.textSecondary} />
                <Text style={styles.featureText}>{item.text}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons name="eye-outline" size={24} color={Colors.primary} />
            <Text style={styles.sectionTitle}>My Vision</Text>
          </View>
          <Text style={styles.cardText}>
            Providing a trusted platform where movie lovers can explore content without confusion, misinformation, or fake trailers.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons name="share-social-outline" size={24} color={Colors.primary} />
            <Text style={styles.sectionTitle}>Connect With Me</Text>
          </View>
          
          <View style={styles.socialRow}>
            <TouchableOpacity 
              style={styles.socialBtn} 
              onPress={() => openLink('https://in.linkedin.com/in/suraj-parkash-mandhan-556a61246')}
            >
              <Ionicons name="logo-linkedin" size={24} color="#0077b5" />
              <Text style={styles.socialText}>LinkedIn</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.socialBtn} 
              onPress={() => openLink('https://www.instagram.com/suraj.mandhan/')}
            >
              <Ionicons name="logo-instagram" size={24} color="#e4405f" />
              <Text style={styles.socialText}>Instagram</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Made with ❤️ by Suraj Mandhan</Text>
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
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 12,
    zIndex: 1,
  },
  headerTitle: { color: Colors.text, fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  scrollContent: { paddingTop: 120, paddingHorizontal: 16 },
  
  profileSection: { alignItems: 'center', marginBottom: 30 },
  profileGradient: { ...StyleSheet.absoluteFillObject, height: 200, borderRadius: 100, transform: [{ scale: 1.5 }], opacity: 0.5 },
  imageContainer: { position: 'relative', marginBottom: 16 },
  profileImage: { width: 120, height: 120, borderRadius: 60, borderWidth: 3, borderColor: Colors.primary },
  verifiedBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#fff', borderRadius: 12 },
  
  name: { color: Colors.text, fontSize: 26, fontWeight: '800', marginBottom: 6 },
  roleBadge: { backgroundColor: Colors.card, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginBottom: 16 },
  roleText: { color: Colors.primary, fontSize: 13, fontWeight: '700' },
  intro: { color: Colors.textSecondary, fontSize: 15, textAlign: 'center', lineHeight: 22, paddingHorizontal: 20 },
  
  card: { backgroundColor: Colors.card, borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: Colors.border },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  sectionTitle: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  cardText: { color: Colors.textSecondary, fontSize: 14, lineHeight: 22 },
  
  featureList: { gap: 12 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureText: { color: Colors.textSecondary, fontSize: 14 },
  
  socialRow: { flexDirection: 'row', gap: 16, marginTop: 4 },
  socialBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.border, paddingVertical: 12, borderRadius: 12 },
  socialText: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  
  footer: { alignItems: 'center', marginTop: 20, marginBottom: 20 },
  footerText: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
});
