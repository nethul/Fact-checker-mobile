import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import Markdown from 'react-native-markdown-display';
import { FactCheckResult, verifyFact } from '../services/GeminiService';

export default function VerifyScreen() {
    const { filePath } = useLocalSearchParams();
    const [result, setResult] = useState<FactCheckResult | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (filePath) {
            verifyImage(filePath as string);
        }
    }, [filePath]);

    const verifyImage = async (path: string) => {
        setLoading(true);
        const uri = path.startsWith('file://') ? path : `file://${path}`;
        const verificationResult = await verifyFact(uri);
        setResult(verificationResult);
        setLoading(false);
    };

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.title}>Fact Verification</Text>

            {filePath && (
                <Image
                    source={{ uri: (filePath as string).startsWith('file://') ? filePath as string : `file://${filePath}` }}
                    style={styles.image}
                    contentFit="contain"
                />
            )}

            {loading && <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />}

            {result && (
                <View style={styles.resultContainer}>
                    <Text style={styles.resultTitle}>Result:</Text>
                    <Markdown style={markdownStyles}>{result.text}</Markdown>
                </View>
            )}

            {!filePath && !loading && (
                <Text>No image captured. Make sure to grant permissions.</Text>
            )}
        </ScrollView>
    );
}

const markdownStyles = StyleSheet.create({
    heading1: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1a1a1a',
        marginBottom: 10,
        marginTop: 15,
    },
    heading2: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 8,
        marginTop: 12,
    },
    heading3: {
        fontSize: 18,
        fontWeight: '600',
        color: '#444',
        marginBottom: 6,
        marginTop: 10,
    },
    strong: {
        fontWeight: 'bold',
        color: '#007AFF',
    },
    paragraph: {
        fontSize: 15,
        lineHeight: 24,
        color: '#333',
        marginBottom: 10,
    },
    listItem: {
        fontSize: 15,
        lineHeight: 22,
    },
    listUnorderedItemIcon: {
        fontSize: 14,
        color: '#007AFF',
    },
    bullet_list: {
        marginLeft: 5,
    },
    ordered_list: {
        marginLeft: 5,
    },
});

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        padding: 20,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
        textAlign: 'center',
    },
    image: {
        width: '100%',
        height: 300,
        backgroundColor: '#f0f0f0',
        borderRadius: 10,
        marginBottom: 20,
    },
    loader: {
        marginTop: 20,
    },
    resultContainer: {
        marginTop: 10,
        padding: 15,
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        width: '100%',
    },
    resultTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 15,
        color: '#007AFF',
    },
});
