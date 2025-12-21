
import { ArtStyle, StyleCategory } from "./types";
import { 
  animeCategory, 
  trendyCategory, 
  globalCategory, 
  digitalCategory, 
  traditionalCategory, 
  photographyCategory,
  corporateCategory,
  actionsCategory
} from "./categories";

export const STYLE_CATEGORIES: StyleCategory[] = [
  animeCategory,
  trendyCategory,
  globalCategory,
  digitalCategory,
  traditionalCategory,
  photographyCategory,
  corporateCategory,
  actionsCategory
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
 * Returns the combined prompt modifier for a given style ID or array of IDs.
 */
export const getStylePromptModifier = (ids?: string[] | string): string => {
  if (!ids) return getStyleById(DEFAULT_STYLE_ID)?.promptModifier || '';
  
  const idArray = Array.isArray(ids) ? ids : [ids];
  if (idArray.length === 0) return getStyleById(DEFAULT_STYLE_ID)?.promptModifier || '';

  return idArray
    .map(id => getStyleById(id)?.promptModifier || '')
    .filter(Boolean)
    .join('. ');
};
