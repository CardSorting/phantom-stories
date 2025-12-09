
import { StyleCategory } from "../../../types";

export const globalCategory: StyleCategory = {
  id: 'global',
  label: 'Global & Diverse',
  styles: [
    {
      id: 'inclusive-editorial',
      label: 'Inclusive Editorial',
      emoji: '🤝',
      promptModifier: 'modern editorial illustration, corporate art style but with soul, focus on diverse representation of races, body types, ages, and abilities, vibrant colors, flat design with texture, optimistic and connective',
      description: 'Modern, diverse, and representative.'
    },
    {
      id: 'afrofuturism',
      label: 'Afrofuturism',
      emoji: '🚀',
      promptModifier: 'afrofuturism art style, blend of science fiction and traditional african culture, vibrant neon patterns, advanced technology meets tribal aesthetics, cosmic atmosphere, regal and powerful',
      description: 'Sci-fi meets African heritage.'
    },
    {
      id: 'latin-muralism',
      label: 'Vibrant Muralism',
      emoji: '🎨',
      promptModifier: 'latin american muralism style, diego rivera inspired, bold social realism, vibrant saturated colors, sweeping curves, storytelling through symbolism, monumental and expressive',
      description: 'Bold, colorful, and expressive.'
    },
    {
      id: 'global-tapestry',
      label: 'Folk Tapestry',
      emoji: '🧵',
      promptModifier: 'global folk art style, tapestry texture, intricate patterns inspired by eastern european and south american textiles, naive perspective, warm earth tones, storytelling through symbols',
      description: 'Patterned, textured, and traditional.'
    },
    {
      id: 'ukiyo-e',
      label: 'Ukiyo-e Print',
      emoji: '🌊',
      promptModifier: 'ukiyo-e japanese woodblock print style, flat perspective, bold outlines, textured paper, gradient skies, traditional edo period aesthetic, nature focus',
      description: 'Traditional Japanese woodblock.'
    },
    {
      id: 'aboriginal-dot',
      label: 'Dreamtime Dot',
      emoji: '🦎',
      promptModifier: 'australian aboriginal dot painting style, earthy ochre colors, intricate pointillism, aerial view perspective, dreamtime storytelling, spiritual and organic patterns',
      description: 'Earthy, spiritual, and patterned.'
    }
  ]
};
