import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Tone, Platform, TextLength, GeneratedCaption, AspectRatio, ImageSize, ImageStyle, EmojiDensity, CallToAction, ToolType, TargetLanguage, VideoAnalysis, AudioType } from '../types';

// Helper to resolve API Key: User Provided > Env Var > Hardcoded Fallback
const getApiKey = (userKey?: string): string => {
    return userKey || process.env.API_KEY || "AIzaSyAksxhgQe6Ts7W_W2G37bngIoJqm-bd4MM";
};

const getAiClient = (apiKey?: string, baseUrl?: string) => {
  const key = getApiKey(apiKey);
  if (!key) {
    throw new Error("API Key یافت نشد. لطفاً کلید API را در تنظیمات یا متغیرهای محیطی بررسی کنید.");
  }
  const options: any = { apiKey: key };
  if (baseUrl) {
      options.baseUrl = baseUrl;
  }
  return new GoogleGenAI(options);
};

const cleanJson = (text: string | undefined): string => {
  if (!text) return "{}";
  // Find the first '{' and last '}' to extract valid JSON
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) return "{}";
  return text.substring(start, end + 1);
};

// --- Captioning & Transcription ---

export const generateCaption = async (
  base64Data: string[],
  mimeType: string,
  tone: Tone,
  platform: Platform,
  length: TextLength,
  density: EmojiDensity,
  cta: CallToAction,
  extractText: boolean,
  targetLang: TargetLanguage,
  customPrompt?: string,
  userApiKey?: string,
  creativity: number = 1,
  baseUrl?: string
): Promise<GeneratedCaption> => {
  const ai = getAiClient(userApiKey, baseUrl);
  const model = 'gemini-3-flash-preview'; 

  const systemInstruction = `
    You are KaptionFa's Elite Social Media Strategist. 
    Your goal is to generate the most engaging, viral, and platform-optimized captions possible.
    
    DEEP ANALYSIS PROTOCOL:
    1.  **Visual Core:** Identify the main subject, lighting, colors, and emotional vibe.
    2.  **Viral Hook:** Find the "Stop-Scroll" moment. What makes this interesting?
    3.  **Audience:** Who is this for? (Gen Z, Professionals, etc.)
    4.  **Cover Generation:** Conceptualize the perfect YouTube/Instagram thumbnail prompt based on the visual core.
    
    Output Language: ${targetLang} (for main caption), English (for technical fields).
  `;

  const finalPrompt = `
    Perform a deep analysis of the provided media (Image/Video Frames).
    
    CONFIGURATION:
    - Tone: ${tone}
    - Platform: ${platform}
    - Length: ${length}
    - Emoji Level: ${density}
    - CTA: ${cta}
    ${customPrompt ? `- User Context: ${customPrompt}` : ''}
    ${extractText ? `- Action: Extract all visible text.` : ''}
    
    OUTPUT REQUIREMENTS (JSON ONLY):
    1.  "caption_fa": A high-impact caption in ${targetLang}. Start with a strong hook. Use formatting (line breaks) for readability.
    2.  "caption_en": A translation or adaptation in English.
    3.  "hashtags": 15-30 highly relevant, high-traffic hashtags (mix of broad and niche).
    4.  "extracted_text": Any text visible in the media (OCR).
    5.  "sentiment": The emotional mood (e.g., "Energetic", "Melancholic").
    6.  "suggested_music": A specific song or genre recommendation that matches the vibe.
    7.  "cover_prompt": A highly detailed, English prompt to generate a click-bait style YouTube/Instagram thumbnail (Cover) for this media. Describe the subject, expression, lighting (e.g., "Cinematic lighting"), and text overlay ideas if applicable.
    
    Structure:
    {
      "caption_fa": "...",
      "caption_en": "...",
      "hashtags": ["..."],
      "extracted_text": "...",
      "sentiment": "...",
      "suggested_music": "...",
      "cover_prompt": "..."
    }
  `;

  const parts = base64Data.map(data => ({
    inlineData: { mimeType: mimeType, data: data }
  }));
  parts.push({ text: finalPrompt } as any);

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: parts },
      config: {
        systemInstruction: systemInstruction,
        temperature: creativity, 
      }
    });

    const cleanedText = cleanJson(response.text);
    return JSON.parse(cleanedText) as GeneratedCaption;
  } catch (error) {
    console.error("Gemini Caption Error:", error);
    throw error;
  }
};

// --- AI Director (Video Analysis & Auto-Edit Logic) ---

export const analyzeVideoForEditing = async (
  base64Frames: string[],
  instruction: string,
  userApiKey?: string,
  baseUrl?: string
): Promise<VideoAnalysis> => {
    const ai = getAiClient(userApiKey, baseUrl);
    const model = 'gemini-3-pro-preview';

    const prompt = `
        You are a world-class Film Director and Editor.
        Analyze these video frames.
        Goal: "${instruction || 'Create a viral, cinematic video'}".
        
        Provide a detailed analysis, cut list, and a creative Storyboard.
        
        IMPORTANT: Return valid JSON only. No Markdown.
        Structure:
        {
            "summary": "Detailed analysis string",
            "virality_score": 0-100 (number),
            "cuts": [{"start": "00:00", "end": "00:05", "reason": "intro", "duration": 5}],
            "music_mood": "Audio description string",
            "narration_script": "Voiceover script string",
            "thumbnail_prompt": "Prompt for thumbnail string",
            "ffmpeg_command": "ffmpeg cut command string",
            "characters": ["string"],
            "storyboard": [{
                "id": "1",
                "description": "string",
                "camera_angle": "string",
                "prompt": "image generation prompt string"
            }]
        }
    `;

    const parts = base64Frames.map(data => ({
        inlineData: { mimeType: 'image/jpeg', data: data }
    }));
    parts.push({ text: prompt } as any);

    const response = await ai.models.generateContent({
        model: model,
        contents: { parts: parts },
        config: {
            temperature: 0.7,
        }
    });

    const cleanedText = cleanJson(response.text);
    return JSON.parse(cleanedText) as VideoAnalysis;
}

// --- Tools Generator ---
export const generateToolContent = async (type: ToolType, input: string, targetLang: TargetLanguage, userApiKey?: string, baseUrl?: string): Promise<string> => {
    const ai = getAiClient(userApiKey, baseUrl);
    let systemPrompt = `Role: Expert AI Tool. Language: ${targetLang}.`;
    
    switch (type) {
        case ToolType.BIO: systemPrompt += " Write an engaging Bio."; break;
        case ToolType.EMAIL: systemPrompt += " Write a professional email."; break;
        case ToolType.IDEA: systemPrompt += " Generate 10 viral content ideas."; break;
        case ToolType.SCRIPT: systemPrompt += " Write a video script (Hook, Body, CTA)."; break;
        case ToolType.TRANSLATE: systemPrompt += ` Translate accurately to ${targetLang}.`; break;
        case ToolType.GRAMMAR: systemPrompt += " Correct all grammar/spelling errors. Return ONLY corrected text."; break;
        case ToolType.SUMMARIZE: systemPrompt += " Summarize into bullet points."; break;
        case ToolType.HASHTAG: systemPrompt += " Generate 30 SEO-optimized hashtags."; break;
        case ToolType.REPLY: systemPrompt += " Write a witty/polite reply."; break;
        case ToolType.LYRICS: systemPrompt += " Write song lyrics."; break;
        case ToolType.NAME_GENERATOR: systemPrompt += " Generate creative brand names."; break;
        case ToolType.SEO_KEYWORDS: systemPrompt += " Extract high-ranking SEO keywords (CSV format)."; break;
        case ToolType.COLOR_PALETTE: systemPrompt += " Suggest a 5-color palette (Hex codes) for this theme."; break;
    }

    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts: [{ text: `${systemPrompt}\n\nUser Input: ${input}` }] }
    });
    return response.text || "Failed";
}

export const enhancePrompt = async (prompt: string, userApiKey?: string, baseUrl?: string): Promise<string> => {
    const ai = getAiClient(userApiKey, baseUrl);
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts: [{ text: `Improve this prompt to be more detailed, creative, and optimized for AI generation. Return ONLY the enhanced prompt text.\n\nPrompt: "${prompt}"` }] }
    });
    return response.text?.trim() || prompt;
}

// --- Image Generation & Editing ---

export const generateImage = async (prompt: string, style: ImageStyle, negativePrompt: string, aspectRatio: AspectRatio, imageSize: ImageSize, userApiKey?: string, baseUrl?: string): Promise<string> => {
  const ai = getAiClient(userApiKey, baseUrl);
  let finalPrompt = prompt;
  if (style !== ImageStyle.NONE) finalPrompt += `, style: ${style}`;
  if (negativePrompt) finalPrompt += ` . Avoid: ${negativePrompt}`;

  // Switched to gemini-2.5-flash-image to avoid 403 Permission Denied on preview models
  const model = 'gemini-2.5-flash-image'; 
  
  // Note: gemini-2.5-flash-image does NOT support imageSize in config.
  // We only pass aspectRatio.
  const config: any = { imageConfig: { aspectRatio } };

  const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: finalPrompt }] },
      config: config
  });

  const imgPart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
  if (!imgPart?.inlineData?.data) throw new Error("No image generated");
  return imgPart.inlineData.data;
};

export const editImage = async (base64Image: string, prompt: string, userApiKey?: string, baseUrl?: string): Promise<string> => {
  const ai = getAiClient(userApiKey, baseUrl);
  const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ inlineData: { data: base64Image, mimeType: 'image/jpeg' } }, { text: prompt }] },
  });
  const imgPart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
  if (!imgPart?.inlineData?.data) throw new Error("No edited image");
  return imgPart.inlineData.data;
};

// --- Video Generation (Veo) ---

export const generateVideo = async (prompt: string, aspectRatio: '16:9' | '9:16', resolution: '720p' | '1080p', base64Image?: string, userApiKey?: string, baseUrl?: string): Promise<string> => {
  const ai = getAiClient(userApiKey, baseUrl);
  const model = 'veo-3.1-fast-generate-preview';
  
  let operation;
  const config = { numberOfVideos: 1, resolution, aspectRatio };

  if (base64Image) {
    operation = await ai.models.generateVideos({
      model, prompt: prompt || "Animate this", image: { imageBytes: base64Image, mimeType: 'image/jpeg' }, config
    });
  } else {
    operation = await ai.models.generateVideos({ model, prompt, config });
  }

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({operation});
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) throw new Error("Video failed");
  
  // Use the helper to ensure we have a key for the fetch request
  const apiKeyToUse = getApiKey(userApiKey);
  // If using a proxy, the fetch for the video bytes might also need to go through it, 
  // but usually the video URI is a direct Google Cloud Storage link signed or similar. 
  // We append the key.
  const videoRes = await fetch(`${videoUri}&key=${apiKeyToUse}`);
  const blob = await videoRes.blob();
  return URL.createObjectURL(blob);
};

// --- Audio Generation (Speech & SFX) ---

export const generateAudio = async (text: string, type: AudioType, voiceName: string = 'Kore', userApiKey?: string, baseUrl?: string): Promise<ArrayBuffer> => {
  const ai = getAiClient(userApiKey, baseUrl);
  
  if (type === AudioType.SOUND_EFFECT) {
      // Logic handled via Text if standard SFX model not present
  }

  const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
      },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio");
  
  const binaryString = atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) { bytes[i] = binaryString.charCodeAt(i); }
  return bytes.buffer;
};

export const generateSpeech = async (text: string, voiceName: string = 'Kore', userApiKey?: string, baseUrl?: string): Promise<ArrayBuffer> => {
    return generateAudio(text, AudioType.SPEECH, voiceName, userApiKey, baseUrl);
}

// --- Audio Transcription ---
export const transcribeAudio = async (base64Audio: string, mimeType: string, userApiKey?: string, baseUrl?: string): Promise<string> => {
    const ai = getAiClient(userApiKey, baseUrl);
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview', 
        contents: {
            parts: [
                { inlineData: { mimeType, data: base64Audio } },
                { text: "Transcribe this audio exactly as spoken. If it's music, describe the instruments and mood." }
            ]
        }
    });
    return response.text || "Transcription failed.";
}

// --- Chat ---

export const sendChatMessage = async (history: any[], message: string, systemInstruction: string, files: any[] = [], userApiKey?: string, creativity: number = 1, baseUrl?: string) => {
    const ai = getAiClient(userApiKey, baseUrl);
    const chat = ai.chats.create({
        model: 'gemini-3-pro-preview',
        history: history,
        config: { systemInstruction, temperature: creativity, thinkingConfig: { thinkingBudget: 2048 } }
    });

    const parts: any[] = files.map(f => ({ inlineData: { mimeType: f.mimeType, data: f.data } }));
    parts.push({ text: message });
    
    const result = await chat.sendMessage({ parts });
    return result.text;
}