import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

interface ShareCardProps {
    claimText?: string;
    imageUri?: string | null;
    verdict: string;
    summary: string;
}

export default function ShareCard({ claimText, imageUri, verdict, summary }: ShareCardProps) {

    const getVerdictColor = (v: string) => {
        switch (v?.toLowerCase()) {
            case 'true': return '#4ade80';
            case 'false': return '#ef4444';
            case 'mixed': return '#f59e0b';
            case 'misleading': return '#f97316';
            default: return '#94a3b8';
        }
    };

    const verdictColor = getVerdictColor(verdict);

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.appName}>Sniffy 🔍</Text>
                <Text style={styles.appTagline}>AI Fact Checker</Text>
            </View>

            {/* Content */}
            <View style={styles.card}>
                <Text style={styles.label}>CLAIM</Text>
                {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.claimImage} />
                ) : null}
                <Text style={styles.claimText} numberOfLines={4}>
                    {claimText || "Content Analysis"}
                </Text>

                <View style={styles.divider} />

                <Text style={styles.label}>VERDICT</Text>
                <Text style={[styles.verdict, { color: verdictColor }]}>
                    {verdict.toUpperCase()}
                </Text>

                <View style={styles.divider} />

                <Text style={styles.label}>SUMMARY</Text>
                <Text style={styles.summary} numberOfLines={6}>
                    {summary}
                </Text>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
                <Text style={styles.footerText}>Verified by Sniffy AI</Text>
                <Text style={styles.footerDate}>{new Date().toLocaleDateString()}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 350, // Fixed width for consistent generation
        backgroundColor: '#0f172a',
        padding: 24,
        alignItems: 'center',
    },
    header: {
        marginBottom: 20,
        alignItems: 'center',
    },
    appName: {
        color: '#fff',
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    appTagline: {
        color: '#94a3b8',
        fontSize: 14,
        letterSpacing: 2,
    },
    card: {
        backgroundColor: '#1e293b',
        borderRadius: 16,
        padding: 20,
        width: '100%',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#334155',
    },
    label: {
        color: '#64748b',
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 8,
        letterSpacing: 1,
        alignSelf: 'flex-start',
    },
    claimText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 16,
        lineHeight: 24,
        textAlign: 'left',
        width: '100%',
    },
    claimImage: {
        width: '100%',
        height: 150,
        borderRadius: 8,
        marginBottom: 16,
        resizeMode: 'cover',
    },
    divider: {
        height: 1,
        backgroundColor: '#334155',
        width: '100%',
        marginVertical: 16,
    },
    verdict: {
        fontSize: 32,
        fontWeight: '900',
        letterSpacing: 2,
    },
    summary: {
        color: '#cbd5e1',
        fontSize: 14,
        lineHeight: 20,
        textAlign: 'left',
        width: '100%',
    },
    footer: {
        marginTop: 24,
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        borderTopWidth: 1,
        borderTopColor: '#1e293b',
        paddingTop: 16,
    },
    footerText: {
        color: '#64748b',
        fontSize: 12,
        fontWeight: '600',
    },
    footerDate: {
        color: '#475569',
        fontSize: 12,
    }
});
