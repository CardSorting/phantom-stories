
import { useEffect, useRef } from 'react';
import { Story } from '../types';
import { imageQueue } from '../services/imageGenerationQueue';
import { generatePageImage } from '../services/geminiService';
import { getResourceStatus, writePromise } from '../utils/resourceCache';
import { getStylePromptModifier } from '../data/styles/registry';

// Helper to generate consistent cache keys
export const getImageCacheKey = (pageIndex: number, prompt: string) => 
  `img-${pageIndex}-${prompt.substring(0, 32)}`;

export const useImagePreloader = (story: Story, currentPageIndex: number) => {
  const storyRef = useRef(story);
  const styleModifier = getStylePromptModifier(story.styleIds);

  // Keep ref updated
  useEffect(() => {
    storyRef.current = story;
  }, [story]);

  // Priority Management Effect
  useEffect(() => {
    const manageQueue = () => {
      storyRef.current.pages.forEach((page, index) => {
        const key = getImageCacheKey(index, page.imagePrompt);
        
        // Skip if already done or failed
        const status = getResourceStatus(key);
        if (status === 'resolved' || status === 'rejected') {
           // Ensure story object has the data if resolved (in case of page navigation reload)
           // This sync is handled by AsyncPageIllustration usually, but safe to ignore here
           return;
        }

        // Calculate Priority
        // Current Page: 100
        // Next 1: 50
        // Next 2: 40
        // Previous 1: 30
        // Others: 1 (Background)
        const distance = index - currentPageIndex;
        let priority = 1;

        if (distance === 0) priority = 100;
        else if (distance === 1) priority = 50;
        else if (distance === 2) priority = 40;
        else if (distance === -1) priority = 30;
        else if (distance > 0 && distance < 5) priority = 10;
        
        // Define the task
        const task = async () => {
          const data = await generatePageImage(page.imagePrompt, styleModifier);
          // Update the mutable story object reference directly so standard navigation finds it
          // Note: This mutation doesn't trigger re-renders, which is intentional for performance.
          // AsyncPageIllustration handles the view update via Suspense/Cache.
          page.imageData = data; 
          return data;
        };

        // Enqueue
        // We use writePromise to bridge the Queue and the Cache.
        // If the key is missing from cache, we enqueue it and put the resulting promise in cache.
        if (status === 'missing') {
          const promise = imageQueue.enqueue(key, task, priority);
          writePromise(key, promise);
        } else {
          // If pending (status === 'pending'), we just update priority in the queue
          imageQueue.setPriority(key, priority);
        }
      });
    };

    manageQueue();
  }, [currentPageIndex, styleModifier]); // Re-run when page changes to update priorities
};
