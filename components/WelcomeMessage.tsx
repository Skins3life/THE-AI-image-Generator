
import React from 'react';

export const WelcomeMessage: React.FC = () => {
    return (
        <div className="text-center">
            <div className="text-6xl mb-4" role="img" aria-label="banana">🍌</div>
            <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">Welcome to the AI Image Studio</h2>
            <p className="text-gray-500 dark:text-gray-400">Select a creative prompt from the library on the left to begin.</p>
        </div>
    );
};
