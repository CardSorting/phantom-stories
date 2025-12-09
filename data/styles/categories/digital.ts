
import { StyleCategory } from "../../../types";

export const digitalCategory: StyleCategory = {
  id: 'digital',
  label: 'Digital Arts',
  styles: [
    {
      id: 'dream-digital',
      label: 'Dreamscape',
      emoji: '✨',
      promptModifier: 'digital art style, ethereal atmosphere, glowing lights, soft edges, dream-like quality, vibrant but harmonious colors, 8k resolution, artstation',
      description: 'Soft, glowing, and ethereal.'
    },
    {
      id: 'cyberpunk',
      label: 'Cyberpunk',
      emoji: '🏙️',
      promptModifier: 'cyberpunk style, neon lights, high contrast, futuristic, technological elements, urban atmosphere, purple and teal color palette',
      description: 'Futuristic, neon, and high contrast.'
    },
    {
      id: 'low-poly',
      label: 'Low Poly',
      emoji: '🔷',
      promptModifier: 'low poly 3d render, geometric shapes, sharp edges, minimalist shading, isometric view, soft pastel lighting',
      description: 'Geometric, 3D, and minimalist.'
    },
    {
      id: 'studio-ghibli',
      label: 'Anime',
      emoji: '🍃',
      promptModifier: 'anime style, Studio Ghibli inspired, hand-drawn background style, detailed lush environments, soft natural lighting, cel shaded',
      description: 'Lush, detailed, and hand-drawn.'
    }
  ]
};
