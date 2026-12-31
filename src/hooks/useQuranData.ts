import { useState, useEffect, useCallback } from 'react';
import type { SurahData, SurahMeta, TafsirArMap } from '../types/quran';

export function useQuranData() {
  const [surahsMeta, setSurahsMeta] = useState<SurahMeta[]>([]);
  const [quranCore, setQuranCore] = useState<SurahData[]>([]);
  const [tafsirAr, setTafsirAr] = useState<TafsirArMap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadCore() {
      try {
        setLoading(true);
        const base = import.meta.env.BASE_URL;
        const [metaRes, coreRes] = await Promise.all([
          fetch(`${base}data/surahs-meta.json`),
          fetch(`${base}data/quran-core.json`)
        ]);
        if (!metaRes.ok || !coreRes.ok) {
          throw new Error(
            'Lokale Quran-Daten fehlen. Bitte einmal "npm run fetch-data" ausführen.'
          );
        }
        const [metaJson, coreJson] = await Promise.all([
          metaRes.json() as Promise<SurahMeta[]>,
          coreRes.json() as Promise<SurahData[]>
        ]);
        if (!cancelled) {
          setSurahsMeta(metaJson);
          setQuranCore(coreJson);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Fehler beim Laden der Daten.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadCore();
    return () => {
      cancelled = true;
    };
  }, []);

  const ensureTafsirArLoaded = useCallback(async () => {
    if (tafsirAr) return tafsirAr;
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}data/tafsir-ar-muyassar.json`);
      if (!res.ok) return null;
      const json = (await res.json()) as TafsirArMap;
      setTafsirAr(json);
      return json;
    } catch {
      return null;
    }
  }, [tafsirAr]);

  // Preload Arabic Tafsir quietly after core is ready
  useEffect(() => {
    if (!loading && quranCore.length > 0 && !tafsirAr) {
      const timer = setTimeout(() => {
        ensureTafsirArLoaded();
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [loading, quranCore.length, tafsirAr, ensureTafsirArLoaded]);

  const getSurah = useCallback(
    (surahNumber: number): SurahData | undefined =>
      quranCore.find((s) => s.number === surahNumber),
    [quranCore]
  );

  const getSurahMeta = useCallback(
    (surahNumber: number): SurahMeta | undefined =>
      surahsMeta.find((s) => s.number === surahNumber),
    [surahsMeta]
  );

  const getTafsirAr = useCallback(
    (surahNumber: number, ayahNumber: number): string => {
      if (!tafsirAr) return '';
      return tafsirAr[String(surahNumber)]?.[String(ayahNumber)] ?? '';
    },
    [tafsirAr]
  );

  return {
    surahsMeta,
    quranCore,
    tafsirArLoaded: Boolean(tafsirAr),
    loading,
    error,
    getSurah,
    getSurahMeta,
    getTafsirAr,
    ensureTafsirArLoaded
  };
}
