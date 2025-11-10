import { RecordingData, ProgressData } from '@/types/training';

const DB_NAME = 'VoiceTrainingDB';
const DB_VERSION = 1;
const RECORDINGS_STORE = 'recordings';
const PROGRESS_STORE = 'progress';

class VoiceTrainingDB {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Recordings store
        if (!db.objectStoreNames.contains(RECORDINGS_STORE)) {
          const recordingsStore = db.createObjectStore(RECORDINGS_STORE, { keyPath: 'id' });
          recordingsStore.createIndex('createdAt', 'createdAt', { unique: false });
          recordingsStore.createIndex('goalId', 'goalId', { unique: false });
        }

        // Progress store
        if (!db.objectStoreNames.contains(PROGRESS_STORE)) {
          db.createObjectStore(PROGRESS_STORE, { keyPath: 'date' });
        }
      };
    });
  }

  // Recordings
  async saveRecording(recording: RecordingData): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([RECORDINGS_STORE], 'readwrite');
      const store = transaction.objectStore(RECORDINGS_STORE);
      const request = store.put({
        ...recording,
        createdAt: recording.createdAt.toISOString(),
      });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getAllRecordings(): Promise<RecordingData[]> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([RECORDINGS_STORE], 'readonly');
      const store = transaction.objectStore(RECORDINGS_STORE);
      const request = store.getAll();

      request.onsuccess = () => {
        const recordings = request.result.map((r: RecordingData & { createdAt: string }) => ({
          ...r,
          createdAt: new Date(r.createdAt),
        }));
        resolve(recordings);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async deleteRecording(id: string): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([RECORDINGS_STORE], 'readwrite');
      const store = transaction.objectStore(RECORDINGS_STORE);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Progress
  async saveProgress(progress: ProgressData): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROGRESS_STORE], 'readwrite');
      const store = transaction.objectStore(PROGRESS_STORE);
      const request = store.put(progress);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getProgressByDateRange(startDate: string, endDate: string): Promise<ProgressData[]> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROGRESS_STORE], 'readonly');
      const store = transaction.objectStore(PROGRESS_STORE);
      const request = store.getAll();

      request.onsuccess = () => {
        const allProgress = request.result;
        const filtered = allProgress.filter(
          (p: ProgressData) => p.date >= startDate && p.date <= endDate
        );
        resolve(filtered);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getRecentProgress(days: number = 7): Promise<ProgressData[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];

    return this.getProgressByDateRange(startDateStr, endDateStr);
  }
}

export const voiceTrainingDB = new VoiceTrainingDB();
