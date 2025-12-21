
import React, { useState, Suspense, useRef } from 'react';
import { Story } from '../types';
import { Button } from './Button';
import { useAudioSync } from '../hooks/useAudioSync';
import { useStoryNavigation } from '../hooks/useStoryNavigation';
import { useImagePreloader } from '../hooks/useImagePreloader';
import { VideoExportModal } from './VideoExportModal';
import { BookExportModal } from './BookExportModal';
import { getStylePromptModifier } from '../data/styles/registry';
import { AsyncPageIllustration } from './AsyncPageIllustration';
import { ErrorBoundary } from './ErrorBoundary';
import { formatTime } from '../utils/timeUtils';

interface BookViewerProps {
  story: Story;
  onReset: () => void;
}

export const BookViewer: React.FC<BookViewerProps> = ({ story: initialStory, onReset }) => {
  // We use a ref to track the story object because we might update its pages 
  // with generated image data, but we don't necessarily need to trigger a full re-render
  // of the viewer for that, as AsyncPageIllustration handles the visual part.
  const storyRef = useRef<Story>(initialStory);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showBookExportModal, setShowBookExportModal] = useState(false);
  
  const totalPages = storyRef.current.pages.length;
  
  // Custom hooks
  const { 
    currentPageIndex, 
    setCurrentPageIndex, 
    goToNext, 
    goToPrev, 
    isFirstPage, 
    isLastPage 
  } = useStoryNavigation(totalPages);

  const { 
    audioRef, 
    audioUrl, 
    isSyncEnabled, 
    setIsSyncEnabled, 
    syncAudioToPage 
  } = useAudioSync(storyRef.current, currentPageIndex, setCurrentPageIndex);

  // Initialize background image generation queue
  useImagePreloader(storyRef.current, currentPageIndex);

  const currentPage = storyRef.current.pages[currentPageIndex];
  const styleModifier = getStylePromptModifier(storyRef.current.styleIds);

  const handleNext = () => {
    const newIndex = goToNext();
    syncAudioToPage(newIndex);
  };

  const handlePrev = () => {
    const newIndex = goToPrev();
    syncAudioToPage(newIndex);
  };

  const handleImageLoaded = (base64Data: string) => {
    if (storyRef.current.pages[currentPageIndex]) {
      storyRef.current.pages[currentPageIndex].imageData = base64Data;
    }
  };

  // Loading spinner for Suspense
  const ImageLoader = () => (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-stone-400 bg-stone-100 z-20">
      <div className="relative w-12 h-12 mb-4">
        <div className="absolute inset-0 border-4 border-stone-200 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
      </div>
      <p className="font-medium animate-pulse text-sm">Painting...</p>
    </div>
  );

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] w-full max-w-5xl mx-auto px-4 py-8">
      
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-4xl md:text-5xl font-serif text-stone-800 mb-2">{storyRef.current.title}</h1>
        <div className="w-24 h-1 bg-indigo-600 mx-auto rounded-full opacity-20"></div>
      </div>

      {/* Book Container */}
      <div className="w-full bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[600px] border border-stone-200">
        
        {/* Left Side: Image (Suspense Wrapper) */}
        <div className="w-full md:w-1/2 bg-stone-100 relative flex items-center justify-center p-6 md:p-12 overflow-hidden group">
          <div className="absolute inset-0 bg-stone-200/50" /> {/* Backdrop */}
          
          <ErrorBoundary>
            <Suspense fallback={<ImageLoader />}>
              <AsyncPageIllustration
                key={currentPageIndex} // Force re-render on page change to trigger suspense
                pageIndex={currentPageIndex}
                imagePrompt={currentPage.imagePrompt}
                styleModifier={styleModifier}
                onImageLoaded={handleImageLoaded}
                cachedData={currentPage.imageData}
              />
            </Suspense>
          </ErrorBoundary>
          
          {/* Page Number (Mobile) */}
          <div className="absolute bottom-4 right-4 md:hidden bg-black/50 text-white px-3 py-1 rounded-full text-xs z-30">
            {currentPageIndex + 1} / {totalPages}
          </div>
        </div>

        {/* Right Side: Text & Controls */}
        <div className="w-full md:w-1/2 p-8 md:p-16 flex flex-col justify-between bg-[#fffcf5]">
          <div className="flex-1 flex flex-col justify-center">
            {currentPage.slideTitle && (
              <h3 className="font-serif text-2xl text-stone-600 mb-6 italic border-b border-stone-200 pb-2 inline-block">
                {currentPage.slideTitle}
              </h3>
            )}
            <p className="font-serif text-xl md:text-2xl leading-relaxed text-stone-800 drop-shadow-sm first-letter:text-5xl first-letter:font-serif first-letter:font-bold first-letter:text-indigo-600 first-letter:mr-2 first-letter:float-left">
              {currentPage.narration}
            </p>
          </div>

          {/* Audio Player (If Available) */}
          {audioUrl && (
            <div className="mt-8 p-4 bg-indigo-50 rounded-xl border border-indigo-100 shadow-inner">
               <div className="flex items-center justify-between mb-3">
                 <div className="flex items-center gap-2">
                   <span className="text-xs font-bold text-indigo-800 uppercase tracking-wide">Audio Essay</span>
                   {currentPage.startTime !== undefined && (
                     <span className="text-[10px] bg-indigo-200 text-indigo-800 px-1.5 py-0.5 rounded-full">
                       {formatTime(currentPage.startTime)}
                     </span>
                   )}
                 </div>
                 
                 <div className="flex items-center gap-2">
                   <label className="text-xs text-indigo-700 font-medium cursor-pointer select-none flex items-center gap-1.5">
                     <span>Sync</span>
                     <div 
                       className={`w-8 h-4 rounded-full p-0.5 transition-colors duration-200 ${isSyncEnabled ? 'bg-indigo-600' : 'bg-stone-300'}`}
                       onClick={() => setIsSyncEnabled(!isSyncEnabled)}
                     >
                       <div className={`w-3 h-3 bg-white rounded-full shadow-sm transform transition-transform duration-200 ${isSyncEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                     </div>
                   </label>
                 </div>
               </div>
               
               <audio 
                 ref={audioRef} 
                 src={audioUrl} 
                 controls 
                 className="w-full h-8 accent-indigo-600" 
                 controlsList="nodownload"
               />
            </div>
          )}
          
          <div className="flex items-center justify-between mt-8 pt-8 border-t border-stone-200/50">
             <div className="hidden md:block text-stone-400 font-serif italic">
               Page {currentPageIndex + 1} of {totalPages}
             </div>
             <div className="flex gap-4 ml-auto">
               <button 
                 onClick={handlePrev}
                 disabled={isFirstPage}
                 className="p-3 rounded-full hover:bg-stone-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-stone-600"
               >
                 <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                 </svg>
               </button>
               <button 
                 onClick={handleNext}
                 disabled={isLastPage}
                 className="p-3 rounded-full bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed disabled:bg-stone-300 transition-colors shadow-lg shadow-indigo-200 disabled:shadow-none"
               >
                 <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                 </svg>
               </button>
             </div>
          </div>
        </div>
      </div>

      <div className="mt-12 flex flex-col md:flex-row gap-4 items-center">
        <Button variant="outline" onClick={onReset}>Create Another Story</Button>
        <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setShowBookExportModal(true)}>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                Download Book
            </Button>
            
            {storyRef.current.audioId && (
            <Button variant="secondary" onClick={() => setShowExportModal(true)}>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Export Video
            </Button>
            )}
        </div>
      </div>

      {showExportModal && (
        <VideoExportModal story={storyRef.current} onClose={() => setShowExportModal(false)} />
      )}
      
      {showBookExportModal && (
        <BookExportModal story={storyRef.current} onClose={() => setShowBookExportModal(false)} />
      )}
    </div>
  );
};
