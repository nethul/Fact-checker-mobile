import { isActive, requestCapturePermission, startOverlay, stopOverlay } from '@/services/OverlayModule';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [isOverlayActive, setIsOverlayActive] = useState(false);

  // Check overlay status when app comes to foreground or screen is focused
  useFocusEffect(
    useCallback(() => {
      checkOverlayStatus();
      const subscription = AppState.addEventListener('change', nextAppState => {
        if (nextAppState === 'active') {
          checkOverlayStatus();
        }
      });

      return () => {
        subscription.remove();
      };
    }, [])
  );

  // Animation for the button
  const scaleValue = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let animation: Animated.CompositeAnimation;

    if (!isOverlayActive) {
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(scaleValue, {
            toValue: 1.1,
            duration: 1000,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.ease),
          }),
          Animated.timing(scaleValue, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.ease),
          }),
        ])
      );
      animation.start();
    } else {
      scaleValue.setValue(1);
    }

    return () => {
      if (animation) animation.stop();
    };
  }, [isOverlayActive]);

  const checkOverlayStatus = async () => {
    try {
      const active = await isActive();
      setIsOverlayActive(active);
    } catch (e) {
      console.log('Error checking overlay status:', e);
    }
  };

  const toggleOverlay = async () => {
    if (isOverlayActive) {
      stopOverlay();
      setIsOverlayActive(false);
    } else {
      await requestCapturePermission();
      setTimeout(() => {
        startOverlay();
        setIsOverlayActive(true);
      }, 500);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleVerify = () => {
    if (!text && !image) {
      alert('Please enter text or upload an image');
      return;
    }

    // Navigate to result screen with params
    router.push({
      pathname: '/result',
      params: {
        imageUri: image || '',
        textClaim: text || ''
      }
    });
  };



  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Verify claims with</Text>
        <Text style={styles.headerTitleHighlight}>confidence.</Text>

        <View style={styles.footer}>
          <Text style={styles.headerSubtitle}>Use "Sniffy" to verify claims in right inside your social media.</Text>
          <View style={styles.footerButtons}>
            <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
              <TouchableOpacity
                style={[styles.sniffyButton, !isOverlayActive && styles.sniffyButtonAsleep]}
                onPress={toggleOverlay}
                activeOpacity={0.8}
              >
                <Image
                  source={isOverlayActive
                    ? require('../../assets/images/sniffy_awake.png')
                    : require('../../assets/images/sniffy_asleep.png')
                  }
                  style={styles.sniffyImage}
                  contentFit="contain"
                />
              </TouchableOpacity>
            </Animated.View>
            <Text style={[styles.sniffyStatusText, { color: isOverlayActive ? '#4ade80' : '#ef4444' }]}>
              {isOverlayActive ? "Awake" : "Asleep"}
            </Text>
          </View>
        </View>
        <View style={styles.orContainer}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>OR</Text>
          <View style={styles.orLine} />
        </View>
        <Text style={styles.headerSubtitle}>
          Upload an image or paste text. We'll cross-reference millions of sources to separate fact from fiction.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Claim Analysis</Text>
        </View>

        <View style={styles.cardContent}>
          <TextInput
            style={styles.textInput}
            placeholder="Paste the text of the claim, rumor, or statement you want to verify here..."
            placeholderTextColor="#666"
            multiline
            textAlignVertical="top"
            value={text}
            onChangeText={setText}
          />

          <TouchableOpacity style={styles.uploadArea} onPress={pickImage}>
            {image ? (
              <Image source={{ uri: image }} style={styles.previewImage} contentFit="cover" />
            ) : (
              <View style={styles.uploadPlaceholder}>
                {/* Using a simple emoji or icon for now */}
                <Text style={{ fontSize: 30, color: '#6366f1' }}>☁️</Text>
                <Text style={styles.uploadText}>Click to upload an image</Text>
                <Text style={styles.uploadSubtext}>Screenshots, photos, or memes (max 5MB)</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.verifyButton} onPress={handleVerify} disabled={false}>
            <Text style={styles.verifyButtonText}>Verify Facts</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const markdownStyles = StyleSheet.create({
  body: { color: '#fff' },
  heading1: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  heading2: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  paragraph: { color: '#e2e8f0', fontSize: 16 },
  strong: { color: '#4ade80', fontWeight: 'bold' },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a', // Very dark blue bg
  },
  header: {
    padding: 24,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
  },
  headerTitleHighlight: {
    fontSize: 32,
    fontWeight: '800',
    color: '#818cf8', // Periwinkle/Purple highlight
    textAlign: 'center',
    marginBottom: 16,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: '90%',
  },
  card: {
    margin: 25,
    backgroundColor: '#1e293b', // Slate 800
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
    overflow: 'hidden',
  },
  orContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 16,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#334155',
  },
  cardHeader: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    alignItems: 'center',
  },
  cardTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cardContent: {
    padding: 20,
    gap: 20,
  },

  textInput: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    minHeight: 100,
    borderWidth: 1,
    borderColor: '#334155',
  },
  uploadArea: {
    height: 200,
    backgroundColor: '#0f172a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  uploadPlaceholder: {
    alignItems: 'center',
    gap: 8,
  },
  orText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  uploadText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  uploadSubtext: {
    color: '#64748b',
    fontSize: 14,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  verifyButton: {
    backgroundColor: '#334155',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    flexDirection: 'row',
    alignItems: 'center',
  },
  resultSection: {
    margin: 20,
    padding: 20,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4ade80',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  footerText: {
    color: '#94a3b8',
  },
  footerButtons: {
    alignItems: 'center',
    gap: 12,
  },
  overlayButton: {
    backgroundColor: '#0ea5e9',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  stopButton: {
    backgroundColor: '#ef4444',
  },
  overlayButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  sniffyButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1E293B', // Default dark bg, maybe transparent if image has bg
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#334155',
    // Shadow for "button" look
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    elevation: 8,
  },
  sniffyButtonAsleep: {
    backgroundColor: '#fff', // White background when asleep as requested
    borderColor: '#e2e8f0',
  },
  sniffyImage: {
    width: 60,
    height: 60,
  },
  sniffyStatusText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
