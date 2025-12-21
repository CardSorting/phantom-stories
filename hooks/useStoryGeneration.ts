
import { useState } from 'react';
import { AppState, Story } from '../types';
import { generateStoryStructure, generateStoryStructureFromAudio } from '../services/geminiService';
import { saveAudio } from '../services/storageService';

interface StoryGenerationState {
  appState: AppState;
  story: Story | null;
  loadingStatus: string;
  loadingProgress: number;
  error: string | null;
}

interface GenerateInput {
  type: 'text' | 'audio';
  data: string;
  mimeType?: string;
  file?: File;
  styleIds?: string[];
  context?: string;
}

export const useStoryGeneration = (initialState: AppState = AppState.INPUT) => {
  const [state, setState] = useState<StoryGenerationState>({
    appState: initialState,
    story: null,
    loadingStatus: '',
    loadingProgress: 0,
    error: null,
  });

  const setAppState = (appState: AppState) => setState(prev => ({ ...prev, appState }));

  const generateStory = async (input: GenerateInput) => {
    setState(prev => ({
      ...prev,
      appState: AppState.PROCESSING_TEXT,
      loadingStatus: input.type === 'audio' ? 'Listening to your audio...' : 'Reading your essay...',
      loadingProgress: 10,
      error: null
    }));

    try {
      // Step 0: Save Audio if present
      let audioId: string | undefined;
      if (input.type === 'audio' && input.file) {
        audioId = `audio-${Date.now()}`;
        await saveAudio(audioId, input.file);
      }

      // Step 1: Generate Story Structure (Text or Audio)
      let generatedStory: Story;
      
      if (input.type === 'audio') {
         if (!input.mimeType) throw new Error("Audio type missing");
         generatedStory = await generateStoryStructureFromAudio(input.data, input.mimeType, input.context, input.styleIds);
      } else {
         generatedStory = await generateStoryStructure(input.data, input.context, input.styleIds);
      }

      // Attach metadata
      if (audioId) generatedStory.audioId = audioId;
      if (input.styleIds) generatedStory.styleIds = input.styleIds;

      // Step 2: Update State & Transition
      setState({
        appState: AppState.VIEWING,
        story: generatedStory,
        loadingStatus: '',
        loadingProgress: 100,
        error: null
      });

    } catch (e: any) {
      console.error(e);
      setState(prev => ({
        ...prev,
        appState: AppState.ERROR,
        error: e.message || "Something went wrong while weaving your story."
      }));
    }
  };

  const resetStory = () => {
    setState({
      appState: AppState.INPUT,
      story: null,
      loadingStatus: '',
      loadingProgress: 0,
      error: null
    });
  };

  return {
    ...state,
    setAppState,
    generateStory,
    resetStory
  };
};
