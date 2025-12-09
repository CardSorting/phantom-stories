
export interface StoryPage {
  pageNumber: number;
  slideTitle?: string;
  narration: string;
  imagePrompt: string;
  imageData?: string; // base64
  isLoadingImage?: boolean;
  startTime?: number; // timestamp in seconds for audio sync
}

export interface Story {
  id?: string;
  title: string;
  pages: StoryPage[];
  audioId?: string; // Reference to IndexedDB key
  styleId?: string; // Track which style was used
}

export enum AppState {
  API_KEY_SELECT = 'API_KEY_SELECT',
  INPUT = 'INPUT',
  PROCESSING_TEXT = 'PROCESSING_TEXT',
  PROCESSING_IMAGES = 'PROCESSING_IMAGES',
  VIEWING = 'VIEWING',
  ERROR = 'ERROR'
}

// --- Style System Types ---

export interface ArtStyle {
  id: string;
  label: string;
  promptModifier: string; // The specific instructions added to the LLM prompt
  emoji: string;
  description: string;
}

export interface StyleCategory {
  id: string;
  label: string;
  styles: ArtStyle[];
}
