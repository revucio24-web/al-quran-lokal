import { useState, useCallback, useEffect } from 'react';
import {
  getAyahAudioUrl,
  getFullSurahArabicUrl,
  getFullSurahGermanUrl
} from '../data/reciters';
import type { AudioScopeMode, SurahData } from '../types/quran';

const AUDIO_CACHE_NAME = 'quran-audio-cache';
const INDEX_KEY = 'quran_lokal_cached_surahs_v2';

/** Maps cacheBucketKey (e.g. "surah:ar.alafasy" or "ayah:ar.alafasy") -> array of cached surah numbers */
type CachedIndex = Record<string, number[]>;

function loadIndex(): CachedIndex {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    return raw ? (JSON.parse(raw) as CachedIndex) : {};
  } catch {
    return {};
  }
}

export interface DownloadProgress {
  surahNumber: number;
  done: number;
  total: number;
}

export function useOfflineCache(reciterId: string, audioScope: AudioScopeMode) {
  const [cachedIndex, setCachedIndex] = useState<CachedIndex>(() => loadIndex());
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null);
  const [cacheError, setCacheError] = useState<string | null>(null);

  const bucketKey = `${audioScope}:${reciterId}`;

  useEffect(() => {
    try {
      localStorage.setItem(INDEX_KEY, JSON.stringify(cachedIndex));
    } catch {
      // ignore
    }
  }, [cachedIndex]);

  const cachedSurahsForCurrent = cachedIndex[bucketKey] ?? [];

  const isSurahCached = useCallback(
    (surahNumber: number) => cachedSurahsForCurrent.includes(surahNumber),
    [cachedSurahsForCurrent]
  );

  const downloadSurah = useCallback(
    async (surah: SurahData, includeGermanFullMp3 = false) => {
      if (!('caches' in window)) {
        setCacheError('Offline-Audio-Cache wird in diesem Browser leider nicht unterstützt.');
        return;
      }
      setCacheError(null);

      try {
        const cache = await caches.open(AUDIO_CACHE_NAME);

        if (audioScope === 'surah') {
          const urls = [getFullSurahArabicUrl(reciterId, surah.number)];
          if (includeGermanFullMp3) {
            urls.push(getFullSurahGermanUrl(surah.number));
          }
          setDownloadProgress({ surahNumber: surah.number, done: 0, total: urls.length });

          let done = 0;
          for (const url of urls) {
            const existing = await cache.match(url);
            if (!existing) {
              const res = await fetch(url);
              if (!res.ok) throw new Error(`Audio-Download fehlgeschlagen (${res.status})`);
              await cache.put(url, res);
            }
            done++;
            setDownloadProgress({ surahNumber: surah.number, done, total: urls.length });
          }
        } else {
          const total = surah.ayahs.length;
          setDownloadProgress({ surahNumber: surah.number, done: 0, total });
          let done = 0;
          const batchSize = 4;

          for (let i = 0; i < total; i += batchSize) {
            const batch = surah.ayahs.slice(i, i + batchSize);
            await Promise.all(
              batch.map(async (ayah) => {
                const url = getAyahAudioUrl(reciterId, surah.number, ayah.n);
                const existing = await cache.match(url);
                if (!existing) {
                  const res = await fetch(url);
                  if (!res.ok) throw new Error(`Audio-Download fehlgeschlagen (${res.status})`);
                  await cache.put(url, res);
                }
                done++;
                setDownloadProgress({ surahNumber: surah.number, done, total });
              })
            );
          }
        }

        setCachedIndex((prev) => {
          const list = prev[bucketKey] ?? [];
          if (list.includes(surah.number)) return prev;
          return { ...prev, [bucketKey]: [...list, surah.number] };
        });
      } catch (err) {
        setCacheError(
          err instanceof Error
            ? `Download abgebrochen: ${err.message}. Bitte Internetverbindung prüfen.`
            : 'Download fehlgeschlagen. Bitte Internetverbindung prüfen.'
        );
      } finally {
        setDownloadProgress(null);
      }
    },
    [audioScope, bucketKey, reciterId]
  );

  const removeSurahCache = useCallback(
    async (surah: SurahData) => {
      if (!('caches' in window)) return;
      try {
        const cache = await caches.open(AUDIO_CACHE_NAME);
        if (audioScope === 'surah') {
          await cache.delete(getFullSurahArabicUrl(reciterId, surah.number));
          await cache.delete(getFullSurahGermanUrl(surah.number));
        } else {
          await Promise.all(
            surah.ayahs.map((ayah) =>
              cache.delete(getAyahAudioUrl(reciterId, surah.number, ayah.n))
            )
          );
        }
        setCachedIndex((prev) => ({
          ...prev,
          [bucketKey]: (prev[bucketKey] ?? []).filter((n) => n !== surah.number)
        }));
      } catch {
        // ignore
      }
    },
    [audioScope, bucketKey, reciterId]
  );

  const clearAllAudioCache = useCallback(async () => {
    if ('caches' in window) {
      await caches.delete(AUDIO_CACHE_NAME);
    }
    setCachedIndex({});
  }, []);

  /**
   * Liefert eine abspielbare URL (aus lokalem Cache wenn vorhanden, sonst direkt).
   */
  const resolveAudioSrc = useCallback(
    async (url: string): Promise<{ src: string; revoke?: () => void }> => {
      if ('caches' in window) {
        try {
          const cache = await caches.open(AUDIO_CACHE_NAME);
          const cached = await cache.match(url);
          if (cached) {
            const blob = await cached.blob();
            const objUrl = URL.createObjectURL(blob);
            return { src: objUrl, revoke: () => URL.revokeObjectURL(objUrl) };
          }
        } catch {
          // fallback to direct URL
        }
      }
      return { src: url };
    },
    []
  );

  return {
    cachedSurahsForCurrent,
    isSurahCached,
    downloadProgress,
    cacheError,
    downloadSurah,
    removeSurahCache,
    clearAllAudioCache,
    resolveAudioSrc
  };
}
