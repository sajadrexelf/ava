import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { ApiKey, RenderJob } from './types';

interface AvatarDB extends DBSchema {
  apiKeys: {
    key: string;
    value: ApiKey;
  };
  renderJobs: {
    key: string;
    value: RenderJob;
    indexes: { 'by-scene': number };
  };
}

let dbPromise: Promise<IDBPDatabase<AvatarDB>>;

export const initDB = () => {
  if (!dbPromise) {
    dbPromise = openDB<AvatarDB>('avatar-prompt-factory', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('apiKeys')) {
          db.createObjectStore('apiKeys', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('renderJobs')) {
          const jobStore = db.createObjectStore('renderJobs', { keyPath: 'id' });
          jobStore.createIndex('by-scene', 'scene_id');
        }
      },
    });
  }
  return dbPromise;
};

export const getApiKeys = async (): Promise<ApiKey[]> => {
  const db = await initDB();
  return db.getAll('apiKeys');
};

export const saveApiKey = async (apiKey: ApiKey): Promise<void> => {
  const db = await initDB();
  await db.put('apiKeys', apiKey);
};

export const deleteApiKey = async (id: string): Promise<void> => {
  const db = await initDB();
  await db.delete('apiKeys', id);
};

export const getRenderJobs = async (): Promise<RenderJob[]> => {
  const db = await initDB();
  return db.getAll('renderJobs');
};

export const saveRenderJob = async (job: RenderJob): Promise<void> => {
  const db = await initDB();
  await db.put('renderJobs', job);
};

export const clearRenderJobs = async (): Promise<void> => {
  const db = await initDB();
  await db.clear('renderJobs');
};
