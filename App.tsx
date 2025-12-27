
import React, { useEffect } from 'react';
import { AppState } from './types';
import { ApiSelectionModal } from './components/ApiSelectionModal';
import { InputSection } from './components/InputSection';
import { BookViewer } from './components/BookViewer';
import { LoadingState } from './components/LoadingState';

// Hooks
import { useAppInitialization } from './hooks/useAppInitialization';
import { useStoryGeneration } from './hooks/useStoryGeneration';

const App: React.FC = () => {
  const { initialAppState, isInitialized } = useAppInitialization();
  const { 
    appState, 
    setAppState, 
    story, 
    loadingStatus, 
    loadingProgress, 
    error, 
    generateStory, 
    resetStory 
  } = useStoryGeneration();

  // Sync initial state when init completes
  useEffect(() => {
    if (isInitialized && appState === AppState.INPUT) {
       setAppState(initialAppState);
    }
  }, [isInitialized, initialAppState, setAppState]);

  const handleApiKeySuccess = () => {
    setAppState(AppState.INPUT);
  };

  if (!isInitialized) {
    return <div className="h-screen flex items-center justify-center bg-stone-50"><LoadingState status="Initializing..." /></div>;
  }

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
            Gemini 3 Flash & 2.5 Flash Image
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
            <InputSection onSubmit={generateStory} isLoading={false} />
          </div>
        )}

        {appState === AppState.PROCESSING_TEXT && (
          <LoadingState status={loadingStatus} progress={loadingProgress} />
        )}

        {appState === AppState.VIEWING && story && (
          <div className="w-full animate-fade-in">
            <BookViewer story={story} onReset={resetStory} />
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
              onClick={resetStory}
              className="px-6 py-2 bg-stone-800 text-white rounded-lg hover:bg-stone-900 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="w-full py-6 text-center text-stone-400 text-sm border-t border-stone-200 bg-white">
        <p>Powered by Google Gemini 3 Flash & Nano Banana (Flash Image)</p>
      </footer>
    </div>
  );
};

export default App;
