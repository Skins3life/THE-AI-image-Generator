import type { Mural } from '../types';
import { supabase, isSupabaseConfigured, MURAL_BUCKET } from './supabaseClient';

export interface NewMural {
  blobs: Blob[];
  lat: number;
  lng: number;
  title: string;
}

const LOCAL_KEY = 'murals';
const MAX_PHOTOS = 5;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.82;

/**
 * Downscale + re-encode a photo to a sane size before storing. Keeps uploads
 * small (faster Supabase transfers) and lets the localStorage fallback fit real
 * phone photos under quota. Falls back to the original blob if anything fails.
 */
const compressImage = (blob: Blob): Promise<Blob> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(blob);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((out) => resolve(out ?? blob), 'image/jpeg', JPEG_QUALITY);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(blob);
    };
    img.src = url;
  });

const compressAll = (blobs: Blob[]): Promise<Blob[]> => Promise.all(blobs.map(compressImage));

const genId = (): string => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
};

// ---------------------------------------------------------------------------
// localStorage fallback (used when Supabase is not configured)
// ---------------------------------------------------------------------------

const readLocal = (): Mural[] => {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as Mural[]) : [];
  } catch {
    return [];
  }
};

const writeLocal = (murals: Mural[]): void => {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(murals));
};

const addMuralLocal = async (input: NewMural): Promise<Mural> => {
  const compressed = await compressAll(input.blobs.slice(0, MAX_PHOTOS));
  const photoUrls = await Promise.all(compressed.map(blobToDataUrl));
  const mural: Mural = {
    id: genId(),
    title: input.title,
    lat: input.lat,
    lng: input.lng,
    photoUrls,
    createdAt: new Date().toISOString(),
  };
  try {
    writeLocal([mural, ...readLocal()]);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error(
        'Out of on-device storage. Set up the Supabase backend to store more murals.',
      );
    }
    throw err;
  }
  return mural;
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Fetch all murals, newest first. */
export const fetchMurals = async (): Promise<Mural[]> => {
  if (!isSupabaseConfigured || !supabase) {
    return readLocal();
  }

  const { data, error } = await supabase
    .from('murals')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map(rowToMural);
};

/** Upload a mural's photos + insert the pin. Returns the saved mural. */
export const addMural = async (input: NewMural): Promise<Mural> => {
  const blobs = input.blobs.slice(0, MAX_PHOTOS);
  if (blobs.length === 0) {
    throw new Error('A mural needs at least one photo.');
  }

  if (!isSupabaseConfigured || !supabase) {
    return addMuralLocal(input);
  }

  const compressed = await compressAll(blobs);
  const id = genId();
  const photoPaths: string[] = [];
  const photoUrls: string[] = [];

  for (let i = 0; i < compressed.length; i++) {
    const path = `${id}/${i}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from(MURAL_BUCKET)
      .upload(path, compressed[i], { contentType: 'image/jpeg', upsert: true });
    if (uploadError) throw uploadError;

    const { data: pub } = supabase.storage.from(MURAL_BUCKET).getPublicUrl(path);
    photoPaths.push(path);
    photoUrls.push(pub.publicUrl);
  }

  const { data, error } = await supabase
    .from('murals')
    .insert({
      id,
      title: input.title,
      lat: input.lat,
      lng: input.lng,
      photo_urls: photoUrls,
      photo_paths: photoPaths,
    })
    .select()
    .single();

  if (error) throw error;

  return rowToMural(data);
};

/**
 * Subscribe to newly inserted murals (realtime). No-op when using the
 * localStorage fallback. Returns an unsubscribe function.
 */
export const subscribeMurals = (onInsert: (mural: Mural) => void): (() => void) => {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const channel = supabase
    .channel('murals-inserts')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'murals' },
      (payload) => onInsert(rowToMural(payload.new)),
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rowToMural = (row: any): Mural => ({
  id: String(row.id),
  title: row.title ?? '',
  lat: Number(row.lat),
  lng: Number(row.lng),
  photoUrls: Array.isArray(row.photo_urls) ? row.photo_urls : [],
  createdAt: row.created_at ?? new Date().toISOString(),
});

export { MAX_PHOTOS };
