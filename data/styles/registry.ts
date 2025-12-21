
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
 * Applies heavy weighting to the first style in the list to prevent drift.
 */
export const getStylePromptModifier = (ids?: string[] | string): string => {
  if (!ids) return getStyleById(DEFAULT_STYLE_ID)?.promptModifier || '';
  
  const idArray = Array.isArray(ids) ? ids : [ids];
  if (idArray.length === 0) return getStyleById(DEFAULT_STYLE_ID)?.promptModifier || '';

  // 1. Identify Primary vs Secondary
  const primaryId = idArray[0];
  const primaryStyle = getStyleById(primaryId);
  
  if (!primaryStyle) return '';

  // If only one style, return strictly that style's modifier
  if (idArray.length === 1) {
    return primaryStyle.promptModifier;
  }

  // 2. Gather Secondary Styles
  const secondaryStyles = idArray.slice(1)
    .map(id => getStyleById(id))
    .filter((s): s is ArtStyle => !!s);

  // 3. Construct Weighted Prompt
  // We explicitly tell the model that the first style is the "VISUAL CONTAINER" 
  // and subsequent styles are "CONTENT ELEMENTS" or "THEMATIC INFLUENCES".
  
  const primaryPart = `PRIMARY ART STYLE (Dominant Aesthetic): ${primaryStyle.promptModifier}`;
  
  const secondaryPart = secondaryStyles.map(s => {
    // We slightly dilute the secondary prompts by labeling them as context/action
    return `Influenced by: ${s.promptModifier}`;
  }).join('. ');

  // The instruction at the end is crucial for overriding conflicting signals (e.g. dark colors in a pastel style)
  return `${primaryPart}. ${secondaryPart}. CRITICAL INSTRUCTION: Render the secondary influences strictly using the PRIMARY ART STYLE'S color palette, lighting, and rendering technique. Do not deviate from the primary aesthetic.`;
};
