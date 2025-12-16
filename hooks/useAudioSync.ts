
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
  
  // Track the last index we initiated a sync for to avoid redundant state updates.
  const lastSyncedIndexRef = useRef(currentPageIndex);
  
  // Flag to indicate if we are currently performing a programmatic seek (clicking Next/Prev).
  // This prevents the sync loop from reverting the page index while the audio is seeking.
  const isProgrammaticSeek = useRef(false);
  
  // RequestAnimationFrame ID
  const rafRef = useRef<number | null>(null);

  // Sync state with ref when it changes externally (e.g. manual navigation)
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
    
    // Guard conditions:
    // 1. Audio must exist
    // 2. Sync must be enabled
    // 3. Must not be seeking programmatically (prevents fighting)
    // 4. Story must have pages
    if (!audio || !isSyncEnabled || isProgrammaticSeek.current || !story.pages.length) return;
    
    // If paused, we still sync once (handled by event listeners), but generally we don't need to loop.
    // However, keeping the check strict on 'paused' inside the loop might be safer.

    const currentTime = audio.currentTime;
    
    // Find the page that corresponds to the current timestamp.
    // Logic: The active page is the last page with startTime <= currentTime.
    let activeIndex = -1;

    for (let i = 0; i < story.pages.length; i++) {
        const pageStart = story.pages[i].startTime;
        
        // Ignore pages with no timestamp (text-only fallback)
        if (pageStart === undefined) continue;

        if (currentTime >= pageStart) {
            activeIndex = i;
        } else {
            // Since pages are sorted by time, if we pass the current time, stop.
            break;
        }
    }

    // If no page matched (e.g. before first timestamp), default to 0
    if (activeIndex === -1) activeIndex = 0;

    // Only trigger update if different from what we think it is
    if (activeIndex !== lastSyncedIndexRef.current) {
        lastSyncedIndexRef.current = activeIndex;
        setCurrentPageIndex(activeIndex);
    }
  }, [story.pages, isSyncEnabled, setCurrentPageIndex]);

  // Event Listeners & Loop Management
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
        // Sync once on pause to ensure UI is accurate to the frame we stopped on
        performSync();
    };

    const onSeeking = () => {
      // If user is scrubbing via native controls, isProgrammaticSeek is false, so we sync immediately for responsiveness.
      // If we called syncAudioToPage, isProgrammaticSeek is true, so we skip sync to avoid jitter.
      if (!isProgrammaticSeek.current) {
        performSync();
      }
    };

    const onSeeked = () => {
      // Seek finished. Release the lock if it was held.
      if (isProgrammaticSeek.current) {
        isProgrammaticSeek.current = false;
      }
      // Perform a final sync to snap to exact frame
      performSync();
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onPause);
    audio.addEventListener('seeking', onSeeking);
    audio.addEventListener('seeked', onSeeked);

    return () => {
        audio.removeEventListener('play', onPlay);
        audio.removeEventListener('pause', onPause);
        audio.removeEventListener('ended', onPause);
        audio.removeEventListener('seeking', onSeeking);
        audio.removeEventListener('seeked', onSeeked);
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [performSync]);


  // Page -> Audio Sync (Manual Trigger via UI)
  const syncAudioToPage = (pageIndex: number) => {
    const audio = audioRef.current;
    const page = story.pages[pageIndex];

    if (audio && isSyncEnabled && page.startTime !== undefined) {
      // Set lock to prevent the sync loop from overriding our manual navigation
      isProgrammaticSeek.current = true;
      
      // Update local ref immediately so we know where we intend to be
      lastSyncedIndexRef.current = pageIndex;
      
      // Perform the seek
      audio.currentTime = page.startTime;
      
      // Safety timeout: In case 'seeked' event doesn't fire (rare), release lock after 1s
      setTimeout(() => {
        if (isProgrammaticSeek.current) {
            isProgrammaticSeek.current = false;
        }
      }, 1000);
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
