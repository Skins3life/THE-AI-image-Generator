
import React, { useState, useCallback } from 'react';
import type { Prompt, AspectRatio } from '../types';
import { generateImageWithGemini } from '../services/geminiService';
import { ImageOutput } from './ImageOutput';
import { InputRenderer } from './InputRenderer';

interface GeneratorUIProps {
    prompt: Prompt;
}

export const GeneratorUI: React.FC<GeneratorUIProps> = ({ prompt }) => {
    const [inputValues, setInputValues] = useState<Record<string, string | File>>({});
    const [promptText, setPromptText] = useState(prompt.prompt);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
    const [outputImage, setOutputImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleInputChange = useCallback((id: string, value: string | File) => {
        setInputValues(prev => ({ ...prev, [id]: value }));
    }, []);

    const handleGenerateClick = async () => {
        setIsLoading(true);
        setError(null);
        setOutputImage(null);

        try {
            let finalPrompt = promptText;
            const imageFiles: File[] = [];
            
            prompt.inputs.forEach((input, index) => {
                const value = inputValues[`input-${index}`];
                if (input.type === 'text' && typeof value === 'string') {
                    const placeholder = input.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    const regex = new RegExp(`\\[${placeholder}\\]|\\[${input.placeholder}\\]`, 'gi');
                    finalPrompt = finalPrompt.replace(regex, value);
                } else if (input.type === 'image' && value instanceof File) {
                    imageFiles.push(value);
                }
            });

            // Fix: Pass aspect ratio as an argument instead of adding to the prompt text
            const base64Data = await generateImageWithGemini(finalPrompt, imageFiles, aspectRatio);
            setOutputImage(`data:image/png;base64,${base64Data}`);

        } catch (err) {
            console.error('Error generating image:', err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="w-full max-w-6xl animate-fade-in">
            <header className="mb-6">
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">{prompt.title}</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-1">{prompt.description}</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md space-y-4">
                    <h3 className="text-xl font-semibold text-gray-800 dark:text-white">Inputs</h3>
                    <InputRenderer inputs={prompt.inputs} onInputChange={handleInputChange} />

                    <div>
                        <label htmlFor="prompt-text" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Prompt:</label>
                        <textarea
                            id="prompt-text"
                            rows={8}
                            value={promptText}
                            onChange={(e) => setPromptText(e.target.value)}
                            className="w-full p-2 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                        />
                    </div>

                    <div>
                        <label htmlFor="aspect-ratio" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Aspect Ratio:</label>
                        <select
                            id="aspect-ratio"
                            value={aspectRatio}
                            onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                            className="w-full p-2 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                        >
                            <option value="1:1">Square (1:1)</option>
                            <option value="16:9">Landscape (16:9)</option>
                            <option value="9:16">Portrait (9:16)</option>
                            <option value="4:3">Standard (4:3)</option>
                            <option value="3:4">Tall (3:4)</option>
                        </select>
                    </div>

                    <button
                        onClick={handleGenerateClick}
                        disabled={isLoading}
                        className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-3 px-4 rounded-lg transition duration-300 disabled:bg-yellow-300 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                         {isLoading ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Generating...
                            </>
                        ) : 'Generate Image'}
                    </button>
                </div>

                <ImageOutput src={outputImage} isLoading={isLoading} error={error} />
            </div>
        </div>
    );
};
