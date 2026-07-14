import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_PHOTOS } from '../services/muralService';

export interface MuralScanResult {
  blobs: Blob[];
  lat: number | null;
  lng: number | null;
  title: string;
}

interface MuralScanModalProps {
  onClose: () => void;
  onSave: (result: MuralScanResult) => Promise<void> | void;
}

interface Shot {
  blob: Blob;
  url: string;
}

const CameraIcon: React.FC = () => (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

export const MuralScanModal: React.FC<MuralScanModalProps> = ({ onClose, onSave }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [shots, setShots] = useState<Shot[]>([]);
  const [title, setTitle] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const atCap = shots.length >= MAX_PHOTOS;

  // Start / stop the live camera stream.
  useEffect(() => {
    let cancelled = false;

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera not supported in this browser.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      } catch (err) {
        setCameraError(
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Camera permission denied. You can still upload photos below.'
            : 'Could not access the camera. You can still upload photos below.',
        );
      }
    };

    start();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  // Revoke object URLs on unmount.
  useEffect(() => {
    return () => {
      shots.forEach((s) => URL.revokeObjectURL(s.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addBlob = useCallback((blob: Blob) => {
    setShots((prev) => {
      if (prev.length >= MAX_PHOTOS) return prev;
      return [...prev, { blob, url: URL.createObjectURL(blob) }];
    });
  }, []);

  const handleCapture = useCallback(() => {
    const video = videoRef.current;
    if (!video || atCap) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) addBlob(blob);
      },
      'image/jpeg',
      0.9,
    );
  }, [atCap, addBlob]);

  const handleFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    const room = MAX_PHOTOS - shots.length;
    files.slice(0, room).forEach((f) => addBlob(f));
    event.target.value = '';
  };

  const removeShot = (index: number) => {
    setShots((prev) => {
      const next = [...prev];
      const [removed] = next.splice(index, 1);
      if (removed) URL.revokeObjectURL(removed.url);
      return next;
    });
  };

  const getPosition = (): Promise<GeolocationPosition | null> =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(pos),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 8000 },
      );
    });

  const handleSave = async () => {
    if (shots.length === 0) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const pos = await getPosition();
      await onSave({
        blobs: shots.map((s) => s.blob),
        lat: pos ? pos.coords.latitude : null,
        lng: pos ? pos.coords.longitude : null,
        title: title.trim() || 'Untitled mural',
      });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save this mural.');
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-gray-800 shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h3 className="text-xl font-bold text-gray-800 dark:text-white">Scan a mural</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Capture live or upload — up to {MAX_PHOTOS} photos.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-2xl leading-none px-2"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Live camera */}
          <div className="relative bg-black rounded-xl overflow-hidden aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraReady ? '' : 'opacity-0'}`}
            />
            {!cameraReady && (
              <div className="absolute inset-0 flex items-center justify-center text-center text-gray-300 p-4">
                {cameraError ?? 'Starting camera…'}
              </div>
            )}
            {cameraReady && (
              <span className="absolute top-2 left-2 flex items-center gap-1 text-xs font-semibold text-white bg-red-600/80 px-2 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" /> LIVE
              </span>
            )}
            <span className="absolute top-2 right-2 text-xs font-semibold text-white bg-black/60 px-2 py-1 rounded-full">
              {shots.length}/{MAX_PHOTOS}
            </span>
          </div>

          {/* Capture / upload actions */}
          <div className="flex gap-3">
            <button
              onClick={handleCapture}
              disabled={!cameraReady || atCap}
              className="flex-1 flex items-center justify-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-3 px-4 rounded-lg transition disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:cursor-not-allowed"
            >
              <CameraIcon />
              Capture
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={atCap}
              className="flex-1 flex items-center justify-center gap-2 border-2 border-gray-300 dark:border-gray-600 hover:border-yellow-500 text-gray-700 dark:text-gray-200 font-bold py-3 px-4 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Upload
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={handleFiles}
            />
          </div>

          {atCap && (
            <p className="text-xs text-yellow-600 dark:text-yellow-400 text-center">
              Reached the {MAX_PHOTOS}-photo limit. Remove one to add more.
            </p>
          )}

          {/* Thumbnails */}
          {shots.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {shots.map((shot, i) => (
                <div key={shot.url} className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600">
                  <img src={shot.url} alt={`Scan ${i + 1}`} className="w-full h-full object-cover" />
                  <button
                    onClick={() => removeShot(i)}
                    className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs leading-none"
                    aria-label={`Remove photo ${i + 1}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Title */}
          <div>
            <label htmlFor="mural-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Mural name (optional)
            </label>
            <input
              id="mural-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Downtown octopus mural"
              className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
            />
          </div>

          {saveError && <p className="text-sm text-red-500">{saveError}</p>}

          {/* Save */}
          <button
            onClick={handleSave}
            disabled={shots.length === 0 || isSaving}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSaving ? (
              <>
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Locating &amp; saving…
              </>
            ) : (
              'Add to map'
            )}
          </button>
          <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
            We&apos;ll use your GPS location; if it&apos;s unavailable you can tap the map to place the pin.
          </p>
        </div>
      </div>
    </div>
  );
};
