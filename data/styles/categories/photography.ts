
import { StyleCategory } from "../../../types";

export const photographyCategory: StyleCategory = {
  id: 'photography',
  label: 'Photography',
  styles: [
    {
      id: 'cinematic',
      label: 'Cinematic',
      emoji: '🎬',
      promptModifier: 'cinematic film still, wide shot, dramatic lighting, shallow depth of field, color graded, 35mm film grain, 4k, hyperrealistic',
      description: 'Dramatic, realistic, and film-like.'
    },
    {
      id: 'vintage',
      label: 'Vintage',
      emoji: '📸',
      promptModifier: 'vintage polaroid style, faded colors, film grain, light leaks, nostalgic atmosphere, 1970s aesthetic',
      description: 'Nostalgic, faded, and retro.'
    },
    {
      id: 'macro',
      label: 'Macro',
      emoji: '🔍',
      promptModifier: 'macro photography, extreme close-up, high detail, bokeh background, sharp focus, vibrant nature colors',
      description: 'Close-up, detailed, and sharp.'
    }
  ]
};
