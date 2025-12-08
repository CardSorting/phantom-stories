import React, { useState, useEffect, useCallback } from 'react';
import { AppState, Story } from './types';
import { checkApiKeySelection, generateStoryStructure, generateStoryStructureFromAudio, generatePageImage } from './services/geminiService';
import { initDB, saveAudio } from './services/storageService';
import { ApiSelectionModal } from './components/ApiSelectionModal';
import { InputSection } from './components/InputSection';
import { BookViewer } from './components/BookViewer';
import { LoadingState } from './components/LoadingState';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.INPUT);
  const [story, setStory] = useState<Story | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<string>('');
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  // Initial check for API Key selection and DB init
  useEffect(() => {
    const init = async () => {
      try {
        await initDB(); // Initialize IndexedDB
        const hasKey = await checkApiKeySelection();
        if (!hasKey) {
          setAppState(AppState.API_KEY_SELECT);
        } else {
          setAppState(AppState.INPUT);
        }
      } catch (e) {
        console.error("Failed to initialize app", e);
        // Fallback
        setAppState(AppState.INPUT); 
      }
    };
    init();
  }, []);

  const handleApiKeySuccess = () => {
    setAppState(AppState.INPUT);
  };

  const handleCreateStory = async (input: { type: 'text' | 'audio'; data: string; mimeType?: string; file?: File }) => {
    setAppState(AppState.PROCESSING_TEXT);
    setLoadingStatus(input.type === 'audio' ? 'Listening to your audio...' : 'Reading your essay...');
    setLoadingProgress(10);
    setError(null);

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
         generatedStory = await generateStoryStructureFromAudio(input.data, input.mimeType);
      } else {
         generatedStory = await generateStoryStructure(input.data);
      }

      // Attach audio ID to story if it exists
      if (audioId) {
        generatedStory.audioId = audioId;
      }

      setStory(generatedStory);
      setLoadingProgress(30);
      setAppState(AppState.PROCESSING_IMAGES);
      
      // Step 2: Generate Images one by one (or in parallel batches)
      const totalPages = generatedStory.pages.length;
      const pagesWithImages = [...generatedStory.pages];

      for (let i = 0; i < totalPages; i++) {
        setLoadingStatus(`Painting illustration for page ${i + 1} of ${totalPages}...`);
        try {
          const imageData = await generatePageImage(pagesWithImages[i].imagePrompt);
          pagesWithImages[i].imageData = imageData;
        } catch (imgError) {
          console.error(`Failed to generate image for page ${i + 1}`, imgError);
          // Don't fail the whole app, just leave image undefined (UI handles this)
        }
        
        // Update progress
        const progress = 30 + ((i + 1) / totalPages) * 70;
        setLoadingProgress(progress);
      }

      setStory({ ...generatedStory, pages: pagesWithImages });
      setAppState(AppState.VIEWING);

    } catch (e: any) {
      console.error(e);
      setError(e.message || "Something went wrong while weaving your story.");
      setAppState(AppState.ERROR);
    }
  };

  const handleReset = () => {
    setStory(null);
    setAppState(AppState.INPUT);
    setError(null);
    setLoadingProgress(0);
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Navigation / Header */}
      <nav className="w-full bg-white/80 backdrop-blur-md border-b border-stone-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📚</span>
            <span className="font-serif font-bold text-xl tracking-tight text-stone-800">Storybook Weaver</span>
          </div>
          <div className="text-xs font-medium bg-indigo-50 text-indigo-700 px-2 py-1 rounded border border-indigo-100">
            Gemini 3 Pro Preview
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)]">
        
        {appState === AppState.API_KEY_SELECT && (
          <ApiSelectionModal onSuccess={handleApiKeySuccess} />
        )}

        {appState === AppState.INPUT && (
          <div className="w-full animate-fade-in-up">
            <InputSection onSubmit={handleCreateStory} isLoading={false} />
          </div>
        )}

        {(appState === AppState.PROCESSING_TEXT || appState === AppState.PROCESSING_IMAGES) && (
          <LoadingState status={loadingStatus} progress={loadingProgress} />
        )}

        {appState === AppState.VIEWING && story && (
          <div className="w-full animate-fade-in">
            <BookViewer story={story} onReset={handleReset} />
          </div>
        )}

        {appState === AppState.ERROR && (
          <div className="text-center max-w-md mx-auto p-8 bg-white rounded-2xl shadow-xl border border-red-100">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-stone-800 mb-2">Oh no! The ink spilled.</h3>
            <p className="text-stone-600 mb-6">{error}</p>
            <button 
              onClick={handleReset}
              className="px-6 py-2 bg-stone-800 text-white rounded-lg hover:bg-stone-900 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="w-full py-6 text-center text-stone-400 text-sm border-t border-stone-200 bg-white">
        <p>Powered by Google Gemini 3 Pro & Nano Banana Pro</p>
      </footer>
    </div>
  );
};

export default App;
