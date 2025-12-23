import { GoogleGenAI } from "@google/genai";
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';

const API_KEY = "AIzaSyAE27GEUoyvBzh-G2BJ26wdMXwFxPm-sUM";

const ai = new GoogleGenAI({ apiKey: API_KEY });

export interface GroundingChunk {
    web?: {
        uri?: string;
        title?: string;
    };
}

export interface FactCheckResult {
    verdict: 'True' | 'False' | 'Mixed' | 'Misleading' | 'Unverified';
    text: string;
    groundingChunks: GroundingChunk[];
}

export const verifyFact = async (imageUri: string | null, textClaim?: string): Promise<FactCheckResult> => {
    try {
        console.log("verifyFact started", { textClaim, hasImage: !!imageUri });
        const parts: any[] = [];

        if (imageUri) {
            console.log("Reading image...");
            const base64 = await readAsStringAsync(imageUri, {
                encoding: EncodingType.Base64,
            });
            parts.push({ inlineData: { data: base64, mimeType: "image/png" } });
        }

        if (textClaim || imageUri) {
            const promptText = `Analyze this content for factual accuracy. 
      If it is an image, describe it first then check the claims depicted.
      Start your response with one of these exact words followed by a newline: "VERDICT: True", "VERDICT: False", "VERDICT: Misleading", "VERDICT: Mixed", or "VERDICT: Unverified".
      Then provide a comprehensive, neutral analysis explaining why. 
      Use the provided Google Search tools to verify all information.`;

            parts.push({ text: promptText });
            if (textClaim) parts.push({ text: textClaim });
        }

        const config = {
            tools: [{ googleSearch: {} }],
        };

        console.log("Calling Gemini API with model: gemini-2.0-flash-exp");
        const response = await ai.models.generateContent({
            model: "gemini-2.0-flash-exp",
            contents: [{ role: "user", parts: parts }],
            config,
        });

        const fullText = response.text || "No analysis generated.";

        // Extract verdict
        let verdict: FactCheckResult['verdict'] = 'Unverified';
        if (fullText.includes("VERDICT: True")) verdict = 'True';
        else if (fullText.includes("VERDICT: False")) verdict = 'False';
        else if (fullText.includes("VERDICT: Misleading")) verdict = 'Misleading';
        else if (fullText.includes("VERDICT: Mixed")) verdict = 'Mixed';

        // Clean up text (remove verdict line for display)
        const cleanText = fullText.replace(/VERDICT: (True|False|Misleading|Mixed|Unverified)\s*\n?/i, '').trim();

        // Extract grounding metadata safely
        const candidates = response.candidates || [];
        const groundingMetadata = candidates[0]?.groundingMetadata;
        const groundingChunks = (groundingMetadata?.groundingChunks as GroundingChunk[]) || [];

        return {
            text: cleanText,
            groundingChunks,
            verdict
        };

    } catch (error) {
        console.error("Gemini Error:", error);
        throw error;
    }
};

export interface ChatMessage {
    role: 'user' | 'model';
    text: string;
}

export const chatWithContext = async (
    contextText: string,
    history: ChatMessage[],
    newMessage: string
): Promise<string> => {
    try {
        const parts: any[] = [];

        // System-like context instruction
        const systemPrompt = `You are a helpful assistant. The user is reading a fact-check analysis. 
Here is the analysis context:
---
${contextText}
---
Answer the user's follow-up question based on this context. Be concise and helpful.`;

        parts.push({ text: systemPrompt });

        // valid history
        history.forEach(msg => {
            parts.push({ text: `[${msg.role === 'user' ? 'User' : 'Assistant'}]: ${msg.text}` });
        });

        // Current message
        parts.push({ text: `[User]: ${newMessage}\n[Assistant]:` });

        // We are formatting this as a text completion for simplicity given the mix of system prompt and chat.
        // Or we can structure it properly if we want to use the chat API, but generateContent works well with "transcript" style for simple context.
        // Actually, let's try to structure it as multi-turn if possible, but the 'system' part is easiest as a preamble in the first user message or distinct part?
        // Let's stick to the single-turn prompt engineering with context for robustness unless we use startChat.
        // Using "parts" array with Roles is better supported by the API.

        const contents = [
            {
                role: "user",
                parts: [{ text: systemPrompt }]
            }
        ];

        // Add history (skipping the very first one if it was just context setup, but here we build it fresh)
        // Actually, the History passed in contains previous Q&A.
        // API expects alternating User/Model.

        history.forEach(msg => {
            contents.push({
                role: msg.role,
                parts: [{ text: msg.text }]
            });
        });

        contents.push({
            role: "user",
            parts: [{ text: newMessage }]
        });

        const response = await ai.models.generateContent({
            model: "gemini-2.0-flash-exp",
            contents: contents,
            config: {
                tools: [{ googleSearch: {} }], // Enable search for follow-ups too
            }
        });

        return response.text || "I couldn't generate a response.";

    } catch (error) {
        console.error("Chat Error:", error);
        throw error;
    }
};
