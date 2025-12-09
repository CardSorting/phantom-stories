
import { StyleCategory } from "../../../types";

export const traditionalCategory: StyleCategory = {
  id: 'traditional',
  label: 'Traditional',
  styles: [
    {
      id: 'watercolor',
      label: 'Watercolor',
      emoji: '🎨',
      promptModifier: 'watercolor painting style, wet-on-wet technique, soft color bleeds, paper texture visible, artistic, expressive strokes, pastel tones',
      description: 'Soft, flowing, and textured.'
    },
    {
      id: 'oil-painting',
      label: 'Oil Impasto',
      emoji: '🖌️',
      promptModifier: 'thick oil painting, impasto style, visible heavy brushstrokes, rich textures, deep shadows, vibrant colors, classical art style',
      description: 'Textured, rich, and classical.'
    },
    {
      id: 'ink-sketch',
      label: 'Ink Wash',
      emoji: '✒️',
      promptModifier: 'ink wash painting, sumi-e style, black and white with subtle colors, expressive brushwork, minimalist, negative space',
      description: 'Minimalist, expressive, and moody.'
    },
    {
      id: 'pencil-sketch',
      label: 'Pencil Sketch',
      emoji: '✏️',
      promptModifier: 'graphite pencil sketch, rough hatching, sketchbook style, monochrome, detailed linework, unfinished edges',
      description: 'Raw, monochromatic, and detailed.'
    }
  ]
};
