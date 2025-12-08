import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Story, StoryPage } from "../types";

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
 * Generates the story structure (text breakdown and image prompts) from the essay.
 * Uses 'gemini-3-pro-preview' for complex text reasoning.
 */
export const generateStoryStructure = async (essay: string): Promise<Story> => {
  // Always create a new instance to pick up the latest selected key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: "A catchy title for the storybook." },
      pages: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            narration: { type: Type.STRING, description: "The story text for this page (2-3 sentences max)." },
            imagePrompt: { type: Type.STRING, description: "A detailed visual description of the scene for an illustrator. Focus on mood, lighting, and characters." }
          },
          required: ["narration", "imagePrompt"]
        }
      }
    },
    required: ["title", "pages"]
  };

  const prompt = `
    You are a master storyteller and children's book editor. 
    Transform the following essay into a visually evocative storybook. 
    Break the essay down into 5 to 8 distinct scenes (pages).
    For each page, write a short, engaging narration suitable for a general audience, maintaining the core message of the essay but simplifying the language for storytelling.
    Also provide a highly detailed, artistic image prompt for each page that captures the essence of the narration.
    
    Essay:
    "${essay}"
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: schema,
      // High thinking budget for better narrative structure
      thinkingConfig: { thinkingBudget: 2048 } 
    }
  });

  const text = response.text;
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
  const enhancedPrompt = `A high-quality, digital painting style illustration. Whimsical, warm lighting, detailed texture. ${imagePrompt}`;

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