
import { StyleCategory } from "../types";

export const actionsCategory: StyleCategory = {
  id: 'actions',
  label: 'Actions & Themes',
  styles: [
    {
      id: 'action-gaming',
      label: 'Video Gaming',
      emoji: '🎮',
      promptModifier: 'character playing video games, holding game controller, rgb gaming setup background, intense focus, digital particles overlay, esports atmosphere, headset',
      description: 'Gaming setup and controllers.'
    },
    {
      id: 'action-sports',
      label: 'Active Sports',
      emoji: '🏀',
      promptModifier: 'dynamic sports action shot, athletic pose, motion blur, stadium or court background, wearing team jersey, competitive energy, sweat drops, action camera angle',
      description: 'Dynamic movement and sports.'
    },
    {
      id: 'action-coding',
      label: 'Hacker / Coding',
      emoji: '💻',
      promptModifier: 'character typing on mechanical keyboard, multiple monitors with code screens, dark room with matrix green glow, hoodie, cyberpunk hacker vibe, focus',
      description: 'Coding, screens, and tech.'
    },
    {
      id: 'action-cooking',
      label: 'Chef Cooking',
      emoji: '🍳',
      promptModifier: 'character cooking in a kitchen, wearing apron, flying ingredients, steam rising from delicious food, masterchef atmosphere, sparkling taste effects',
      description: 'Kitchens, food, and cooking.'
    },
    {
      id: 'action-music',
      label: 'Music Performance',
      emoji: '🎸',
      promptModifier: 'character playing musical instrument, on stage with spotlight, musical notes floating in air, rhythmic energy, concert atmosphere',
      description: 'Instruments and performance.'
    },
    {
      id: 'action-reading',
      label: 'Cozy Reading',
      emoji: '📖',
      promptModifier: 'character reading a book, cozy library or cafe setting, warm lighting, floating letters, peaceful atmosphere, cup of tea nearby, intellectual vibe',
      description: 'Books, study, and peace.'
    },
    {
      id: 'action-adventure',
      label: 'Wilderness Adventure',
      emoji: '🧭',
      promptModifier: 'character exploring outdoors, wearing hiking gear, holding map or compass, dramatic landscape background, nature discovery, adventurous spirit, backpack',
      description: 'Hiking, nature, and exploration.'
    },
    {
      id: 'action-office',
      label: 'Office Work',
      emoji: '💼',
      promptModifier: 'busy office environment, sitting at desk, paperwork, laptop, coffee mug, business attire, corporate meeting background',
      description: 'Business and office work.'
    }
  ]
};
