import ShareCard from '@/components/ShareCard';
import { ChatMessage, chatWithContext, FactCheckResult, verifyFact } from '@/services/GeminiService';
import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Markdown from 'react-native-markdown-display';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

export default function ResultScreen() {
    const { imageUri, textClaim } = useLocalSearchParams();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const shareViewRef = useRef<View>(null);

    const [loading, setLoading] = useState(true);
    const [parsedResult, setParsedResult] = useState<FactCheckResult | null>(null);
    const [rawError, setRawError] = useState<string | null>(null);
    const [currentImageUri, setCurrentImageUri] = useState<string | null>(imageUri as string);

    // Chat State
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [chatInput, setChatInput] = useState('');
    const [isChatLoading, setIsChatLoading] = useState(false);

    const assetId = require('../assets/videos/sniffy_loading.mp4');
    const player = useVideoPlayer(assetId, player => {
        player.loop = true;
        player.play();
        player.muted = true;
    });

    useEffect(() => {
        if (textClaim || imageUri) {
            verify();
        }
    }, []);

    const verify = async (overrideUri?: string) => {
        try {
            const uri = overrideUri || currentImageUri;
            const text = textClaim as string;
            const finalUri = uri ? (uri.startsWith('file://') ? uri : `file://${uri}`) : null;

            const result = await verifyFact(finalUri, text);
            setParsedResult(result);
        } catch (e: any) {
            setRawError(`Error: ${e.message}`);
        } finally {
            setLoading(false);
        }
    };

    const getVerdictColor = (verdict?: string) => {
        switch (verdict?.toLowerCase()) {
            case 'true': return '#4ade80'; // Green
            case 'false': return '#ef4444'; // Red
            case 'mixed': return '#f59e0b'; // Amber/Orange
            case 'misleading': return '#f97316'; // Orange
            default: return '#94a3b8'; // Slate
        }
    };

    const handleSourcePress = (url?: string) => {
        if (!url) return;

        let targetUrl = url;
        // Attempt to unwrap Vertex/Google redirection URLs
        if (url.includes('vertexaisearch') || url.includes('googleusercontent')) {
            try {
                // Regex to find 'url' or 'q' parameter
                const match = url.match(/[?&](?:url|q)=([^&]+)/);
                if (match && match[1]) {
                    targetUrl = decodeURIComponent(match[1]);
                }
            } catch (e) {
                console.warn("Failed to unwrap URL", e);
            }
        }

        Linking.openURL(targetUrl).catch((err: any) => console.error("Couldn't load page", err));
    };

    const handleChatSend = async () => {
        if (!chatInput.trim() || isChatLoading || !parsedResult) return;

        const userMsg: ChatMessage = { role: 'user', text: chatInput.trim() };
        setChatMessages(prev => [...prev, userMsg]);
        setChatInput('');
        setIsChatLoading(true);

        try {
            // Context is the parsed result text + verdict
            const context = `Verdict: ${parsedResult.verdict}\n\nAnalysis:\n${parsedResult.text}`;

            // Call API
            const responseText = await chatWithContext(context, chatMessages, userMsg.text);

            setChatMessages(prev => [...prev, { role: 'model', text: responseText }]);
        } catch (e) {
            console.error("Chat failed", e);
            setChatMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error. Please try again." }]);
        } finally {
            setIsChatLoading(false);
        }
    };

    const handleShare = async () => {
        try {
            if (!shareViewRef.current) return;
            const uri = await captureRef(shareViewRef, {
                format: 'png',
                quality: 1,
            });
            await Sharing.shareAsync(uri);
        } catch (e) {
            console.error("Sharing failed", e);
        }
    };

    const getHostname = (url?: string) => {
        if (!url) return '';
        try {
            // Simple hostname extraction
            const matches = url.match(/^https?\:\/\/([^\/?#]+)(?:[\/?#]|$)/i);
            return matches && matches[1] ? matches[1] : url;
        } catch {
            return url;
        }
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Hidden Share Card for Capture */}
            <View style={{ position: 'absolute', left: -10000, top: 0 }} collapsable={false}>
                <View ref={shareViewRef} collapsable={false}>
                    {parsedResult && (
                        <ShareCard
                            claimText={textClaim as string}
                            imageUri={currentImageUri}
                            verdict={parsedResult.verdict}
                            summary={parsedResult.text}
                        />
                    )}
                </View>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <VideoView
                        player={player}
                        style={styles.loadingVideo}
                        contentFit="contain"
                        nativeControls={false}
                    />
                    <Text style={styles.loadingText}>Analyzing claim...</Text>
                    <Text style={styles.loadingSubtext}>Cross-referencing sources...</Text>
                </View>
            ) : (
                <View style={{ flex: 1 }}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                            <Text style={styles.backButtonText}>← Back</Text>
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Analysis Result</Text>
                        <TouchableOpacity onPress={handleShare} style={styles.backButton}>
                            <MaterialIcons name="share" size={24} color="#60a5fa" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView contentContainerStyle={styles.scrollContent}>
                        {parsedResult ? (
                            <>
                                {/* Banner Claim (Optional, if we want to show it like the mockup) */}
                                <View style={styles.userClaimCard}>
                                    <Text style={styles.claimLabel}>CLAIM:</Text>
                                    {currentImageUri ? (
                                        <Image source={{ uri: currentImageUri }} style={styles.claimImage} />
                                    ) : null}
                                    <Text style={styles.claimText}>{textClaim || (currentImageUri ? "Image Content Analysis" : "Content Analysis")}</Text>
                                </View>

                                {/* Verdict Banner */}
                                <View style={[styles.verdictContainer, { borderColor: getVerdictColor(parsedResult.verdict) }]}>
                                    <Text style={[styles.verdictLabel, { color: getVerdictColor(parsedResult.verdict) }]}>
                                        VERDICT: {parsedResult.verdict.toUpperCase()}
                                    </Text>
                                </View>

                                {/* Analysis */}
                                <View style={styles.sectionContainer}>
                                    <Text style={styles.sectionTitle}>Analysis</Text>
                                    <Markdown style={markdownStyles}>{parsedResult.text}</Markdown>
                                </View>

                                {/* Sources */}
                                {parsedResult.groundingChunks && parsedResult.groundingChunks.length > 0 && (
                                    <View style={styles.sectionContainer}>
                                        <View style={styles.sourcesHeader}>
                                            <MaterialIcons name="search" size={24} color="#a855f7" />
                                            <Text style={styles.sectionTitleWithIcon}>Verified Sources</Text>
                                        </View>

                                        <View style={styles.sourcesGrid}>
                                            {parsedResult.groundingChunks.map((chunk, index) => {
                                                const web = chunk.web;
                                                if (!web) return null;

                                                let hostname = getHostname(web.uri);
                                                if (hostname.includes('vertexaisearch') && web.title) {
                                                    hostname = web.title;
                                                }

                                                return (
                                                    <TouchableOpacity
                                                        key={index}
                                                        style={styles.sourceCard}
                                                        onPress={() => handleSourcePress(web.uri)}
                                                    >
                                                        <View style={styles.sourceHeader}>
                                                            <MaterialIcons name="public" size={14} color="#94a3b8" />
                                                            <Text style={styles.sourceDomain} numberOfLines={1}>
                                                                {hostname.toUpperCase()}
                                                            </Text>
                                                            <MaterialIcons name="open-in-new" size={12} color="#94a3b8" />
                                                        </View>
                                                        <Text style={styles.sourceTitle} numberOfLines={2}>
                                                            {web.title || hostname}
                                                        </Text>
                                                    </TouchableOpacity>
                                                );
                                            })}
                                        </View>
                                    </View>
                                )}

                                {/* Context Chat Section */}
                                <View style={styles.sectionContainer}>
                                    <Text style={styles.sectionTitle}>Ask Result Context</Text>

                                    <View style={styles.chatContainer}>
                                        {chatMessages.map((msg, idx) => (
                                            <View key={idx} style={[
                                                styles.chatBubble,
                                                msg.role === 'user' ? styles.chatBubbleUser : styles.chatBubbleModel
                                            ]}>
                                                <Markdown style={chatMarkdownStyles}>
                                                    {msg.text}
                                                </Markdown>
                                            </View>
                                        ))}

                                        {isChatLoading && (
                                            <View style={[styles.chatBubble, styles.chatBubbleModel]}>
                                                <ActivityIndicator size="small" color="#cbd5e1" />
                                            </View>
                                        )}
                                    </View>

                                    <View style={styles.chatInputContainer}>
                                        <TextInput
                                            style={styles.chatInput}
                                            placeholder="Find out more about this..."
                                            placeholderTextColor="#64748b"
                                            value={chatInput}
                                            onChangeText={setChatInput}
                                            onSubmitEditing={handleChatSend}
                                        />
                                        <TouchableOpacity
                                            style={[styles.sendButton, (!chatInput.trim() || isChatLoading) && styles.sendButtonDisabled]}
                                            onPress={handleChatSend}
                                            disabled={!chatInput.trim() || isChatLoading}
                                        >
                                            <MaterialIcons name="send" size={20} color="#e2e8f0" />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                <TouchableOpacity style={styles.analyzeButton} onPress={() => router.back()}>
                                    <Text style={styles.analyzeButtonText}>Analyze Another Claim</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            // Fallback for raw text or error
                            <View style={styles.resultContainer}>
                                <Text style={{ color: 'red', marginBottom: 10 }}>Could not parse structured response. Raw output:</Text>
                                <Markdown style={markdownStyles}>{rawError || ''}</Markdown>
                            </View>
                        )}
                    </ScrollView>
                </View>
            )
            }
        </View >
    );
}


const markdownStyles = StyleSheet.create({
    body: { color: '#e2e8f0', fontSize: 16 },
    heading1: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginTop: 10, marginBottom: 10 },
    heading2: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginTop: 10, marginBottom: 8 },
    heading3: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginTop: 8, marginBottom: 6 },
    paragraph: { color: '#cbd5e1', fontSize: 16, lineHeight: 24, marginBottom: 10 },
    strong: { color: '#4ade80', fontWeight: 'bold' },
    link: { color: '#60a5fa' },
    list_item: { color: '#cbd5e1', fontSize: 16, lineHeight: 24 },
});

const chatMarkdownStyles = StyleSheet.create({
    body: { color: '#f1f5f9', fontSize: 15, lineHeight: 22 },
    paragraph: { color: '#f1f5f9', fontSize: 15, lineHeight: 22, marginTop: 0, marginBottom: 0 },
    strong: { fontWeight: 'bold', color: '#fff' },
    link: { color: '#60a5fa' },
    list_item: { color: '#f1f5f9', fontSize: 15, lineHeight: 22, marginBottom: 4 },
    bullet_list: { marginBottom: 0 },
});

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f172a',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 16,
    },
    loadingVideo: {
        width: 250,
        height: 250,
    },
    loadingText: { color: '#fff', fontSize: 20, fontWeight: '600' },
    loadingSubtext: { color: '#94a3b8', fontSize: 14 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#1e293b',
    },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: '600' },
    backButton: { padding: 8 },
    backButtonText: { color: '#60a5fa', fontSize: 16, fontWeight: '500' },
    scrollContent: { padding: 20 },
    userClaimCard: {
        backgroundColor: '#1e293b',
        padding: 16,
        borderRadius: 12,
        marginBottom: 20,
        borderLeftWidth: 4,
        borderLeftColor: '#60a5fa',
    },
    claimLabel: { color: '#94a3b8', fontSize: 12, fontWeight: 'bold', marginBottom: 4, textTransform: 'uppercase' },
    claimImage: {
        width: '100%',
        height: 200,
        borderRadius: 8,
        marginTop: 8,
        marginBottom: 8,
        resizeMode: 'contain',
        backgroundColor: '#000',
    },
    claimText: { color: '#fff', fontSize: 16, lineHeight: 22 },
    verdictContainer: {
        padding: 16,
        backgroundColor: '#1e293b',
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 20,
        alignItems: 'center',
    },
    verdictLabel: { fontSize: 20, fontWeight: 'bold', letterSpacing: 1 },
    sectionContainer: { marginBottom: 24 },
    sectionTitle: { color: '#fff', fontSize: 18, fontWeight: '600', marginBottom: 12 },
    sectionTitleWithIcon: { color: '#fff', fontSize: 18, fontWeight: '600' },
    sourcesHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    sourcesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    sourceCard: {
        backgroundColor: '#1e293b',
        padding: 12,
        borderRadius: 8,
        width: '48%', // Approx 2 columns
        borderWidth: 1,
        borderColor: '#334155',
    },
    sourceHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        gap: 6,
    },
    sourceDomain: {
        color: '#94a3b8',
        fontSize: 10,
        flex: 1,
        fontWeight: 'bold',
    },
    sourceTitle: {
        color: '#e2e8f0',
        fontSize: 14,
        fontWeight: '500',
    },
    analyzeButton: {
        backgroundColor: '#1e293b',
        padding: 16,
        borderRadius: 25,
        alignItems: 'center',
        alignSelf: 'center',
        paddingHorizontal: 32,
        marginTop: 20,
        borderWidth: 1,
        borderColor: '#334155',
    },
    analyzeButtonText: {
        color: '#e2e8f0',
        fontSize: 16,
        fontWeight: '500',
    },
    resultContainer: { paddingBottom: 40 },

    // Chat Styles
    chatContainer: {
        marginBottom: 16,
        gap: 8,
    },
    chatBubble: {
        padding: 12,
        borderRadius: 16,
        maxWidth: '85%',
    },
    chatBubbleUser: {
        backgroundColor: '#3b82f6',
        alignSelf: 'flex-end',
        borderBottomRightRadius: 4,
    },
    chatBubbleModel: {
        backgroundColor: '#334155',
        alignSelf: 'flex-start',
        borderBottomLeftRadius: 4,
    },
    chatText: {
        color: '#f1f5f9',
        fontSize: 15,
        lineHeight: 22,
    },
    chatInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    chatInput: {
        flex: 1,
        backgroundColor: '#1e293b',
        borderWidth: 1,
        borderColor: '#334155',
        borderRadius: 24,
        paddingHorizontal: 16,
        paddingVertical: 10,
        color: '#fff',
        fontSize: 15,
        height: 48,
    },
    sendButton: {
        backgroundColor: '#a855f7',
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sendButtonDisabled: {
        backgroundColor: '#475569',
        opacity: 0.5,
    },
});
