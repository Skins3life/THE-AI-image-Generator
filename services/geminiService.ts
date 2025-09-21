
import { GoogleGenAI, Modality } from "@google/genai";
import type { AspectRatio } from "../types";
import type { Part } from "@google/genai";

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const fileToGenerativePart = async (file: File): Promise<Part> => {
    const base64EncodedDataPromise = new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result.split(',')[1]);
            } else {
                // Handle the case where reader.result is not a string
                resolve('');
            }
        };
        reader.readAsDataURL(file);
    });

    const data = await base64EncodedDataPromise;
    return {
        inlineData: {
            data,
            mimeType: file.type,
        },
    };
};

export const generateImageWithGemini = async (
    prompt: string,
    images: File[],
    aspectRatio: AspectRatio,
): Promise<string> => {

    // Fix: Use 'imagen-4.0-generate-001' for text-to-image generation when no images are provided.
    if (images.length === 0) {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
                numberOfImages: 1,
                aspectRatio: aspectRatio,
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            return response.generatedImages[0].image.imageBytes;
        }
        throw new Error('No image data found in image generation response.');
    }
    
    // Fix: Use 'gemini-2.5-flash-image-preview' for multimodal/image editing tasks.
    const imageParts: Promise<Part>[] = images.map(fileToGenerativePart);
    const resolvedImageParts = await Promise.all(imageParts);
    
    const allParts: Part[] = [
        ...resolvedImageParts,
        { text: prompt },
    ];

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: { parts: allParts },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const candidate = response.candidates?.[0];
    if (!candidate || !candidate.content || !candidate.content.parts) {
        throw new Error('Invalid API response structure.');
    }

    // Loop through parts to find the image data
    for (const part of candidate.content.parts) {
        if (part.inlineData) {
            return part.inlineData.data;
        }
    }

    // Check for text part if no image is found (e.g., safety rejection)
    for (const part of candidate.content.parts) {
        if (part.text) {
            throw new Error(`API returned text instead of an image: ${part.text}`);
        }
    }
    
    throw new Error('No image data found in the API response.');
};
