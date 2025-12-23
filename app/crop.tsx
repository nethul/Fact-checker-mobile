import CropEditor from '@/components/CropEditor';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export default function CropScreen() {
    const { filePath } = useLocalSearchParams();
    const router = useRouter();

    const handleCrop = (uri: string) => {
        // Navigate to result screen with the cropped image
        router.push({
            pathname: '/result',
            params: {
                imageUri: uri,
            }
        });
    };

    const handleCancel = () => {
        router.back();
    };

    if (!filePath) {
        return <View style={styles.container} />;
    }

    // Ensure the path is a valid URI
    const uri = (filePath as string).startsWith('file://')
        ? (filePath as string)
        : `file://${filePath}`;

    return (
        <View style={styles.container}>
            <CropEditor
                imageUri={uri}
                onCrop={handleCrop}
                onCancel={handleCancel}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
});
