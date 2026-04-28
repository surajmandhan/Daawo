import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Animated, StatusBar, Dimensions, ActivityIndicator, Alert, Modal,
  KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { searchMovies } from '../services/tmdb';

const { width, height } = Dimensions.get('window');

type RequestType = 'Contact' | 'Movie' | 'Issue' | 'Other';

const REQUEST_TYPES: { id: RequestType; label: string; icon: any }[] = [
  { id: 'Contact', label: 'Contact Us', icon: 'mail-outline' },
  { id: 'Movie', label: 'Request a Movie', icon: 'film-outline' },
  { id: 'Issue', label: 'Report an Issue', icon: 'warning-outline' },
  { id: 'Other', label: 'Other', icon: 'chatbox-ellipses-outline' },
];

export default function HelpSupportScreen() {
  const router = useRouter();
  const [requestType, setRequestType] = useState<RequestType>('Contact');
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMovie, setSelectedMovie] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;

  // Animation values
  const dropdownAnim = useRef(new Animated.Value(0)).current;

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (searchQuery.trim() && requestType === 'Movie') {
        const results = await searchMovies(searchQuery);
        setSuggestions(results.slice(0, 5));
      } else {
        setSuggestions([]);
      }
    };

    const delayDebounceFn = setTimeout(() => {
      fetchSuggestions();
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, requestType]);

  const toggleDropdown = () => {
    if (showDropdown) {
      Animated.timing(dropdownAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setShowDropdown(false));
    } else {
      setShowDropdown(true);
      Animated.timing(dropdownAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleTypeSelect = (type: RequestType) => {
    setRequestType(type);
    setSelectedMovie(null);
    setSearchQuery('');
    setMessage('');
    toggleDropdown();
  };

  const isFormValid = () => {
    if (requestType === 'Movie') {
      return !!selectedMovie;
    }
    return message.trim().length > 0;
  };

  const handleSubmit = () => {
    if (!isFormValid()) return;

    setLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      let successMsg = "Thank you! Your request has been submitted successfully. We will review it and get back to you soon.";
      
      if (requestType === 'Movie') {
        successMsg = "Your movie request has been received! We'll try to add it soon.";
      } else if (requestType === 'Issue') {
        successMsg = "Thanks for reporting the issue. Our team will look into it shortly.";
      }

      Alert.alert(
        "Request Submitted",
        successMsg,
        [{ text: "OK", onPress: () => router.back() }]
      );
    }, 1500);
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
          <Text style={styles.headerTitle}>Help & Support</Text>
        </View>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <Animated.ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
        >
          {/* Step 1: Select Request Type */}
          <View style={styles.section}>
            <Text style={styles.label}>Select Request Type</Text>
            <TouchableOpacity 
              style={styles.dropdownSelector} 
              onPress={toggleDropdown}
              activeOpacity={0.8}
            >
              <View style={styles.dropdownValueContainer}>
                <Ionicons 
                  name={REQUEST_TYPES.find(t => t.id === requestType)?.icon} 
                  size={20} 
                  color={Colors.primary} 
                />
                <Text style={styles.dropdownValueText}>
                  {REQUEST_TYPES.find(t => t.id === requestType)?.label}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Conditional Fields */}
          <View style={styles.section}>
            {requestType === 'Movie' ? (
              <View>
                <Text style={styles.label}>Search Movie Name</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="search" size={20} color={Colors.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Search movie name..."
                    placeholderTextColor={Colors.textMuted}
                    value={selectedMovie ? selectedMovie.title : searchQuery}
                    onChangeText={(txt) => {
                      setSearchQuery(txt);
                      setSelectedMovie(null);
                    }}
                  />
                  {(searchQuery || selectedMovie) && (
                    <TouchableOpacity onPress={() => { setSearchQuery(''); setSelectedMovie(null); }}>
                      <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>
                
                {suggestions.length > 0 && !selectedMovie && (
                  <View style={styles.suggestionsContainer}>
                    {suggestions.map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        style={styles.suggestionItem}
                        onPress={() => {
                          setSelectedMovie(item);
                          setSearchQuery('');
                          Keyboard.dismiss();
                        }}
                      >
                        <Ionicons name="film-outline" size={18} color={Colors.primary} />
                        <View>
                          <Text style={styles.suggestionText}>{item.title || item.name}</Text>
                          <Text style={styles.suggestionSubText}>{item.release_date?.substring(0, 4) || 'Unknown Year'}</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <Text style={[styles.label, { marginTop: 20 }]}>Additional Details (Optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Any specific version or detail?"
                  placeholderTextColor={Colors.textMuted}
                  multiline
                  numberOfLines={4}
                  value={message}
                  onChangeText={setMessage}
                />
              </View>
            ) : (
              <View>
                <Text style={styles.label}>
                  {requestType === 'Issue' ? 'Describe the issue you faced' : 'Message'}
                </Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder={requestType === 'Issue' ? "Describe the issue you faced..." : "How can we help you?"}
                  placeholderTextColor={Colors.textMuted}
                  multiline
                  numberOfLines={6}
                  value={message}
                  onChangeText={setMessage}
                />
              </View>
            )}
          </View>

          {/* Submit Button */}
          <TouchableOpacity 
            style={[styles.submitBtn, (!isFormValid() || loading) && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={loading || !isFormValid()}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <View style={styles.submitBtnContent}>
                <Text style={styles.submitBtnText}>Submit Request</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </View>
            )}
          </TouchableOpacity>

          {/* Info Box */}
          <View style={styles.infoBox}>
            <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primary} />
            <Text style={styles.infoBoxText}>
              Your requests are processed securely and our team will get back to you within 24 hours.
            </Text>
          </View>
          
          <View style={{ height: 100 }} />
        </Animated.ScrollView>
      </KeyboardAvoidingView>

      {/* Custom Dropdown Modal */}
      <Modal
        visible={showDropdown}
        transparent
        animationType="fade"
        onRequestClose={toggleDropdown}
      >
        <TouchableWithoutFeedback onPress={toggleDropdown}>
          <View style={styles.modalOverlay}>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.7)' }]} />
            <Animated.View 
              style={[
                styles.dropdownContent,
                {
                  opacity: dropdownAnim,
                  transform: [{
                    translateY: dropdownAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, 0]
                    })
                  }]
                }
              ]}
            >
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownTitle}>Select Type</Text>
                <TouchableOpacity onPress={toggleDropdown}>
                  <Ionicons name="close" size={24} color={Colors.text} />
                </TouchableOpacity>
              </View>
              {REQUEST_TYPES.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.dropdownItem,
                    requestType === item.id && styles.dropdownItemActive
                  ]}
                  onPress={() => handleTypeSelect(item.id)}
                >
                  <View style={styles.dropdownItemLeft}>
                    <Ionicons 
                      name={item.icon} 
                      size={20} 
                      color={requestType === item.id ? '#fff' : Colors.textSecondary} 
                    />
                    <Text style={[
                      styles.dropdownItemText,
                      requestType === item.id && styles.dropdownItemTextActive
                    ]}>
                      {item.label}
                    </Text>
                  </View>
                  {requestType === item.id && (
                    <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  )}
                </TouchableOpacity>
              ))}
            </Animated.View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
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
  scrollContent: { paddingTop: 120, paddingHorizontal: 20 },
  
  section: { marginBottom: 28 },
  label: { color: Colors.text, fontSize: 14, fontWeight: '700', marginBottom: 10, marginLeft: 4, opacity: 0.8 },
  
  dropdownSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  dropdownValueContainer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dropdownValueText: { color: Colors.text, fontSize: 16, fontWeight: '600' },
  
  inputWrapper: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: Colors.card, 
    borderRadius: 16, 
    paddingHorizontal: 16, 
    borderWidth: 1, 
    borderColor: 'rgba(255,255,255,0.08)' 
  },
  inputIcon: { marginRight: 10 },
  input: { 
    flex: 1, 
    color: Colors.text, 
    fontSize: 15, 
    paddingVertical: 14, 
    backgroundColor: 'transparent',
  },
  textArea: { 
    height: 120, 
    textAlignVertical: 'top', 
    backgroundColor: Colors.card, 
    borderRadius: 16, 
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginTop: 0
  },
  
  suggestionsContainer: { 
    backgroundColor: Colors.card, 
    borderRadius: 16, 
    marginTop: 8, 
    borderWidth: 1, 
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10
  },
  suggestionItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 14, 
    gap: 12, 
    borderBottomWidth: 1, 
    borderBottomColor: 'rgba(255,255,255,0.05)' 
  },
  suggestionText: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  suggestionSubText: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  
  submitBtn: { 
    backgroundColor: Colors.primary, 
    height: 56,
    borderRadius: 18, 
    alignItems: 'center', 
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
    marginTop: 10
  },
  submitBtnContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  submitBtnDisabled: { backgroundColor: 'rgba(255,255,255,0.05)', shadowOpacity: 0, elevation: 0 },
  submitBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  
  infoBox: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 14, 
    backgroundColor: 'rgba(0,180,216,0.05)', 
    padding: 16, 
    borderRadius: 18, 
    marginTop: 32,
    borderWidth: 1,
    borderColor: 'rgba(0,180,216,0.1)',
  },
  infoBoxText: { color: Colors.textSecondary, fontSize: 13, flex: 1, lineHeight: 18, fontWeight: '500' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
    paddingBottom: 40,
    paddingHorizontal: 20
  },
  dropdownContent: {
    backgroundColor: '#1A1D1F',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  dropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 4
  },
  dropdownTitle: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 16,
    marginBottom: 8,
  },
  dropdownItemActive: { backgroundColor: Colors.primary },
  dropdownItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  dropdownItemText: { color: Colors.textSecondary, fontSize: 16, fontWeight: '600' },
  dropdownItemTextActive: { color: '#fff' },
});
