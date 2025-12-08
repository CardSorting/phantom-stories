import { useState, useEffect, useRef } from 'react';
import { Story } from '../types';
import { getAudio } from '../services/storageService';

export const useAudioSync = (
  story: Story,
  currentPageIndex: number,
  setCurrentPageIndex: (index: number) => void
) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isSyncEnabled, setIsSyncEnabled] = useState(true);
  
  // Flag to prevent feedback loops (Page change -> Seek -> Time Update -> Page Change)
  const isSeeking = useRef(false);

  // Load Audio
  useEffect(() => {
    let url: string | null = null;
    const load = async () => {
      if (story.audioId) {
        try {
          const blob = await getAudio(story.audioId);
          if (blob) {
            url = URL.createObjectURL(blob);
            setAudioUrl(url);
          }
        } catch (e) {
          console.error("Failed to load audio", e);
        }
      }
    };
    load();
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [story.audioId]);

  // Audio -> Page Sync (Auto-turn pages)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isSyncEnabled || !story.pages.length) return;

    const handleTimeUpdate = () => {
      // If we are currently seeking due to a manual page turn, ignore time updates
      if (isSeeking.current) return;

      const currentTime = audio.currentTime;
      
      // Find the correct page for this time
      let activeIndex = -1;
      
      // Iterate to find the last page that started before current time
      // This assumes pages are sorted by startTime (which they should be naturally)
      for (let i = 0; i < story.pages.length; i++) {
        const pageStart = story.pages[i].startTime;
        
        // 0.2s tolerance
        if (pageStart !== undefined && pageStart <= currentTime + 0.2) {
          activeIndex = i;
        } else if (pageStart !== undefined && pageStart > currentTime + 0.2) {
          // Optimization: pages are ordered, so we can stop once we pass the current time
          break;
        }
      }

      // Only update if index changed, is valid, and matches the narrative flow
      if (activeIndex !== -1 && activeIndex !== currentPageIndex) {
        setCurrentPageIndex(activeIndex);
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    return () => audio.removeEventListener('timeupdate', handleTimeUpdate);
  }, [story.pages, isSyncEnabled, currentPageIndex, setCurrentPageIndex]);

  // Page -> Audio Sync (Manual Trigger)
  const syncAudioToPage = (pageIndex: number) => {
    const audio = audioRef.current;
    const page = story.pages[pageIndex];

    if (audio && isSyncEnabled && page.startTime !== undefined) {
      isSeeking.current = true;
      audio.currentTime = page.startTime;
      
      // Release seek lock after a delay to ensure the timeupdate event 
      // doesn't immediately try to revert the page change
      setTimeout(() => {
        isSeeking.current = false;
      }, 300);
    }
  };

  return {
    audioRef,
    audioUrl,
    isSyncEnabled,
    setIsSyncEnabled,
    syncAudioToPage
  };
};