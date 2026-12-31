import React, { useEffect } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Headphones,
  Pause,
  Play,
  Trash2
} from 'lucide-react';
import { SURAH_INFO_DE } from '../data/surahInfoDe';
import { BISMILLAH_DISPLAY } from '../utils/arabic';
import { AyahCard } from './AyahCard';
import type { ActiveSpeakStage } from '../hooks/useAudioPlayer';
import type { DownloadProgress } from '../hooks/useOfflineCache';
import type { AppSettings, SurahData, SurahMeta } from '../types/quran';

interface SurahReaderProps {
  meta: SurahMeta;
  surah: SurahData;
  settings: AppSettings;
  playingSurah: number | null;
  activeAyah: number | null;
  isPlaying: boolean;
  activeStage: ActiveSpeakStage;
  isSurahCached: boolean;
  downloadProgress: DownloadProgress | null;
  cacheError: string | null;
  isBookmarked: (surah: number, ayah: number) => boolean;
  notes: Record<string, string>;
  getTafsirAr: (surah: number, ayah: number) => string;
  onPlayFullSurah: () => void;
  onPlayAyah: (ayahNumber: number) => void;
  onPauseAudio: () => void;
  onToggleBookmark: (surah: number, ayah: number) => void;
  onSaveNote: (surah: number, ayah: number, text: string) => void;
  onSpeakGerman: (text: string) => void;
  onDownloadSurah: () => void;
  onRemoveSurahCache: () => void;
  onSelectSurah: (surahNumber: number) => void;
}

export const SurahReader: React.FC<SurahReaderProps> = ({
  meta,
  surah,
  settings,
  playingSurah,
  activeAyah,
  isPlaying,
  activeStage,
  isSurahCached,
  downloadProgress,
  cacheError,
  isBookmarked,
  notes,
  getTafsirAr,
  onPlayFullSurah,
  onPlayAyah,
  onPauseAudio,
  onToggleBookmark,
  onSaveNote,
  onSpeakGerman,
  onDownloadSurah,
  onRemoveSurahCache,
  onSelectSurah
}) => {
  const infoDe = SURAH_INFO_DE[meta.number];
  const isDownloadingThis = downloadProgress?.surahNumber === meta.number;
  const isPlayingThisSurah = playingSurah === meta.number && isPlaying;

  // Auto-scroll to currently playing ayah (only when viewing the playing surah)
  useEffect(() => {
    if (!settings.autoScroll || !activeAyah || !isPlaying || playingSurah !== meta.number) {
      return;
    }
    const el = document.getElementById(`ayah-${meta.number}-${activeAyah}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeAyah, isPlaying, meta.number, playingSurah, settings.autoScroll]);

  return (
    <div className="mx-auto w-full max-w-4xl px-3 pt-5 pb-36 sm:px-6">
      {/* Surah Hero Card */}
      <section
        className="mb-6 overflow-hidden rounded-3xl border p-5 shadow-sm sm:p-7"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)'
        }}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span
                className="rounded-full px-2.5 py-0.5"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)'
                }}
              >
                Sure {meta.number} von 114
              </span>
              <span
                className="rounded-full px-2.5 py-0.5"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  color: 'var(--text-secondary)'
                }}
              >
                {meta.revelationType}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  color: 'var(--text-secondary)'
                }}
              >
                {meta.ayahCount} Verse
              </span>
              <span
                className="rounded-full px-2.5 py-0.5"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  color: 'var(--text-secondary)'
                }}
              >
                Juz {meta.juzList.length > 1
                  ? `${meta.juzList[0]}–${meta.juzList[meta.juzList.length - 1]}`
                  : meta.juzList[0]}
              </span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {meta.englishName}
              {infoDe && (
                <span
                  className="ml-2 font-normal"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  — {infoDe.nameDe}
                </span>
              )}
            </h2>

            {infoDe && (
              <p
                className="max-w-2xl pt-1 text-sm leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {infoDe.themeDe}
              </p>
            )}
          </div>

          <div
            className="font-arabic-ui shrink-0 text-right text-3xl font-bold sm:text-4xl"
            dir="rtl"
            style={{ color: 'var(--accent)' }}
          >
            {meta.nameAr}
          </div>
        </div>

        {/* Action buttons in Surah Header */}
        <div
          className="mt-5 flex flex-wrap items-center gap-2.5 border-t pt-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <button
            type="button"
            onClick={isPlayingThisSurah && !activeAyah ? onPauseAudio : onPlayFullSurah}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition hover:opacity-95"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)'
            }}
            title="Startet durchgehende MP3-Wiedergabe ab dieser Sure (läuft auch bei ausgeschaltetem Bildschirm automatisch weiter bis Sure 114)"
          >
            {isPlayingThisSurah && !activeAyah ? (
              <>
                <Pause className="h-4 w-4" />
                <span>Pausieren</span>
              </>
            ) : (
              <>
                <Headphones className="h-4 w-4" />
                <span>Durchlaufend hören (Hintergrund)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onPlayAyah(1)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
            style={{
              backgroundColor: 'var(--bg-page)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)'
            }}
            title="Spielt jeden einzelnen Vers mit Hervorhebung ab"
          >
            <Play className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            <span>Vers für Vers</span>
          </button>

          {isSurahCached ? (
            <div className="flex items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)'
                }}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Audio offline gespeichert</span>
              </span>
              <button
                type="button"
                onClick={onRemoveSurahCache}
                className="rounded-xl border p-2 text-xs transition hover:opacity-80"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)'
                }}
                title="Offline-Audio dieser Sure entfernen"
                aria-label="Offline-Audio entfernen"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={Boolean(downloadProgress)}
              onClick={onDownloadSurah}
              className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)'
              }}
            >
              <Download className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              {isDownloadingThis && downloadProgress ? (
                <span>
                  Lade Offline-Audio ({downloadProgress.done}/{downloadProgress.total})…
                </span>
              ) : (
                <span>Offline speichern</span>
              )}
            </button>
          )}
        </div>

        {isDownloadingThis && downloadProgress && (
          <div className="mt-3">
            <div
              className="h-1.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--bg-surface-soft)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${Math.round((downloadProgress.done / downloadProgress.total) * 100)}%`,
                  backgroundColor: 'var(--accent)'
                }}
              />
            </div>
          </div>
        )}

        {cacheError && (
          <p className="mt-2 text-xs text-red-500">{cacheError}</p>
        )}
      </section>

      {/* Bismillah Banner (all surahs except Surah 1 & Surah 9) */}
      {meta.number !== 1 && meta.number !== 9 && (
        <div
          className="mb-5 rounded-2xl border py-4 text-center"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)'
          }}
        >
          <p
            dir="rtl"
            lang="ar"
            className="font-quran text-2xl sm:text-3xl"
            style={{ color: 'var(--accent)' }}
          >
            {BISMILLAH_DISPLAY}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            Im Namen Allahs, des Allerbarmers, des Barmherzigen
          </p>
        </div>
      )}

      {/* Ayah Cards */}
      <div className="space-y-4">
        {surah.ayahs.map((ayah) => {
          const isThisActive = playingSurah === meta.number && activeAyah === ayah.n;
          const noteKey = `${meta.number}:${ayah.n}`;
          return (
            <AyahCard
              key={ayah.n}
              surahNumber={meta.number}
              surahNameEn={meta.englishName}
              ayah={ayah}
              settings={settings}
              isActive={isThisActive}
              isPlaying={isPlaying}
              activeStage={activeStage}
              isBookmarked={isBookmarked(meta.number, ayah.n)}
              note={notes[noteKey] ?? ''}
              tafsirAr={getTafsirAr(meta.number, ayah.n)}
              onPlayToggle={() => {
                if (isThisActive && isPlaying) {
                  onPauseAudio();
                } else {
                  onPlayAyah(ayah.n);
                }
              }}
              onToggleBookmark={() => onToggleBookmark(meta.number, ayah.n)}
              onSaveNote={(text) => onSaveNote(meta.number, ayah.n, text)}
              onSpeakGerman={onSpeakGerman}
            />
          );
        })}
      </div>

      {/* Previous / Next Surah Footer */}
      <nav className="mt-8 flex items-center justify-between gap-3">
        {meta.number > 1 ? (
          <button
            type="button"
            onClick={() => onSelectSurah(meta.number - 1)}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:opacity-90"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)'
            }}
          >
            <ChevronLeft className="h-4 w-4" />
            <span>
              Sure {meta.number - 1}: {SURAH_INFO_DE[meta.number - 1]?.nameDe}
            </span>
          </button>
        ) : (
          <div />
        )}

        {meta.number < 114 ? (
          <button
            type="button"
            onClick={() => onSelectSurah(meta.number + 1)}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:opacity-90"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)'
            }}
          >
            <span>
              Sure {meta.number + 1}: {SURAH_INFO_DE[meta.number + 1]?.nameDe}
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <div />
        )}
      </nav>
    </div>
  );
};
