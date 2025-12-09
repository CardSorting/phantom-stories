
import { useState, useEffect, useRef, useCallback } from 'react';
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
  
  // Track the last index we initiated a sync for, to avoid redundant state updates
  // and dependency cycles.
  const lastSyncedIndexRef = useRef(currentPageIndex);
  
  // Flag to prevent feedback loops (Page change -> Seek -> Time Update -> Page Change)
  const isSeeking = useRef(false);
  
  // RAF ID
  const rafRef = useRef<number | null>(null);

  // Sync state with ref when it changes externally (e.g. manual navigation without sync)
  useEffect(() => {
    lastSyncedIndexRef.current = currentPageIndex;
  }, [currentPageIndex]);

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

  // High-precision Sync Loop
  const performSync = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !isSyncEnabled || isSeeking.current || !story.pages.length) return;

    const currentTime = audio.currentTime;
    
    // Binary search could be faster for huge arrays, but linear is fine for <200 pages
    // Optimization: Start searching from the current page index?
    // No, because we might seek backwards. Linear scan is robust.
    
    let activeIndex = -1;
    for (let i = 0; i < story.pages.length; i++) {
        const pageStart = story.pages[i].startTime;
        if (pageStart !== undefined && pageStart <= currentTime + 0.1) {
             activeIndex = i;
        } else if (pageStart !== undefined && pageStart > currentTime + 0.1) {
             break; // Optimization: Pages are sorted
        }
    }

    // Only trigger update if different from what we think it is
    if (activeIndex !== -1 && activeIndex !== lastSyncedIndexRef.current) {
        lastSyncedIndexRef.current = activeIndex;
        setCurrentPageIndex(activeIndex);
    }
  }, [story.pages, isSyncEnabled, setCurrentPageIndex]);

  // Manage RAF Loop based on Play/Pause
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const loop = () => {
        performSync();
        rafRef.current = requestAnimationFrame(loop);
    };

    const onPlay = () => {
        if (!rafRef.current) {
            rafRef.current = requestAnimationFrame(loop);
        }
    };

    const onPause = () => {
        if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onPause);
    // seeking event is separate, we handle isSeeking ref manually via syncAudioToPage

    return () => {
        audio.removeEventListener('play', onPlay);
        audio.removeEventListener('pause', onPause);
        audio.removeEventListener('ended', onPause);
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [performSync]);


  // Page -> Audio Sync (Manual Trigger)
  const syncAudioToPage = (pageIndex: number) => {
    const audio = audioRef.current;
    const page = story.pages[pageIndex];

    if (audio && isSyncEnabled && page.startTime !== undefined) {
      isSeeking.current = true;
      
      // Exact seek
      audio.currentTime = page.startTime;
      
      // Update our local ref so the loop doesn't immediately try to change it back
      // if the seek takes a split second to reflect in currentTime.
      lastSyncedIndexRef.current = pageIndex;

      // Release seek lock after a delay
      setTimeout(() => {
        isSeeking.current = false;
      }, 500); 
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
