import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import LottieView from 'lottie-react-native';
import React, { useEffect, useState } from 'react';
import { Animated, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/colors';

const ONBOARDING_KEY = 'HAS_FINISHED_ONBOARDING';

export default function OnboardingScreen() {
  const router = useRouter();
  const [step, setStep] = useState<'splash' | 'onboarding' | 'checking'>('checking');
  const [onboardingStep, setOnboardingStep] = useState(0);
  const fadeAnim = new Animated.Value(0);

  const onboardingData = [
    {
      title: "Unlimited Movies\n& TV Shows",
      subtitle: "Watch anywhere. Cancel anytime. Join the Daawo community today.",
      image: require('../assets/images/on boarding 1.json'),
    },
    {
      title: "Premium High Quality\nStreaming",
      subtitle: "Stream your favorite movies and shows in stunning HD without any interruptions.",
      image: require('../assets/images/deep drive.json'),
    },
    {
      title: "Personalized\nWatchlist",
      subtitle: "Create a list of movies you want to watch later and never miss a hit.",
      image: require('../assets/images/My watchlist.json'),
    }
  ];

  const [hasFinishedOnboarding, setHasFinishedOnboarding] = useState<boolean | null>(null);

  useEffect(() => {
    checkOnboardingStatus();
  }, []);

  const checkOnboardingStatus = async () => {
    try {
      const value = await AsyncStorage.getItem(ONBOARDING_KEY);
      setHasFinishedOnboarding(value === 'true');
    } catch (e) {
      setHasFinishedOnboarding(false);
    }
    setStep('splash');
  };

  useEffect(() => {
    if (step === 'splash') {
      const timer = setTimeout(() => {
        // Fallback: If still null after 3s, default to showing onboarding
        if (hasFinishedOnboarding === true) {
          router.replace('/(tabs)');
        } else {
          setStep('onboarding');
        }
      }, 3000);
      return () => clearTimeout(timer);
    } else if (step === 'onboarding') {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start();
    }
  }, [step, onboardingStep, hasFinishedOnboarding]);

  const finishOnboarding = async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
      router.replace('/(tabs)');
    } catch (e) {
      router.replace('/(tabs)');
    }
  };

  const handleNext = () => {
    if (onboardingStep < onboardingData.length - 1) {
      fadeAnim.setValue(0);
      setOnboardingStep(onboardingStep + 1);
    } else {
      finishOnboarding();
    }
  };

  const handleSkip = () => {
    finishOnboarding();
  };

  if (step === 'splash' || step === 'checking') {
    return (
      <View style={styles.splashContainer}>
        <StatusBar barStyle="light-content" />
        <LottieView
          source={require('../assets/images/daawo-black.json')}
          autoPlay
          loop={false}
          style={styles.splashLottie}
          resizeMode="contain"
        />
      </View>
    );
  }

  const currentOnboarding = onboardingData[onboardingStep];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Top half for Animation */}
      <View style={styles.animationContainer}>
        <LottieView
          key={`lottie-${onboardingStep}`}
          source={currentOnboarding.image}
          autoPlay
          loop
          style={styles.onboardingLottie}
        />
      </View>

      <LinearGradient
        colors={Colors.gradient.dark}
        style={styles.gradient}
      >
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          <View style={styles.pagination}>
            {onboardingData.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  onboardingStep === i ? styles.activeDot : null
                ]}
              />
            ))}
          </View>

          <Text style={styles.title}>{currentOnboarding.title}</Text>
          <Text style={styles.subtitle}>{currentOnboarding.subtitle}</Text>

          <View style={styles.buttonContainer}>
            {onboardingStep < onboardingData.length - 1 && (
              <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                <Text style={styles.skipText}>Skip</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.button,
                onboardingStep === onboardingData.length - 1 ? { width: '100%' } : { width: '70%' }
              ]}
              onPress={handleNext}
            >
              <Text style={styles.buttonText}>
                {onboardingStep === onboardingData.length - 1 ? "Get Started" : "Next"}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  splashContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashLottie: {
    width: '70%',
    height: '70%'
  },
  animationContainer: {
    height: '50%',
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  onboardingLottie: {
    width: '90%',
    height: '90%',
    marginTop: 80,
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 30,
  },
  content: {
    alignItems: 'center',
    gap: 16,
  },
  pagination: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  activeDot: {
    width: 24,
    backgroundColor: Colors.primary,
  },
  title: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 36,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  button: {
    backgroundColor: Colors.primary,
    height: 50,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  skipButton: {
    paddingHorizontal: 20,
  },
  skipText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    fontWeight: '700',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
