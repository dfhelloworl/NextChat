import { nanoid } from "nanoid";
import { StoreKey } from "../constant";
import { createPersistStore } from "../utils/store";

export interface Shortcut {
  id: string;
  triggerWord: string;
  displayName: string;
  systemPrompt: string;
  createdAt: number;
}

export const useShortcutStore = createPersistStore(
  {
    shortcuts: {} as Record<string, Shortcut>,
  },
  (set, get) => ({
    add(shortcut: Omit<Shortcut, "id" | "createdAt">) {
      const shortcuts = { ...get().shortcuts };
      const id = nanoid();
      shortcuts[id] = {
        ...shortcut,
        id,
        createdAt: Date.now(),
      };

      set(() => ({
        shortcuts,
      }));

      return id;
    },

    get(id: string) {
      return get().shortcuts[id];
    },

    getByTriggerWord(triggerWord: string) {
      const normalizedTrigger = triggerWord.trim().toLowerCase();
      const shortcuts = Object.values(get().shortcuts);
      return shortcuts.find(
        (s) => s.triggerWord.toLowerCase() === normalizedTrigger,
      );
    },

    getAll() {
      const shortcuts = Object.values(get().shortcuts);
      shortcuts.sort((a, b) => b.createdAt - a.createdAt);
      return shortcuts;
    },

    updateShortcut(id: string, updater: (shortcut: Shortcut) => void) {
      const shortcuts = { ...get().shortcuts };
      const shortcut = shortcuts[id];
      if (shortcut) {
        updater(shortcut);
        set(() => ({ shortcuts }));
      }
    },

    remove(id: string) {
      const shortcuts = { ...get().shortcuts };
      delete shortcuts[id];
      set(() => ({ shortcuts }));
    },

    search(text: string) {
      const normalizedText = text.trim().toLowerCase();
      const all = this.getAll();
      if (normalizedText.length === 0) {
        return all;
      }
      return all.filter(
        (s) =>
          s.triggerWord.toLowerCase().includes(normalizedText) ||
          s.displayName.toLowerCase().includes(normalizedText),
      );
    },
  }),
  {
    name: StoreKey.Shortcut,
    version: 1,

    migrate(state, version) {
      return state as any;
    },
  },
);
