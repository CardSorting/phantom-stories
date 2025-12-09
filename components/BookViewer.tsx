import React, { useState } from 'react';
import { Story } from '../types';
import { Button } from './Button';
import { useAudioSync } from '../hooks/useAudioSync';
import { VideoExportModal } from './VideoExportModal';

interface BookViewerProps {
  story: Story;
  onReset: () => void;
}

export const BookViewer: React.FC<BookViewerProps> = ({ story, onReset }) => {
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [showExportModal, setShowExportModal] = useState(false);
  
  // Use custom hook for audio logic
  const { 
    audioRef, 
    audioUrl, 
    isSyncEnabled, 
    setIsSyncEnabled, 
    syncAudioToPage 
  } = useAudioSync(story, currentPageIndex, setCurrentPageIndex);

  const currentPage = story.pages[currentPageIndex];
  const totalPages = story.pages.length;

  const goToNext = () => {
    if (currentPageIndex < totalPages - 1) {
      const nextIndex = currentPageIndex + 1;
      setCurrentPageIndex(nextIndex);
      // Trigger sync logic if enabled
      syncAudioToPage(nextIndex);
    }
  };

  const goToPrev = () => {
    if (currentPageIndex > 0) {
      const prevIndex = currentPageIndex - 1;
      setCurrentPageIndex(prevIndex);
      // Trigger sync logic if enabled
      syncAudioToPage(prevIndex);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] w-full max-w-5xl mx-auto px-4 py-8">
      
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-4xl md:text-5xl font-serif text-stone-800 mb-2">{story.title}</h1>
        <div className="w-24 h-1 bg-indigo-600 mx-auto rounded-full opacity-20"></div>
      </div>

      {/* Book Container */}
      <div className="w-full bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[600px] border border-stone-200">
        
        {/* Left Side: Image */}
        <div className="w-full md:w-1/2 bg-stone-100 relative flex items-center justify-center p-6 md:p-12 overflow-hidden group">
          <div className="absolute inset-0 bg-stone-200 animate-pulse" /> {/* Placeholder background */}
          
          {currentPage.imageData ? (
            <img 
              src={`data:image/png;base64,${currentPage.imageData}`} 
              alt={`Illustration for page ${currentPage.pageNumber}`}
              className="relative z-10 w-full h-auto object-cover rounded-lg shadow-md transform transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="relative z-10 flex flex-col items-center justify-center text-stone-400">
              <svg className="w-16 h-16 mb-4 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="font-medium animate-pulse">Painting illustration...</p>
            </div>
          )}
          
          {/* Page Number (Mobile) */}
          <div className="absolute bottom-4 right-4 md:hidden bg-black/50 text-white px-3 py-1 rounded-full text-xs">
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
                       {Math.floor(currentPage.startTime / 60)}:{(currentPage.startTime % 60).toFixed(0).padStart(2, '0')}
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
               
               {isSyncEnabled && (
                 <p className="text-[10px] text-center text-indigo-400 mt-2">
                   Auto-turn enabled • Navigation seeks audio
                 </p>
               )}
            </div>
          )}
          
          <div className="flex items-center justify-between mt-8 pt-8 border-t border-stone-200/50">
             <div className="hidden md:block text-stone-400 font-serif italic">
               Page {currentPageIndex + 1} of {totalPages}
             </div>
             <div className="flex gap-4 ml-auto">
               <button 
                 onClick={goToPrev}
                 disabled={currentPageIndex === 0}
                 className="p-3 rounded-full hover:bg-stone-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-stone-600"
               >
                 <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                 </svg>
               </button>
               <button 
                 onClick={goToNext}
                 disabled={currentPageIndex === totalPages - 1}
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
        {story.audioId && (
          <Button variant="secondary" onClick={() => setShowExportModal(true)}>
             <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
             </svg>
             Export as Video
          </Button>
        )}
      </div>

      {showExportModal && (
        <VideoExportModal story={story} onClose={() => setShowExportModal(false)} />
      )}
    </div>
  );
};