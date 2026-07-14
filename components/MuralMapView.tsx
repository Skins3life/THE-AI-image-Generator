import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';
import type { Mural } from '../types';
import { addMural, fetchMurals, subscribeMurals } from '../services/muralService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { MuralScanModal, type MuralScanResult } from './MuralScanModal';

// Fix Leaflet's default marker icons for bundlers: drop the imagePath-prepending
// logic and point at the Vite-resolved asset URLs (served locally, no CDN needed).
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl });

const DEFAULT_CENTER: [number, number] = [39.8283, -98.5795]; // US center
const DEFAULT_ZOOM = 4;

/** Recenters the map imperatively when `target` changes. */
const FlyTo: React.FC<{ target: [number, number] | null; zoom?: number }> = ({ target, zoom = 16 }) => {
  const map = useMapEvents({});
  useEffect(() => {
    if (target) map.flyTo(target, zoom);
  }, [target, zoom, map]);
  return null;
};

/** Captures a map click while in "place pin" mode. */
const ClickCapture: React.FC<{ active: boolean; onPick: (lat: number, lng: number) => void }> = ({ active, onPick }) => {
  useMapEvents({
    click(e) {
      if (active) onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

const MuralPopup: React.FC<{ mural: Mural }> = ({ mural }) => (
  <div className="w-56">
    {mural.photoUrls[0] && (
      <img
        src={mural.photoUrls[0]}
        alt={mural.title}
        className="w-full h-32 object-cover rounded-md mb-2"
      />
    )}
    <p className="font-semibold text-gray-900">{mural.title}</p>
    {mural.photoUrls.length > 1 && (
      <div className="flex gap-1 mt-1 overflow-x-auto">
        {mural.photoUrls.slice(1).map((url, i) => (
          <img key={i} src={url} alt={`${mural.title} ${i + 2}`} className="w-12 h-12 object-cover rounded flex-shrink-0" />
        ))}
      </div>
    )}
    <p className="text-xs text-gray-500 mt-1">
      {mural.photoUrls.length} photo{mural.photoUrls.length === 1 ? '' : 's'} ·{' '}
      {new Date(mural.createdAt).toLocaleDateString()}
    </p>
  </div>
);

export const MuralMapView: React.FC = () => {
  const [murals, setMurals] = useState<Mural[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [flyTarget, setFlyTarget] = useState<[number, number] | null>(null);

  // "Place pin" fallback state when a scan has no GPS coords.
  const [pending, setPending] = useState<MuralScanResult | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  // Pure updater: dedup against the current array (no side effects, so it stays
  // correct under React StrictMode's double-invocation of state updaters).
  const upsertMural = (mural: Mural) => {
    setMurals((prev) => (prev.some((m) => m.id === mural.id) ? prev : [mural, ...prev]));
  };

  useEffect(() => {
    let mounted = true;
    fetchMurals()
      .then((data) => {
        if (!mounted) return;
        setMurals(data);
      })
      .catch((err) => mounted && setLoadError(err instanceof Error ? err.message : 'Failed to load murals.'))
      .finally(() => mounted && setLoading(false));

    const unsubscribe = subscribeMurals((m) => mounted && upsertMural(m));
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const persist = async (result: MuralScanResult, lat: number, lng: number) => {
    const saved = await addMural({ blobs: result.blobs, lat, lng, title: result.title });
    upsertMural(saved);
    setFlyTarget([lat, lng]);
  };

  const handleSave = async (result: MuralScanResult) => {
    if (result.lat != null && result.lng != null) {
      await persist(result, result.lat, result.lng);
      setScanOpen(false);
    } else {
      // No GPS — switch to manual placement mode.
      setPending(result);
      setScanOpen(false);
      setBanner('Location unavailable — tap the map to place this mural.');
    }
  };

  const handleMapPick = async (lat: number, lng: number) => {
    if (!pending) return;
    const result = pending;
    setPending(null);
    setBanner(null);
    try {
      await persist(result, lat, lng);
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Could not save this mural.');
    }
  };

  const center = useMemo<[number, number]>(() => {
    if (murals.length > 0) return [murals[0].lat, murals[0].lng];
    return DEFAULT_CENTER;
  }, [murals]);

  return (
    <div className="w-full h-full flex flex-col animate-fade-in">
      <header className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-800 dark:text-white">🗺️ Mural Map</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Capture murals live and pin them where you found them.
            {!isSupabaseConfigured && (
              <span className="ml-1 text-yellow-600 dark:text-yellow-400">
                (Local mode — set Supabase keys to sync across devices.)
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => setScanOpen(true)}
          className="flex-shrink-0 bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-3 px-5 rounded-lg transition shadow-md"
        >
          + Scan a Mural
        </button>
      </header>

      {banner && (
        <div className="mb-3 px-4 py-2 rounded-lg bg-yellow-100 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-200 text-sm font-medium">
          {banner}
        </div>
      )}
      {loadError && (
        <div className="mb-3 px-4 py-2 rounded-lg bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-200 text-sm">
          {loadError}
        </div>
      )}

      <div
        style={{ minHeight: '60vh' }}
        className={`flex-1 rounded-xl overflow-hidden shadow-md border border-gray-200 dark:border-gray-700 ${
          pending ? 'ring-4 ring-yellow-400 cursor-crosshair' : ''
        }`}
      >
        <MapContainer
          center={center}
          zoom={DEFAULT_ZOOM}
          scrollWheelZoom
          style={{ height: '100%', minHeight: '60vh', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FlyTo target={flyTarget} />
          <ClickCapture active={pending != null} onPick={handleMapPick} />
          {murals.map((mural) => (
            <Marker key={mural.id} position={[mural.lat, mural.lng]}>
              <Popup>
                <MuralPopup mural={mural} />
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        {loading ? 'Loading murals…' : `${murals.length} mural${murals.length === 1 ? '' : 's'} on the map`}
      </p>

      {scanOpen && <MuralScanModal onClose={() => setScanOpen(false)} onSave={handleSave} />}
    </div>
  );
};
