import { Image } from 'expo-image';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image as RNImage, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

interface CropEditorProps {
    imageUri: string;
    onCrop: (uri: string) => void;
    onCancel: () => void;
}

export default function CropEditor({ imageUri, onCrop, onCancel }: CropEditorProps) {
    const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
    const [containerSize, setContainerSize] = useState<{ width: number; height: number } | null>(null);
    const [processing, setProcessing] = useState(false);

    // Box state (normalized to container coordinates)
    // Start with a default box size
    const boxX = useSharedValue(50);
    const boxY = useSharedValue(100);
    const boxW = useSharedValue(200);
    const boxH = useSharedValue(200);

    useEffect(() => {
        // Get actual image size
        RNImage.getSize(imageUri, (width: number, height: number) => {
            setImageSize({ width, height });
        }, (e: any) => {
            console.log("Failed to get size", e);
        });
    }, [imageUri]);

    // Gestures
    const pan = Gesture.Pan()
        .onChange((e) => {
            boxX.value += e.changeX;
            boxY.value += e.changeY;
        });

    const pinch = Gesture.Pinch()
        .onChange((e) => {
            // Scale width and height relative to center
            // This is a simplified scale. A proper one would keep the focal point.
            // But for a crop box, center scaling is okay.
            const scale = e.scaleChange;
            const newW = boxW.value * scale;
            const newH = boxH.value * scale;

            // Update position to keep centered
            const deltaW = newW - boxW.value;
            const deltaH = newH - boxH.value;

            boxX.value -= deltaW / 2;
            boxY.value -= deltaH / 2;
            boxW.value = newW;
            boxH.value = newH;
        });

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: boxX.value },
            { translateY: boxY.value },
        ],
        width: boxW.value,
        height: boxH.value,
    }));

    const handleDone = async () => {
        if (!imageSize || !containerSize) return;
        setProcessing(true);

        try {
            // Calculate crop coordinates
            // We need to map the box (in container coordinates) to the image (in actual pixels).
            // First determine how the image is fitted in the container ('contain' mode).

            const imageRatio = imageSize.width / imageSize.height;
            const containerRatio = containerSize.width / containerSize.height;

            let renderedW, renderedH, offsetX, offsetY, inputScale;

            if (containerRatio > imageRatio) {
                // Container is wider than image -> Image is fit by height
                renderedH = containerSize.height;
                renderedW = renderedH * imageRatio;
                inputScale = imageSize.height / renderedH;
                offsetX = (containerSize.width - renderedW) / 2;
                offsetY = 0;
            } else {
                // Container is taller than image -> Image is fit by width
                renderedW = containerSize.width;
                renderedH = renderedW / imageRatio;
                inputScale = imageSize.width / renderedW;
                offsetX = 0;
                offsetY = (containerSize.height - renderedH) / 2;
            }

            // Box relative to the rendered image
            const cropX = (boxX.value - offsetX) * inputScale;
            const cropY = (boxY.value - offsetY) * inputScale;
            const cropW = boxW.value * inputScale;
            const cropH = boxH.value * inputScale;

            // Constraint check (optional, but good)
            // Ensure we don't crop outside bounds
            const finalX = Math.max(0, cropX);
            const finalY = Math.max(0, cropY);
            const finalW = Math.min(imageSize.width - finalX, cropW);
            const finalH = Math.min(imageSize.height - finalY, cropH);

            const result = await manipulateAsync(
                imageUri,
                [
                    { crop: { originX: finalX, originY: finalY, width: finalW, height: finalH } }
                ],
                { compress: 1, format: SaveFormat.PNG }
            );

            onCrop(result.uri);

        } catch (e: any) {
            console.error("Crop failed", e);
            alert("Crop failed: " + e.message);
            setProcessing(false);
        }
    };

    return (
        <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000' }}>
            <View
                style={{ flex: 1 }}
                onLayout={(e) => setContainerSize(e.nativeEvent.layout)}
            >
                <Image
                    source={{ uri: imageUri }}
                    style={{ flex: 1 }}
                    contentFit="contain"
                    onLoad={(e) => {
                        // Fallback source size
                        if (!imageSize) setImageSize(e.source)
                    }}
                />

                {/* Darken overlay around the crop box? Complex to do with just one view.
                Instead, we just show the crop box clearly. 
            */}

                <GestureDetector gesture={Gesture.Simultaneous(pan, pinch)}>
                    <Animated.View style={[styles.cropBox, animatedStyle]}>
                        {/* Grid lines */}
                        <View style={styles.gridRow} />
                        <View style={styles.gridRow} />
                        <View style={styles.gridCol} />
                        <View style={styles.gridCol} />

                        {/* Corner Handles (Visual only) */}
                        <View style={[styles.handle, styles.tl]} />
                        <View style={[styles.handle, styles.tr]} />
                        <View style={[styles.handle, styles.bl]} />
                        <View style={[styles.handle, styles.br]} />
                    </Animated.View>
                </GestureDetector>

                {/* Instruction Text */}
                <View style={styles.instructionOverlay}>
                    <Text style={styles.instructionText}>Drag and PINCH to adjust selection</Text>
                </View>

                {/* Buttons */}
                <View style={styles.buttonRow}>
                    <TouchableOpacity onPress={onCancel} style={[styles.btn, styles.cancelBtn]}>
                        <Text style={styles.btnText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleDone} style={[styles.btn, styles.doneBtn]} disabled={processing}>
                        {processing ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Verify Selection</Text>}
                    </TouchableOpacity>
                </View>
            </View>
        </GestureHandlerRootView>
    );
}

const styles = StyleSheet.create({
    cropBox: {
        position: 'absolute',
        borderWidth: 2,
        borderColor: '#fff',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    gridRow: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        top: '33%',
    },
    gridCol: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        left: '33%',
    },
    handle: {
        position: 'absolute',
        width: 10,
        height: 10,
        backgroundColor: '#fff',
        borderRadius: 5,
    },
    tl: { top: -5, left: -5 },
    tr: { top: -5, right: -5 },
    bl: { bottom: -5, left: -5 },
    br: { bottom: -5, right: -5 },

    instructionOverlay: {
        position: 'absolute',
        top: 50,
        alignSelf: 'center',
        backgroundColor: 'rgba(0,0,0,0.6)',
        padding: 8,
        borderRadius: 8,
    },
    instructionText: { color: '#fff' },

    buttonRow: {
        position: 'absolute',
        bottom: 40,
        flexDirection: 'row',
        width: '100%',
        justifyContent: 'space-around',
        paddingHorizontal: 20,
    },
    btn: {
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        minWidth: 100,
        alignItems: 'center',
    },
    cancelBtn: { backgroundColor: '#ef4444' },
    doneBtn: { backgroundColor: '#4ade80' },
    btnText: { color: '#fff', fontWeight: 'bold' }
});
