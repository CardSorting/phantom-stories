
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
  styleIds?: string[]; // Track which styles were used (Array for combinations)
}

export enum AppState {
  API_KEY_SELECT = 'API_KEY_SELECT',
  INPUT = 'INPUT',
  PROCESSING_TEXT = 'PROCESSING_TEXT',
  PROCESSING_IMAGES = 'PROCESSING_IMAGES',
  VIEWING = 'VIEWING',
  ERROR = 'ERROR'
}
