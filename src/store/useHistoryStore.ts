import { create } from 'zustand';
import type { HistoryFilter, HistoryItem } from '../types/image';
import { historyService } from '../services/history/historyService';
import { readJson, storageKeys, writeJson } from '../services/storage/mmkv';

const defaultFilter: HistoryFilter = {
  query: '',
  dateRange: 'all',
  formatPairs: [],
  minSizeMb: undefined,
  maxSizeMb: undefined,
};

interface HistoryState {
  history: HistoryItem[];
  filter: HistoryFilter;
  page: number;
  pageSize: number;
  hydrate: () => Promise<void>;
  setFilter: (filter: Partial<HistoryFilter>) => void;
  clearFilter: () => void;
  addHistoryItem: (item: HistoryItem) => void;
  deleteHistoryItem: (id: string) => void;
  clearHistory: () => void;
  loadMore: () => void;
  filteredHistory: () => HistoryItem[];
  pagedHistory: () => HistoryItem[];
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  history: [],
  filter: defaultFilter,
  page: 0,
  pageSize: 20,

  hydrate: async () => {
    const items = readJson<HistoryItem[]>(storageKeys.history, []);
    set({ history: historyService.sortHistory(items) });
  },

  setFilter: patch => {
    set(state => ({
      filter: {
        ...state.filter,
        ...patch,
      },
      page: 0,
    }));
  },

  clearFilter: () => {
    set({ filter: defaultFilter, page: 0 });
  },

  addHistoryItem: item => {
    const next = historyService.sortHistory([item, ...get().history]);
    set({ history: next });
    writeJson(storageKeys.history, next);
  },

  deleteHistoryItem: id => {
    const next = get().history.filter(item => item.id !== id);
    set({ history: next });
    writeJson(storageKeys.history, next);
  },

  clearHistory: () => {
    set({ history: [], page: 0 });
    writeJson(storageKeys.history, []);
  },

  loadMore: () => {
    set(state => ({ page: state.page + 1 }));
  },

  filteredHistory: () => historyService.filterHistory(get().history, get().filter),

  pagedHistory: () => {
    const filtered = get().filteredHistory();
    return historyService.paginate(filtered, 0, (get().page + 1) * get().pageSize);
  },
}));
