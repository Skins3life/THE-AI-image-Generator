export interface PromptInput {
  type: 'image' | 'text';
  label: string;
  placeholder?: string;
}

export interface Prompt {
  id: number;
  title: string;
  description: string;
  prompt: string;
  inputs: PromptInput[];
}

export type AspectRatio = "1:1" | "16:9" | "9:16" | "4:3" | "3:4";

export interface Mural {
  id: string;
  title: string;
  lat: number;
  lng: number;
  /** Up to 5 photo URLs (data URLs in localStorage fallback, public URLs from Supabase). */
  photoUrls: string[];
  createdAt: string;
}