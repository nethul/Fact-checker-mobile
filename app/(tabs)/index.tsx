import { Image } from 'expo-image';
import { Platform, StyleSheet, Text, TouchableOpacity } from 'react-native';

import { HelloWave } from '@/components/hello-wave';
import ParallaxScrollView from '@/components/parallax-scroll-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { stopOverlay } from '../../services/OverlayModule';

export default function HomeScreen() {
  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#A1CEDC', dark: '#1D3D47' }}
      headerImage={
        <Image
          source={require('@/assets/images/partial-react-logo.png')}
          style={styles.reactLogo}
        />
      }>
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Fact Checker</ThemedText>
        <HelloWave />
      </ThemedView>
      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Step 1: Enable Overlay</ThemedText>
        <TouchableOpacity style={styles.button} onPress={() => {
          if (Platform.OS === 'android') {
            import('../../services/OverlayModule').then(m => {
              // Request permission first, then the user should start overlay? 
              // Or separate buttons? Let's chain them loosely or just ask user to click twice for now.
              // Better: Request permission, then start service. 
              // Since requestCapturePermission starts an activity, it might interrupt.
              // The activity finishes quickly.
              m.requestCapturePermission();
              setTimeout(() => m.startOverlay(), 1000); // Hacky delay
            });
          }
        }}>
          <Text style={styles.buttonText}>Enable Overlay (Grant Permission)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.stopButton]} onPress={stopOverlay}>
          <Text style={styles.buttonText}>Disable Overlay</Text>
        </TouchableOpacity>
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepContainer: {
    gap: 8,
    marginBottom: 8,
  },
  reactLogo: {
    height: 178,
    width: 290,
    bottom: 0,
    left: 0,
    position: 'absolute',
  },
  button: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center'
  },
  stopButton: {
    backgroundColor: "#FF3B30",
  },
  buttonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
