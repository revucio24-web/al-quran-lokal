import { useState, useEffect, useCallback } from 'react';
import type {
  AppSettings,
  Bookmark,
  LastReadPosition,
  UserBackup
} from '../types/quran';

const KEYS = {
  settings: 'quran_lokal_settings_v1',
  bookmarks: 'quran_lokal_bookmarks_v1',
  notes: 'quran_lokal_notes_v1',
  lastRead: 'quran_lokal_last_read_v1'
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  translationMode: 'bubenheim',
  showTransliteration: false,
  arabicFontSize: 32,
  germanFontSize: 16,
  reciterId: 'ar.alafasy',
  audioMode: 'ar',
  audioScope: 'surah',
  continuousQuran: true,
  loopFullQuran: true,
  playbackRate: 1,
  germanRate: 0.98,
  germanVoiceURI: '',
  repeatCount: 1,
  autoScroll: true,
  readExplanationOnDe: false
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useAppStore() {
  const [settings, setSettingsState] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<AppSettings>>(KEYS.settings, {})
  }));

  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() =>
    readStorage<Bookmark[]>(KEYS.bookmarks, [])
  );

  const [notes, setNotes] = useState<Record<string, string>>(() =>
    readStorage<Record<string, string>>(KEYS.notes, {})
  );

  const [lastRead, setLastReadState] = useState<LastReadPosition | null>(() =>
    readStorage<LastReadPosition | null>(KEYS.lastRead, null)
  );

  // Sync theme to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        settings.theme === 'dark'
          ? '#0c1311'
          : settings.theme === 'sepia'
            ? '#f2e8d5'
            : '#0f5c44'
      );
    }
  }, [settings.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.notes, JSON.stringify(notes));
    } catch {
      // ignore
    }
  }, [notes]);

  useEffect(() => {
    try {
      if (lastRead) {
        localStorage.setItem(KEYS.lastRead, JSON.stringify(lastRead));
      }
    } catch {
      // ignore
    }
  }, [lastRead]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettingsState((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleBookmark = useCallback((surah: number, ayah: number) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.surah === surah && b.ayah === ayah);
      if (exists) {
        return prev.filter((b) => !(b.surah === surah && b.ayah === ayah));
      }
      return [{ surah, ayah, createdAt: Date.now() }, ...prev];
    });
  }, []);

  const isBookmarked = useCallback(
    (surah: number, ayah: number) =>
      bookmarks.some((b) => b.surah === surah && b.ayah === ayah),
    [bookmarks]
  );

  const saveNote = useCallback((surah: number, ayah: number, text: string) => {
    const key = `${surah}:${ayah}`;
    setNotes((prev) => {
      const next = { ...prev };
      if (text.trim()) {
        next[key] = text;
      } else {
        delete next[key];
      }
      return next;
    });
  }, []);

  const setLastRead = useCallback((surah: number, ayah: number) => {
    setLastReadState({ surah, ayah, updatedAt: Date.now() });
  }, []);

  const exportBackup = useCallback((): string => {
    const payload: UserBackup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      bookmarks,
      notes,
      lastRead,
      settings
    };
    return JSON.stringify(payload, null, 2);
  }, [bookmarks, notes, lastRead, settings]);

  const importBackup = useCallback((jsonString: string): boolean => {
    try {
      const data = JSON.parse(jsonString) as Partial<UserBackup>;
      if (data.version !== 1) return false;
      if (Array.isArray(data.bookmarks)) setBookmarks(data.bookmarks);
      if (data.notes && typeof data.notes === 'object') setNotes(data.notes);
      if (data.lastRead) setLastReadState(data.lastRead);
      if (data.settings && typeof data.settings === 'object') {
        setSettingsState({ ...DEFAULT_SETTINGS, ...data.settings });
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    settings,
    updateSettings,
    bookmarks,
    toggleBookmark,
    isBookmarked,
    notes,
    saveNote,
    lastRead,
    setLastRead,
    exportBackup,
    importBackup
  };
}
