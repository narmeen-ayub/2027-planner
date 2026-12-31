'use client';

const DB_NAME = 'planner2027-photos';
const STORE_NAME = 'vision';

const objectUrlCache = new Map<string, string>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function shrinkImage(file: File, maxDim = 1400): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const srcUrl = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(srcUrl);
        reject(new Error('Canvas unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(srcUrl);
          if (blob) resolve(blob);
          else reject(new Error('Compression failed'));
        },
        'image/jpeg',
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(srcUrl);
      reject(new Error('Could not decode image'));
    };
    img.src = srcUrl;
  });
}

export async function putLocalPhoto(id: string, blob: Blob): Promise<string> {
  const key = id.startsWith('idb:') ? id : `idb:${id}`;
  const rawId = key.slice(4);
  const url = URL.createObjectURL(blob);
  objectUrlCache.set(key, url);
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, rawId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
  return key;
}

export async function getLocalPhotoUrl(key: string): Promise<string | null> {
  if (!key.startsWith('idb:')) return null;
  const cached = objectUrlCache.get(key);
  if (cached) return cached;
  const db = await openDb();
  if (!db) return null;
  const rawId = key.slice(4);
  return new Promise((resolve) => {
    const req = db.transaction(STORE_NAME).objectStore(STORE_NAME).get(rawId);
    req.onsuccess = () => {
      if (req.result) {
        const url = URL.createObjectURL(req.result as Blob);
        objectUrlCache.set(key, url);
        resolve(url);
      } else {
        resolve(null);
      }
    };
    req.onerror = () => resolve(null);
  });
}

export async function deleteLocalPhoto(key: string): Promise<void> {
  if (!key.startsWith('idb:')) return;
  const cached = objectUrlCache.get(key);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(key);
  }
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key.slice(4));
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
}
