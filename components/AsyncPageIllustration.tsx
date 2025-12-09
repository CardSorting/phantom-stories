
import React, { useEffect } from 'react';
import { readResource } from '../utils/resourceCache';
import { generatePageImage } from '../services/geminiService';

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
  // Create a unique key for the cache based on prompt and style
  // We use pageIndex to ensure uniqueness if prompts are identical
  const cacheKey = `img-${pageIndex}-${imagePrompt.substring(0, 32)}`;

  // If data was passed in (e.g. from previous generation), use it, otherwise suspend
  const fetcher = async () => {
    if (cachedData) return cachedData;
    return await generatePageImage(imagePrompt, styleModifier);
  };

  const imageData = readResource<string>(cacheKey, fetcher);

  // Effect to notify parent when data is available (to update story state for export)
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
