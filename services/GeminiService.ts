import { GoogleGenAI } from "@google/genai";
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';

const API_KEY = "AIzaSyDNYuUulIQXG0xTjhnuBaasZWyb9UvedwI";

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const verifyFact = async (imageUri: string) => {
    try {
        // Read file as base64
        const base64 = await readAsStringAsync(imageUri, {
            encoding: EncodingType.Base64,
        });

        // Grounding tool for fact-checking with Google Search
        const groundingTool = {
            googleSearch: {},
        };

        const config = {
            tools: [groundingTool],
        };

        const prompt = `This is a screenshot from a social media post. 
Please analyze the image and verify ALL claims made in this post.
For each claim:
1. State the claim
2. Verify if it's TRUE, FALSE, or MISLEADING
3. Provide sources from your Google Search

Be thorough and cite your sources.`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [
                {
                    role: "user",
                    parts: [
                        { text: prompt },
                        { inlineData: { data: base64, mimeType: "image/png" } }
                    ]
                }
            ],
            config,
        });

        return response.text || "No response received";
    } catch (error) {
        console.error("Gemini Error:", error);
        return "Error verifying fact: " + (error as Error).message;
    }
};
