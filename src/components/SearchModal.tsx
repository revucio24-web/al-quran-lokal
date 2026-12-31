import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { SURAH_INFO_DE } from '../data/surahInfoDe';
import { normalizeArabic } from '../utils/arabic';
import type { SurahData, SurahMeta } from '../types/quran';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  surahsMeta: SurahMeta[];
  quranCore: SurahData[];
  onNavigate: (surah: number, ayah?: number) => void;
}

interface SearchHit {
  surah: number;
  ayah: number;
  surahName: string;
  surahNameDe: string;
  ar: string;
  de: string;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  surahsMeta,
  quranCore,
  onNavigate
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const { directJump, results, totalCount } = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return { directJump: null as { surah: number; ayah?: number } | null, results: [] as SearchHit[], totalCount: 0 };
    }

    // Check direct reference like "2:255" or "18 10" or "36"
    const refMatch = trimmed.match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/);
    let jump: { surah: number; ayah?: number } | null = null;
    if (refMatch) {
      const sNum = Number(refMatch[1]);
      const aNum = Number(refMatch[2]);
      const meta = surahsMeta.find((s) => s.number === sNum);
      if (meta && aNum >= 1 && aNum <= meta.ayahCount) {
        jump = { surah: sNum, ayah: aNum };
      }
    } else if (/^\d{1,3}$/.test(trimmed)) {
      const sNum = Number(trimmed);
      if (sNum >= 1 && sNum <= 114) {
        jump = { surah: sNum };
      }
    }

    if (trimmed.length < 2 && !jump) {
      return { directJump: jump, results: [], totalCount: 0 };
    }

    const qLower = trimmed.toLowerCase();
    const qAr = normalizeArabic(trimmed);
    const isArabicQuery = /[\u0600-\u06FF]/.test(trimmed);

    const hits: SearchHit[] = [];
    let count = 0;

    for (const surah of quranCore) {
      const meta = surahsMeta[surah.number - 1];
      const infoDe = SURAH_INFO_DE[surah.number];
      for (const ayah of surah.ayahs) {
        const match = isArabicQuery
          ? normalizeArabic(ayah.ar).includes(qAr)
          : ayah.de1.toLowerCase().includes(qLower) ||
            ayah.de2.toLowerCase().includes(qLower) ||
            ayah.de3.toLowerCase().includes(qLower) ||
            ayah.fn.toLowerCase().includes(qLower);

        if (match) {
          count++;
          if (hits.length < 60) {
            hits.push({
              surah: surah.number,
              ayah: ayah.n,
              surahName: meta?.englishName ?? `Sure ${surah.number}`,
              surahNameDe: infoDe?.nameDe ?? '',
              ar: ayah.ar,
              de: ayah.de1
            });
          }
        }
      }
    }

    return { directJump: jump, results: hits, totalCount: count };
  }, [query, quranCore, surahsMeta]);

  if (!open) return null;

  const handleGo = (surah: number, ayah?: number) => {
    onNavigate(surah, ayah);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 p-4 pt-12 backdrop-blur-xs sm:pt-20">
      <div
        className="flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)'
        }}
      >
        {/* Search Input Header */}
        <div
          className="flex items-center gap-3 border-b px-4 py-3.5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Search className="h-5 w-5 shrink-0" style={{ color: 'var(--accent)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Offline-Suche: deutsches Wort, arabisches Wort oder Vers (z. B. 2:255, Barmherzigkeit, الله)..."
            className="w-full bg-transparent text-sm outline-none sm:text-base"
            style={{ color: 'var(--text-primary)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-lg p-1"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Eingabe löschen"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-2 py-1 text-xs font-medium"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)'
            }}
          >
            ESC
          </button>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-3">
          {directJump && (
            <button
              type="button"
              onClick={() => handleGo(directJump.surah, directJump.ayah)}
              className="mb-3 flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)'
              }}
            >
              <div>
                <div className="text-xs font-semibold uppercase" style={{ color: 'var(--accent)' }}>
                  Direktsprung
                </div>
                <div className="text-sm font-bold">
                  Sure {directJump.surah} ({SURAH_INFO_DE[directJump.surah]?.nameDe})
                  {directJump.ayah ? `, Vers ${directJump.ayah}` : ''}
                </div>
              </div>
              <ArrowRight className="h-4 w-4" style={{ color: 'var(--accent)' }} />
            </button>
          )}

          {!query.trim() ? (
            <div className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              <p className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                Durchsuche alle 6.236 Verse komplett offline
              </p>
              <p className="mt-1.5 text-xs">
                Beispiele: <code className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>2:255</code> ·{' '}
                <code className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>Geduld</code> ·{' '}
                <code className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>Barmherzigkeit</code> ·{' '}
                <code className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>الرحمن</code>
              </p>
            </div>
          ) : results.length === 0 && !directJump ? (
            <div className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Keine Treffer für „{query}“.
            </div>
          ) : (
            <div className="space-y-2">
              {totalCount > 0 && (
                <div className="px-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {totalCount} Treffer gefunden{totalCount > 60 ? ' (erste 60 angezeigt)' : ''}
                </div>
              )}
              {results.map((hit) => (
                <button
                  key={`${hit.surah}:${hit.ayah}`}
                  type="button"
                  onClick={() => handleGo(hit.surah, hit.ayah)}
                  className="block w-full rounded-xl border p-3 text-left transition hover:opacity-95"
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    borderColor: 'var(--border-subtle)'
                  }}
                >
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-bold" style={{ color: 'var(--accent)' }}>
                      {hit.surah}:{hit.ayah} · {hit.surahName} ({hit.surahNameDe})
                    </span>
                  </div>
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-arabic-ui mb-1.5 truncate text-right text-lg"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {hit.ar}
                  </p>
                  <p className="line-clamp-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {hit.de}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
