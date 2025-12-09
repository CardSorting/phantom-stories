
import { StyleCategory } from "../../../types";

export const trendyCategory: StyleCategory = {
  id: 'trendy',
  label: 'Trendy & Modern',
  styles: [
    {
      id: 'papercraft',
      label: 'Paper Cutout',
      emoji: '✂️',
      promptModifier: 'layered paper cutout art, 3d diorama effect, paper texture, soft shadows, depth of field, whimsical, intricate details',
      description: 'Layered paper depth and whimsy.'
    },
    {
      id: 'clay-3d',
      label: 'Claymation',
      emoji: '🧸',
      promptModifier: '3d claymorphism, plasticine texture, soft rounded shapes, stop motion animation style, fingerprint textures, cute, bright studio lighting',
      description: 'Playful, soft, and tactile 3D.'
    },
    {
      id: 'risograph',
      label: 'Risograph',
      emoji: '🖨️',
      promptModifier: 'risograph print style, grainy noise texture, limited color palette, vibrant spot colors, overprint effect, retro modern aesthetic',
      description: 'Textured, grainy, and vibrant.'
    },
    {
      id: 'collage-art',
      label: 'Mixed Media',
      emoji: '🗞️',
      promptModifier: 'mixed media collage art, vintage magazine cutouts, surreal composition, torn paper edges, analog texture, dadaist influence, bold juxtaposition',
      description: 'Surreal, vintage, and eclectic.'
    },
    {
      id: 'flat-vector',
      label: 'Modern Flat',
      emoji: '📐',
      promptModifier: 'modern flat vector illustration, corporate memphis style, bold solid colors, geometric shapes, minimalism, clean lines, no gradients',
      description: 'Clean, geometric, and colorful.'
    },
    {
      id: 'retro-anime',
      label: '90s Anime',
      emoji: '📼',
      promptModifier: '1990s anime style, cel shading, retro aesthetic, lo-fi vibe, crt screen effect, muted neon colors, nostalgic',
      description: 'Nostalgic 90s broadcast vibe.'
    }
  ]
};
