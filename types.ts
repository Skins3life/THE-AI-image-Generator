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