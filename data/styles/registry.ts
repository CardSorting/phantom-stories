import { ArtStyle, StyleCategory } from "./types";
import { 
  animeCategory, 
  trendyCategory, 
  globalCategory, 
  digitalCategory, 
  traditionalCategory, 
  photographyCategory 
} from "./categories";

export const STYLE_CATEGORIES: StyleCategory[] = [
  animeCategory,
  trendyCategory,
  globalCategory,
  digitalCategory,
  traditionalCategory,
  photographyCategory
];

export const DEFAULT_STYLE_ID = 'dream-digital';

/**
 * Flattens the categories to find a specific style by ID.
 */
export const getStyleById = (id: string): ArtStyle | undefined => {
  for (const category of STYLE_CATEGORIES) {
    const found = category.styles.find(s => s.id === id);
    if (found) return found;
  }
  return undefined;
};

/**
 * Returns the prompt modifier for a given style ID, or the default if not found.
 */
export const getStylePromptModifier = (id?: string): string => {
  const style = getStyleById(id || DEFAULT_STYLE_ID);
  return style ? style.promptModifier : '';
};
