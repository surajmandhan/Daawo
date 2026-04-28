import React, { useState, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, Dimensions, StatusBar } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import YoutubeIframe from 'react-native-youtube-iframe';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [playing, setPlaying] = useState(false); // Start false, play after ready

  const onStateChange = useCallback((state: string) => {
    if (state === 'ended') router.back();
  }, [router]);

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* Back Button */}
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Ionicons name="close" size={26} color="#fff" />
      </TouchableOpacity>

      <View style={styles.playerWrap}>
        <YoutubeIframe
          height={width * (9 / 16)}
          width={width}
          play={playing}
          videoId={id}
          onChangeState={onStateChange}
          forceAndroidAutoplay={true}
          onReady={() => setPlaying(true)} // Auto-play as soon as player is ready
          initialPlayerParams={{
            autoplay: 1,
            controls: 1,
            modestbranding: 1,
            rel: 0,
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  playerWrap: {
    width: '100%',
    alignItems: 'center',
  },
  backBtn: {
    position: 'absolute',
    top: 44,
    right: 16,
    zIndex: 100,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
