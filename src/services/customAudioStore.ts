export type CustomAudioSlot = 'timerEnd' | 'sessionComplete';

export interface CustomAudioMeta {
  slot: CustomAudioSlot;
  name: string;
  mimeType: string;
  size: number;
  updatedAt: string;
}

interface StoredCustomAudioRecord extends CustomAudioMeta {
  blob: Blob;
}

const DB_NAME = 'winter_arc_audio_v1';
const DB_VERSION = 1;
const STORE_NAME = 'clips';
const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB per slot

export function isCustomAudioStorageSupported(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slot' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Impossible d’ouvrir le stockage audio local.'));
  });
}

export async function saveCustomAudioClip(
  slot: CustomAudioSlot,
  file: File
): Promise<CustomAudioMeta> {
  if (!isCustomAudioStorageSupported()) {
    throw new Error('Stockage audio local indisponible sur ce navigateur.');
  }
  if (!file || file.size <= 0) {
    throw new Error('Fichier audio vide.');
  }
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error('Fichier trop volumineux (15 Mo maximum).');
  }

  const record: StoredCustomAudioRecord = {
    slot,
    name: file.name.slice(0, 120),
    mimeType: file.type || 'audio/mpeg',
    size: file.size,
    updatedAt: new Date().toISOString(),
    blob: file,
  };

  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve({
        slot: record.slot,
        name: record.name,
        mimeType: record.mimeType,
        size: record.size,
        updatedAt: record.updatedAt,
      });
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Échec de sauvegarde du fichier audio.'));
    };
  });
}

export async function loadCustomAudioClip(
  slot: CustomAudioSlot
): Promise<{ meta: CustomAudioMeta; blob: Blob } | null> {
  if (!isCustomAudioStorageSupported()) return null;
  try {
    const db = await openAudioDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(slot);
      req.onsuccess = () => {
        db.close();
        const rec = req.result as StoredCustomAudioRecord | undefined;
        if (!rec || !rec.blob) {
          resolve(null);
          return;
        }
        resolve({
          meta: {
            slot: rec.slot,
            name: rec.name,
            mimeType: rec.mimeType,
            size: rec.size,
            updatedAt: rec.updatedAt,
          },
          blob: rec.blob,
        });
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function loadAllCustomAudioMeta(): Promise<
  Partial<Record<CustomAudioSlot, CustomAudioMeta>>
> {
  if (!isCustomAudioStorageSupported()) return {};
  try {
    const db = await openAudioDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        const out: Partial<Record<CustomAudioSlot, CustomAudioMeta>> = {};
        const items = (req.result as StoredCustomAudioRecord[] | undefined) ?? [];
        items.forEach((rec) => {
          if (rec && (rec.slot === 'timerEnd' || rec.slot === 'sessionComplete')) {
            out[rec.slot] = {
              slot: rec.slot,
              name: rec.name,
              mimeType: rec.mimeType,
              size: rec.size,
              updatedAt: rec.updatedAt,
            };
          }
        });
        resolve(out);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return {};
  }
}

export async function deleteCustomAudioClip(slot: CustomAudioSlot): Promise<void> {
  if (!isCustomAudioStorageSupported()) return;
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(slot);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Échec de suppression audio.'));
    };
  });
}
