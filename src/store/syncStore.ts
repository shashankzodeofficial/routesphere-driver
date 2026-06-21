import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

interface SyncState {
  pendingCount: number;
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  setPendingCount: (n: number) => void;
  setOnline: (online: boolean) => void;
  setSyncing: (syncing: boolean) => void;
}

export const useSyncStore = create<SyncState>()(
  immer((set) => ({
    pendingCount: 0,
    isOnline: true,
    isSyncing: false,
    lastSyncedAt: new Date().toISOString(),
    setPendingCount: (n) => set(s => { s.pendingCount = n; }),
    setOnline: (online) => set(s => { s.isOnline = online; }),
    setSyncing: (syncing) => set(s => { s.isSyncing = syncing; }),
  })),
);
