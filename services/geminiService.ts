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

When given an essay or long text (or audio transcript):
• Break it into a sequence of narrative beats.
• For each beat, generate: 
• A short slide title
• A 1–2 sentence narration
• A visual description prompt for an image that symbolically matches the beat.
• If analyzing AUDIO: Provide an approximate 'startTime' (in seconds) for when this beat begins in the audio file.
• Do NOT attempt world-state preservation between slides.
• Do NOT attempt character consistency between slides unless explicitly asked.
This is interpretive storytelling, not physical simulation.

Image generation guidelines:
• Each image is a standalone symbolic illustration.
• Do NOT attempt matching poses, faces, environments, or camera angles between slides.
• Prioritize metaphor, mood, and theme over realism.
• Visual drift is a feature, not a bug.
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
 * Uses 'gemini-3-pro-preview' for complex text reasoning.
 */
export const generateStoryStructure = async (essay: string): Promise<Story> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const userPrompt = `
Turn the following essay into Phantom Stories slides:
"${essay}"
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: userPrompt,
    config: {
      systemInstruction: PHANTOM_STORIES_SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: STORY_SCHEMA,
      thinkingConfig: { thinkingBudget: 2048 } 
    }
  });

  return parseStoryResponse(response.text);
};

/**
 * Generates the story structure from an audio file.
 * Uses 'gemini-3-pro-preview' for multimodal reasoning.
 */
export const generateStoryStructureFromAudio = async (base64Audio: string, mimeType: string): Promise<Story> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const userPrompt = `
Turn the following audio essay into Phantom Stories slides. 
Listen to the audio, extract the narrative beats, and apply the Phantom Stories mode rules.
Crucial: Estimate the 'startTime' in seconds for each beat so we can sync playback.
`;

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
      systemInstruction: PHANTOM_STORIES_SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: STORY_SCHEMA,
      thinkingConfig: { thinkingBudget: 2048 }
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
export const generatePageImage = async (imagePrompt: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Enforce a specific artistic style in the prompt
  const enhancedPrompt = `A symbolic, dream-like digital painting. High quality, detailed texture. ${imagePrompt}`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [{ text: enhancedPrompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1", // Square for storybook
        imageSize: "1K"
      }
    }
  });

  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return part.inlineData.data;
    }
  }

  throw new Error("No image generated.");
};
