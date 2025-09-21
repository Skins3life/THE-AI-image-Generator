
import React from 'react';

interface ImageOutputProps {
    src: string | null;
    isLoading: boolean;
    error: string | null;
}

const base64ToBlob = (base64: string, contentType: string = 'image/png'): Blob => {
    const byteCharacters = atob(base64);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
        const slice = byteCharacters.slice(offset, offset + 512);
        const byteNumbers = new Array(slice.length);
        for (let i = 0; i < slice.length; i++) {
            byteNumbers[i] = slice.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        byteArrays.push(byteArray);
    }
    return new Blob(byteArrays, { type: contentType });
};

export const ImageOutput: React.FC<ImageOutputProps> = ({ src, isLoading, error }) => {
    const handleDownload = () => {
        if (!src) return;
        const base64Data = src.split(',')[1];
        if (!base64Data) return;

        const blob = base64ToBlob(base64Data);
        const blobUrl = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = 'ai-generated-image.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md flex flex-col items-center justify-center min-h-[300px]">
            <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-white">Output</h3>
            <div className="w-full h-full flex items-center justify-center image-container aspect-video bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden">
                {isLoading && (
                    <div className="flex flex-col items-center text-gray-500 dark:text-gray-400">
                        <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
                        <p className="mt-2">Generating your image...</p>
                    </div>
                )}
                {!isLoading && error && (
                    <div className="text-red-500 p-4 text-center">
                        <p><strong>Error:</strong> {error}</p>
                    </div>
                )}
                {!isLoading && !error && !src && (
                     <div className="text-gray-400 dark:text-gray-500 p-4 text-center">Your generated image will appear here.</div>
                )}
                {!isLoading && src && (
                    <img src={src} alt="Generated" className="max-w-full max-h-full object-contain" />
                )}
            </div>
            {src && !isLoading && !error && (
                <button
                    onClick={handleDownload}
                    className="mt-4 w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg transition duration-300 flex items-center justify-center"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download Image
                </button>
            )}
        </div>
    );
};
