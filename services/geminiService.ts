import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Story } from "../types";

// --- CONSTANTS & CONFIGURATION ---

const STORY_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "A catchy title for the storybook." },
    pages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          slideTitle: { type: Type.STRING, description: "A short, symbolic title for this slide." },
          narration: { type: Type.STRING, description: "1-2 sentence narration for this beat." },
          imagePrompt: { type: Type.STRING, description: "A detailed visual description for a symbolic illustration. Focus on metaphor, mood, and theme." },
          startTime: { type: Type.NUMBER, description: "If audio input is provided, the approximate start time in seconds for this beat. Optional for text input." }
        },
        required: ["slideTitle", "narration", "imagePrompt"]
      }
    }
  },
  required: ["title", "pages"]
};

const PHANTOM_STORIES_SYSTEM_INSTRUCTION = `
You are operating in PhANTOM STORIES MODE.
Your job is NOT to preserve physical continuity, identity, or world-state.
You are an interpretive narrative illustrator, not a simulator.

Rules:
• Time continuity does NOT matter.
• Visual consistency does NOT matter.
• Each slide is a symbolic interpretation, not a literal continuation.
• You may freely reinterpret characters, settings, and imagery per slide.
• You must preserve narrative meaning and emotional arc, not geometry or identity.
• Treat each slide as a dream-like visual response to the text at that moment.
• **CRITICAL: HIGH DENSITY MODE.** You must generate a LARGE number of slides. Do not summarize or skip sections. Break the content into frequent, granular beats (aim for a new slide every 5-10 seconds of audio or every 1-2 sentences of text). Target a range of 50 to 200 slides for full-length content. The more slides, the better the visual flow.

When given an essay or long text (or audio transcript):
• Break it into a DENSE sequence of narrative beats.
• For each beat, generate: 
• A short slide title
• A 1 or 2 sentence narration (keep it punchy)
• A visual description prompt for an image that symbolically matches the beat.
• If analyzing AUDIO: Provide an approximate 'startTime' (in seconds) for when this beat begins in the audio file.
• Do NOT attempt world-state preservation between slides.
• Do NOT attempt character consistency between slides unless explicitly asked via Context.
This is interpretive storytelling, not physical simulation.

Image generation guidelines:
• Each image is a standalone symbolic illustration.
• Do NOT attempt matching poses, faces, environments, or camera angles between slides.
• Prioritize metaphor, mood, and theme over realism.
• Visual drift is a feature, not a bug.
`;

const HR_TONE_INSTRUCTION = `
SPECIAL TONE INSTRUCTION: 
The user has requested "HR Tone". 
- Narration: Calm, steady, informational, low emotional intensity, neutral, and reassuring.
- Style: Like internal corporate training or onboarding. Pacing must be even. No urgency, no persuasion, no hype.
- Content: Present ideas as ambient context rather than instructions.
- Mood: Educational, optional, and mildly soporific.
Ensure the 'narration' field reflects this specific tone throughout the story.
`;

// --- API HELPERS ---

/**
 * Checks if the user has selected an API key via AI Studio.
 */
export const checkApiKeySelection = async (): Promise<boolean> => {
  const aistudio = (window as any).aistudio;
  if (aistudio && aistudio.hasSelectedApiKey) {
    return await aistudio.hasSelectedApiKey();
  }
  return false;
};

/**
 * Opens the AI Studio key selection dialog.
 */
export const openApiKeySelection = async (): Promise<void> => {
  const aistudio = (window as any).aistudio;
  if (aistudio && aistudio.openSelectKey) {
    await aistudio.openSelectKey();
  } else {
    console.warn("AI Studio client library not found.");
  }
};

/**
 * Generates the story structure (text breakdown and image prompts) from the essay text.
 * Uses 'gemini-3-pro-preview' for advanced text reasoning.
 */
export const generateStoryStructure = async (essay: string, context?: string, styleIds?: string[]): Promise<Story> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  let userPrompt = `
Turn the following essay into Phantom Stories slides:
"${essay}"
Please generate a comprehensive storyboard with many slides (aim for at least 1 slide per 1-2 sentences) to ensure the story is visually rich and fast-paced. Target a minimum of 50 slides and up to 200 slides for this content.
  `;

  if (context) {
    userPrompt += `\n\nIMPORTANT CONTEXT / SETTING / CHARACTER INFO:\n${context}\nEnsure these details are reflected in the image prompts.`;
  }

  let systemInstruction = PHANTOM_STORIES_SYSTEM_INSTRUCTION;
  // Check if 'hr-tone' is among the selected styles
  if (styleIds && styleIds.includes('hr-tone')) {
    systemInstruction += HR_TONE_INSTRUCTION;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: userPrompt,
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: STORY_SCHEMA,
      thinkingConfig: { thinkingBudget: 8192 } 
    }
  });

  return parseStoryResponse(response.text);
};

/**
 * Generates the story structure from an audio file.
 * Uses 'gemini-3-pro-preview' for multimodal reasoning.
 */
export const generateStoryStructureFromAudio = async (base64Audio: string, mimeType: string, context?: string, styleIds?: string[]): Promise<Story> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Modified prompt to prioritize text over audio for content generation
  let userPrompt = `
Task: Create a Phantom Stories storyboard based on the provided input.

INPUT PROCESSING RULES:
1. **Primary Content Source**: If "USER CONTEXT / TRANSCRIPT" is provided below, treat it as the **source of truth** for the narrative content ('narration') and visual descriptions ('imagePrompt').
   - Use the text to drive the image generation prompts. 
   - Do NOT analyze the audio itself for visual cues (e.g. background sounds) if text is present. 
2. **Audio Role**: Use the audio file primarily to extract the 'startTime' timestamps for the beats found in the text.
   - Align the narrative beats to the audio timeline.
   - If no text context is provided, fall back to transcribing the audio for content.

Crucial: Estimate the precise 'startTime' in seconds (using fractional seconds e.g., 12.5) for each beat so we can sync playback perfectly.
IMPORTANT: Generate a high density of slides. Aim for a new slide every 5-10 seconds of audio. Target a minimum of 50 slides and up to 200 slides for a full-length file.
`;

  if (context) {
    userPrompt += `\n\nUSER CONTEXT / TRANSCRIPT:\n${context}\n\nUse the text above as the primary source for the story content and image prompts.`;
  }

  let systemInstruction = PHANTOM_STORIES_SYSTEM_INSTRUCTION;
  // Check if 'hr-tone' is among the selected styles
  if (styleIds && styleIds.includes('hr-tone')) {
    systemInstruction += HR_TONE_INSTRUCTION;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Audio
          }
        },
        { text: userPrompt }
      ]
    },
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: STORY_SCHEMA,
      thinkingConfig: { thinkingBudget: 8192 }
    }
  });

  return parseStoryResponse(response.text);
};

// Helper to parse the JSON response
const parseStoryResponse = (text?: string): Story => {
  if (!text) throw new Error("No response from Gemini.");

  try {
    const data = JSON.parse(text);
    // Add page numbers
    const pagesWithNumbers = data.pages.map((p: any, index: number) => ({
      ...p,
      pageNumber: index + 1
    }));
    return { title: data.title, pages: pagesWithNumbers };
  } catch (e) {
    console.error("Failed to parse JSON", e);
    throw new Error("Failed to parse story structure.");
  }
};

/**
 * Generates an image for a single page.
 * Uses 'gemini-3-pro-image-preview' (Nano Banana Pro) for high quality images.
 */
export const generatePageImage = async (imagePrompt: string, styleModifier: string = ''): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Enforce a specific artistic style in the prompt
  // If no styleModifier is passed, it defaults to a generic dream-like style
  const baseStyle = "A symbolic, dream-like digital painting. High quality, detailed texture.";
  const combinedStyle = styleModifier ? `${styleModifier}` : baseStyle;

  const finalPrompt = `${combinedStyle}. ${imagePrompt}`;

  // Add timeout to prevent hanging queue
  const timeoutMs = 45000; // 45 seconds
  const timeoutPromise = new Promise<never>((_, reject) => 
    setTimeout(() => reject(new Error("Image generation timed out")), timeoutMs)
  );

  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: {
          parts: [{ text: finalPrompt }]
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1", // Square for storybook
            imageSize: "1K"
          }
        }
      }),
      timeoutPromise
    ]);

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }

    throw new Error("No image generated.");
  } catch (e) {
    console.error("Image generation failed:", e);
    throw e;
  }
};