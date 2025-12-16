
import React, { useEffect } from 'react';
import { readResource, writePromise } from '../utils/resourceCache';
import { generatePageImage } from '../services/geminiService';
import { imageQueue } from '../services/imageGenerationQueue';
import { getImageCacheKey } from '../hooks/useImagePreloader';

interface AsyncPageIllustrationProps {
  pageIndex: number;
  imagePrompt: string;
  styleModifier: string;
  onImageLoaded: (base64Data: string) => void;
  cachedData?: string; // If we already have it in the story object
}

export const AsyncPageIllustration: React.FC<AsyncPageIllustrationProps> = ({ 
  pageIndex, 
  imagePrompt, 
  styleModifier,
  onImageLoaded,
  cachedData
}) => {
  const cacheKey = getImageCacheKey(pageIndex, imagePrompt);

  const fetcher = async () => {
    // If we have data prop, return it immediately
    if (cachedData) return cachedData;

    // Use the queue with HIGH priority (100) since this is the active view
    return imageQueue.enqueue(cacheKey, async () => {
      return await generatePageImage(imagePrompt, styleModifier);
    }, 100);
  };

  // readResource will suspend if the key is pending (set by useImagePreloader or this component)
  const imageData = readResource<string>(cacheKey, fetcher);

  useEffect(() => {
    if (imageData && imageData !== cachedData) {
      onImageLoaded(imageData);
    }
  }, [imageData, cachedData, onImageLoaded]);

  return (
    <img 
      src={`data:image/png;base64,${imageData}`} 
      alt={`Illustration for page ${pageIndex + 1}`}
      className="relative z-10 w-full h-auto object-cover rounded-lg shadow-md animate-fade-in"
    />
  );
};
