import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { GeneratorUI } from './components/GeneratorUI';
import { WelcomeMessage } from './components/WelcomeMessage';
import { MuralMapView } from './components/MuralMapView';
import type { Prompt } from './types';
import { ThemeProvider } from './contexts/ThemeContext';

export type AppView = 'generator' | 'muralmap';

function AppContent() {
    const [view, setView] = useState<AppView>('generator');
    const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);

    return (
        <div className="flex h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
            <Sidebar
                view={view}
                onSelectView={setView}
                onSelectPrompt={setSelectedPrompt}
                selectedPromptId={selectedPrompt?.id || null}
            />
            <main className={`flex-1 p-8 overflow-y-auto ${view === 'muralmap' ? 'flex' : 'flex items-center justify-center'}`}>
                {view === 'muralmap' ? (
                    <MuralMapView />
                ) : selectedPrompt ? (
                    <GeneratorUI key={selectedPrompt.id} prompt={selectedPrompt} />
                ) : (
                    <WelcomeMessage />
                )}
            </main>
        </div>
    );
}


function App() {
  return (
    <ThemeProvider>
        <AppContent />
    </ThemeProvider>
  );
}

export default App;
