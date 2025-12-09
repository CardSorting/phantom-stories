export interface ArtStyle {
  id: string;
  label: string;
  promptModifier: string; // The specific instructions added to the LLM prompt
  emoji: string;
  description: string;
}

export interface StyleCategory {
  id: string;
  label: string;
  styles: ArtStyle[];
}