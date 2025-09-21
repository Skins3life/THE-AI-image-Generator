
import React from 'react';
import type { PromptInput } from '../types';
import { FileInput } from './FileInput';

interface InputRendererProps {
    inputs: PromptInput[];
    onInputChange: (id: string, value: string | File) => void;
}

export const InputRenderer: React.FC<InputRendererProps> = ({ inputs, onInputChange }) => {
    if (inputs.length === 0) {
        return <p className="text-sm text-gray-500 dark:text-gray-400">No specific inputs required. Just describe what you want in the prompt text area.</p>;
    }

    return (
        <div className="space-y-4">
            {inputs.map((input, index) => {
                const inputId = `input-${index}`;
                if (input.type === 'image') {
                    return (
                        <div key={inputId}>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{input.label}</label>
                            <FileInput onChange={(file) => onInputChange(inputId, file)} />
                        </div>
                    );
                }
                if (input.type === 'text') {
                    return (
                        <div key={inputId}>
                            <label htmlFor={inputId} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{input.label}</label>
                            <input
                                type="text"
                                id={inputId}
                                placeholder={input.placeholder || ''}
                                onChange={(e) => onInputChange(inputId, e.target.value)}
                                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-yellow-500 focus:border-yellow-500 sm:text-sm"
                            />
                        </div>
                    );
                }
                return null;
            })}
        </div>
    );
};
