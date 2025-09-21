import React, { useState, useMemo } from 'react';
import { promptLibrary } from '../constants';
import type { Prompt } from '../types';
import { ThemeToggleButton } from './ThemeToggleButton';

interface SidebarProps {
    onSelectPrompt: (prompt: Prompt) => void;
    selectedPromptId: number | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ onSelectPrompt, selectedPromptId }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredPrompts = useMemo(() => {
        if (!searchTerm) {
            return promptLibrary;
        }
        return promptLibrary.filter(p =>
            p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.description.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm]);

    return (
        <aside className="w-80 h-screen bg-gray-50 dark:bg-gray-900 flex flex-col border-r border-gray-200 dark:border-gray-700">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
                    🍌 Nano Banana
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">Image Generation Studio</p>
            </div>

            <div className="p-4">
                <input
                    type="text"
                    placeholder="Search prompts..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                />
            </div>

            <nav className="flex-1 overflow-y-auto">
                <ul>
                    {filteredPrompts.map(prompt => (
                        <li key={prompt.id}>
                            <button
                                onClick={() => onSelectPrompt(prompt)}
                                className={`w-full text-left p-4 text-sm ${
                                    selectedPromptId === prompt.id
                                        ? 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-200'
                                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                                } transition-colors duration-200`}
                            >
                                <span className="font-semibold block">{prompt.title}</span>
                                <span className="text-xs text-gray-500 dark:text-gray-400">{prompt.description}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </nav>
            
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <span className="text-sm text-gray-500 dark:text-gray-400">Toggle Theme</span>
                <ThemeToggleButton />
            </div>
        </aside>
    );
};
