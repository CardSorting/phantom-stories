
import { Story } from "../types";
import { generatePageImage } from "./geminiService";
import { getCachedResource, writeResource } from "../utils/resourceCache";
import { getStylePromptModifier } from "../data/styles/registry";

/**
 * Manages lazy loading and caching of images for the video renderer.
 * Ensures we don't hold 200+ high-res images in memory at once.
 */
export class ImageBufferService {
  private cache = new Map<number, HTMLImageElement>();
  private pending = new Map<number, Promise<HTMLImageElement | null>>();
  private styleModifier: string;
  private readonly WINDOW_SIZE = 4; // Number of images to look ahead

  constructor(private story: Story) {
    this.styleModifier = getStylePromptModifier(story.styleIds);
  }

  /**
   * Retrieves an image for a specific page index.
   * Automatically triggers prefetching for subsequent pages.
   */
  async getImage(index: number): Promise<HTMLImageElement | null> {
    // 1. Cleanup old images to free memory
    this.cleanup(index);

    // 2. Prefetch upcoming images
    this.prefetch(index);

    // 3. Get current image
    return this.load(index);
  }

  private async load(index: number): Promise<HTMLImageElement | null> {
    if (index < 0 || index >= this.story.pages.length) return null;

    // Check memory cache
    if (this.cache.has(index)) {
      return this.cache.get(index)!;
    }

    // Check pending requests
    if (this.pending.has(index)) {
      return this.pending.get(index)!;
    }

    // Start loading
    const promise = this.loadImageInternal(index);
    this.pending.set(index, promise);
    
    try {
      const result = await promise;
      if (result) {
        this.cache.set(index, result);
      }
      return result;
    } finally {
      this.pending.delete(index);
    }
  }

  private async loadImageInternal(index: number): Promise<HTMLImageElement | null> {
    const page = this.story.pages[index];
    let imageData = page.imageData;

    // If data is missing in the story object, check global cache or generate
    if (!imageData) {
       const cacheKey = `img-${index}-${page.imagePrompt.substring(0, 32)}`;
       imageData = getCachedResource(cacheKey);

       if (!imageData) {
         try {
           // On-demand generation
           // console.log(`Buffer: Generating image for page ${index}`);
           imageData = await generatePageImage(page.imagePrompt, this.styleModifier);
           writeResource(cacheKey, imageData);
           page.imageData = imageData; // Update story ref
         } catch (e) {
           console.error(`Failed to generate image for page ${index}`, e);
           return null;
         }
       }
    }

    if (!imageData) return null;

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = `data:image/png;base64,${imageData}`;
    });
  }

  private prefetch(currentIndex: number) {
    for (let i = 1; i <= this.WINDOW_SIZE; i++) {
      const nextIndex = currentIndex + i;
      if (nextIndex < this.story.pages.length) {
        // Trigger load but don't await
        if (!this.cache.has(nextIndex) && !this.pending.has(nextIndex)) {
            this.load(nextIndex).catch(() => {});
        }
      }
    }
  }

  private cleanup(currentIndex: number) {
    for (const key of this.cache.keys()) {
      // Keep a small buffer behind the current index (e.g., for crossfades or rapid reverses)
      // Remove anything older than index - 2 or further ahead than index + WINDOW + 2
      if (key < currentIndex - 2 || key > currentIndex + this.WINDOW_SIZE + 2) {
        this.cache.delete(key);
      }
    }
  }
}
