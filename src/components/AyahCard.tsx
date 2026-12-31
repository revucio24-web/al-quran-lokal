import React, { useState } from 'react';
import {
  Bookmark,
  BookOpenText,
  Check,
  Copy,
  Pause,
  Play,
  StickyNote,
  Volume2
} from 'lucide-react';
import { SURAH_INFO_DE } from '../data/surahInfoDe';
import {
  cleanFirstAyahBismillah,
  parseFootnotes,
  toArabicDigits
} from '../utils/arabic';
import type { ActiveSpeakStage } from '../hooks/useAudioPlayer';
import type { AppSettings, AyahData } from '../types/quran';

interface AyahCardProps {
  surahNumber: number;
  surahNameEn: string;
  ayah: AyahData;
  settings: AppSettings;
  isActive: boolean;
  isPlaying: boolean;
  activeStage: ActiveSpeakStage;
  isBookmarked: boolean;
  note: string;
  tafsirAr: string;
  onPlayToggle: () => void;
  onToggleBookmark: () => void;
  onSaveNote: (text: string) => void;
  onSpeakGerman: (text: string) => void;
}

export const AyahCard: React.FC<AyahCardProps> = ({
  surahNumber,
  surahNameEn,
  ayah,
  settings,
  isActive,
  isPlaying,
  activeStage,
  isBookmarked,
  note,
  tafsirAr,
  onPlayToggle,
  onToggleBookmark,
  onSaveNote,
  onSpeakGerman
}) => {
  const [showExplanation, setShowExplanation] = useState(false);
  const [explanationTab, setExplanationTab] = useState<'de' | 'ar'>('de');
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [copied, setCopied] = useState(false);

  const arabicText = cleanFirstAyahBismillah(surahNumber, ayah.n, ayah.ar);
  const footnotes = parseFootnotes(ayah.fn);
  const surahInfo = SURAH_INFO_DE[surahNumber];

  const primaryGerman =
    settings.translationMode === 'aburida'
      ? ayah.de2
      : settings.translationMode === 'zaidan'
        ? ayah.de3
        : settings.translationMode === 'rwwad'
          ? ayah.deRwwad || ayah.de1
          : ayah.de1;

  const primaryLabel =
    settings.translationMode === 'aburida'
      ? 'Abu Rida'
      : settings.translationMode === 'zaidan'
        ? 'Amir Zaidan'
        : settings.translationMode === 'rwwad'
          ? 'Rowwad / IslamHouse'
          : 'Bubenheim & Elyas';

  const handleCopy = async () => {
    const shareText = `${arabicText}\n\n„${primaryGerman}“\n— Al-Quran ${surahNumber}:${ayah.n} (${surahNameEn})`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleReadExplanationDe = () => {
    const parts: string[] = [];
    if (footnotes.length > 0) {
      parts.push(`Erläuterung zu Vers ${ayah.n}: ${footnotes.join(' ')}`);
    }
    if (ayah.de3) {
      parts.push(`Sinn-Übertragung nach Zaidan: ${ayah.de3}`);
    } else if (ayah.deRwwad) {
      parts.push(`Sinn-Übertragung: ${ayah.deRwwad}`);
    }
    if (parts.length > 0) {
      onSpeakGerman(parts.join('. '));
    }
  };

  return (
    <article
      id={`ayah-${surahNumber}-${ayah.n}`}
      className="scroll-mt-24 rounded-2xl border p-4 transition-all sm:p-6"
      style={{
        backgroundColor: isActive ? 'var(--bg-active)' : 'var(--bg-surface)',
        borderColor: isActive ? 'var(--accent)' : 'var(--border-subtle)',
        boxShadow: isActive ? '0 0 0 1px var(--accent)' : 'none'
      }}
    >
      {/* Top Action Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold tracking-wide"
            style={{
              backgroundColor: isActive ? 'var(--accent)' : 'var(--bg-surface-soft)',
              color: isActive ? 'var(--accent-contrast)' : 'var(--accent)'
            }}
          >
            {surahNumber}:{ayah.n}
          </span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Juz {ayah.j} · S. {ayah.p}
          </span>
          {ayah.sajda && (
            <span
              className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--gold-soft)',
                color: 'var(--gold)'
              }}
            >
              Sajda (Niederwerfung)
            </span>
          )}
          {isActive && isPlaying && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)'
              }}
            >
              <Volume2 className="h-3 w-3 animate-pulse" />
              {activeStage === 'ar' ? 'Arabisch' : activeStage === 'de' ? 'Deutsch' : 'Aktiv'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPlayToggle}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition"
            style={{
              backgroundColor: isActive && isPlaying ? 'var(--accent)' : 'var(--bg-surface-soft)',
              color: isActive && isPlaying ? 'var(--accent-contrast)' : 'var(--text-primary)'
            }}
            title="Vers abspielen / stoppen"
          >
            {isActive && isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Stopp</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Hören</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowExplanation((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition"
            style={{
              backgroundColor: showExplanation ? 'var(--gold-soft)' : 'var(--bg-surface-soft)',
              color: showExplanation ? 'var(--gold)' : 'var(--text-secondary)'
            }}
            title="Erklärung & Tafsir anzeigen"
          >
            <BookOpenText className="h-3.5 w-3.5" />
            <span>Erklärung</span>
            {footnotes.length > 0 && (
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--gold)' }}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowNoteEditor((v) => !v)}
            className="rounded-lg p-1.5 transition"
            style={{
              backgroundColor: note || showNoteEditor ? 'var(--accent-soft)' : 'transparent',
              color: note || showNoteEditor ? 'var(--accent)' : 'var(--text-muted)'
            }}
            title="Eigene Notiz"
            aria-label="Eigene Notiz"
          >
            <StickyNote className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleBookmark}
            className="rounded-lg p-1.5 transition"
            style={{
              color: isBookmarked ? 'var(--gold)' : 'var(--text-muted)'
            }}
            title={isBookmarked ? 'Lesezeichen entfernen' : 'Als Lesezeichen merken'}
            aria-label="Lesezeichen"
          >
            <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg p-1.5 transition"
            style={{ color: copied ? 'var(--accent)' : 'var(--text-muted)' }}
            title="Vers kopieren"
            aria-label="Vers kopieren"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Arabic Verse Text */}
      <p
        dir="rtl"
        lang="ar"
        className="font-quran my-3 text-right select-text"
        style={{
          fontSize: `${settings.arabicFontSize}px`,
          color: 'var(--text-primary)'
        }}
      >
        {arabicText}{' '}
        <span
          className="font-arabic-ui mx-1 inline-block text-[0.72em] font-normal"
          style={{ color: 'var(--gold)' }}
        >
          ﴿{toArabicDigits(ayah.n)}﴾
        </span>
      </p>

      {/* Optional Transliteration */}
      {settings.showTransliteration && ayah.tr && (
        <p
          className="mt-2 text-sm italic leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
        >
          {ayah.tr}
        </p>
      )}

      {/* German Translation(s) */}
      {settings.translationMode !== 'none' && (
        <div
          className="mt-4 space-y-3 border-t pt-3.5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {settings.translationMode === 'both' ? (
            <>
              <div>
                <div
                  className="mb-1 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--accent)' }}
                >
                  Bubenheim &amp; Elyas
                </div>
                <p
                  className="leading-relaxed"
                  style={{
                    fontSize: `${settings.germanFontSize}px`,
                    color: 'var(--text-primary)'
                  }}
                >
                  {ayah.de1}
                </p>
              </div>
              <div>
                <div
                  className="mb-1 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--gold)' }}
                >
                  Amir Zaidan (erläuternd)
                </div>
                <p
                  className="leading-relaxed"
                  style={{
                    fontSize: `${settings.germanFontSize}px`,
                    color: 'var(--text-secondary)'
                  }}
                >
                  {ayah.de3 || ayah.de2}
                </p>
              </div>
            </>
          ) : (
            <div>
              <p
                className="leading-relaxed"
                style={{
                  fontSize: `${settings.germanFontSize}px`,
                  color: 'var(--text-primary)'
                }}
              >
                {primaryGerman}
              </p>
              <div className="mt-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Übersetzung: {primaryLabel}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Expandable Explanation / Tafsir Panel */}
      {showExplanation && (
        <div
          className="mt-4 rounded-xl border p-4"
          style={{
            backgroundColor: 'var(--bg-page)',
            borderColor: 'var(--border-strong)'
          }}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setExplanationTab('de')}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
                style={{
                  backgroundColor:
                    explanationTab === 'de' ? 'var(--accent)' : 'var(--bg-surface-soft)',
                  color:
                    explanationTab === 'de'
                      ? 'var(--accent-contrast)'
                      : 'var(--text-secondary)'
                }}
              >
                Erklärung (Deutsch)
              </button>
              <button
                type="button"
                onClick={() => setExplanationTab('ar')}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
                style={{
                  backgroundColor:
                    explanationTab === 'ar' ? 'var(--accent)' : 'var(--bg-surface-soft)',
                  color:
                    explanationTab === 'ar'
                      ? 'var(--accent-contrast)'
                      : 'var(--text-secondary)'
                }}
              >
                التفسير الميسر (Arabisch)
              </button>
            </div>

            {explanationTab === 'de' && (
              <button
                type="button"
                onClick={handleReadExplanationDe}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)'
                }}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Vorlesen</span>
              </button>
            )}
          </div>

          {explanationTab === 'de' ? (
            <div className="space-y-3 text-sm leading-relaxed">
              {footnotes.length > 0 && (
                <div
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: 'var(--gold-soft)',
                    borderColor: 'var(--border-subtle)'
                  }}
                >
                  <div
                    className="mb-1 text-xs font-bold uppercase tracking-wider"
                    style={{ color: 'var(--gold)' }}
                  >
                    Kommentar &amp; Fußnote (Rowwad / QuranEnc)
                  </div>
                  <div className="space-y-1.5" style={{ color: 'var(--text-primary)' }}>
                    {footnotes.map((fn, i) => (
                      <p key={i}>{fn}</p>
                    ))}
                  </div>
                </div>
              )}

              {ayah.de3 && (
                <div>
                  <div
                    className="mb-1 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--accent)' }}
                  >
                    Erläuternde Sinn-Übertragung (Amir Zaidan)
                  </div>
                  <p style={{ color: 'var(--text-primary)' }}>{ayah.de3}</p>
                </div>
              )}

              {ayah.deRwwad && ayah.deRwwad !== primaryGerman && (
                <div>
                  <div
                    className="mb-1 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Moderne Sinn-Übertragung (Rowwad / IslamHouse)
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }}>{ayah.deRwwad}</p>
                </div>
              )}

              {ayah.de2 && settings.translationMode !== 'aburida' && (
                <div>
                  <div
                    className="mb-1 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Vergleichs-Übersetzung (Abu Rida)
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }}>{ayah.de2}</p>
                </div>
              )}

              {surahInfo && (
                <div
                  className="border-t pt-2.5 text-xs"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)'
                  }}
                >
                  <strong>Kontext der Sure ({surahInfo.nameDe}):</strong> {surahInfo.themeDe}
                </div>
              )}
            </div>
          ) : (
            <div dir="rtl" lang="ar" className="space-y-2">
              <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                التفسير الميسر — الآية {toArabicDigits(ayah.n)}
              </div>
              <p
                className="font-arabic-ui text-right text-lg leading-loose"
                style={{ color: 'var(--text-primary)' }}
              >
                {tafsirAr || 'جاري تحميل التفسير...'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Personal Note Editor */}
      {(showNoteEditor || (note && showExplanation)) && (
        <div
          className="mt-3 rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--bg-surface-soft)',
            borderColor: 'var(--border-subtle)'
          }}
        >
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor={`note-${surahNumber}-${ayah.n}`}
              className="text-xs font-semibold"
              style={{ color: 'var(--accent)' }}
            >
              Meine lokale Notiz zu {surahNumber}:{ayah.n}
            </label>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Wird automatisch lokal gespeichert
            </span>
          </div>
          <textarea
            id={`note-${surahNumber}-${ayah.n}`}
            rows={2}
            value={note}
            onChange={(e) => onSaveNote(e.target.value)}
            placeholder="Eigene Gedanken, Reflexionen oder Lernnotizen hier eintragen..."
            className="w-full resize-y rounded-lg border p-2 text-sm outline-none focus:ring-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)'
            }}
          />
        </div>
      )}
    </article>
  );
};
