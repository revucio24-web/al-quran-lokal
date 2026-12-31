import React, { useRef, useState } from 'react';
import {
  Download,
  Moon,
  ScrollText,
  Sun,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { RECITERS } from '../data/reciters';
import type { AppSettings, ThemeMode, TranslationMode } from '../types/quran';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  germanVoices: SpeechSynthesisVoice[];
  cachedSurahsCount: number;
  onClearAudioCache: () => void;
  onExportBackup: () => string;
  onImportBackup: (json: string) => boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  germanVoices,
  cachedSurahsCount,
  onClearAudioCache,
  onExportBackup,
  onImportBackup
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  if (!open) return null;

  const handleDownloadBackup = () => {
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quran-lokal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Lokales Backup wurde heruntergeladen.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = onImportBackup(text);
    setBackupMessage(
      ok
        ? 'Backup erfolgreich wiederhergestellt!'
        : 'Ungültige Backup-Datei. Bitte eine gültige JSON-Datei wählen.'
    );
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)'
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="text-base font-bold">Einstellungen &amp; Offline-Daten</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 text-sm">
          {/* Theme */}
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Farbschema
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['light', 'Hell', Sun],
                  ['sepia', 'Sepia', ScrollText],
                  ['dark', 'Nacht', Moon]
                ] as const
              ).map(([id, label, Icon]) => {
                const active = settings.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: id as ThemeMode })}
                    className="flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'var(--bg-page)',
                      borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                      color: active ? 'var(--accent-contrast)' : 'var(--text-primary)'
                    }}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Translation */}
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Deutsche Übersetzung
            </h3>
            <select
              value={settings.translationMode}
              onChange={(e) =>
                onUpdateSettings({ translationMode: e.target.value as TranslationMode })
              }
              className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)'
              }}
            >
              <option value="bubenheim">Bubenheim &amp; Elyas (Standard)</option>
              <option value="zaidan">Amir Zaidan (erläuternd)</option>
              <option value="rwwad">Rowwad / IslamHouse (modern)</option>
              <option value="aburida">Abu Rida (klassisch)</option>
              <option value="both">Vergleich (Bubenheim + Zaidan)</option>
              <option value="none">Nur Arabisch anzeigen</option>
            </select>

            <label className="mt-3 flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
              <span>Umschrift (Transliteration) anzeigen</span>
              <input
                type="checkbox"
                checked={settings.showTransliteration}
                onChange={(e) =>
                  onUpdateSettings({ showTransliteration: e.target.checked })
                }
                className="h-4 w-4 accent-emerald-700"
              />
            </label>
          </section>

          {/* Font sizes */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Schriftgrößen
            </h3>
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span>Arabisch</span>
                <span className="font-semibold">{settings.arabicFontSize} px</span>
              </div>
              <input
                type="range"
                min={22}
                max={48}
                step={2}
                value={settings.arabicFontSize}
                onChange={(e) =>
                  onUpdateSettings({ arabicFontSize: Number(e.target.value) })
                }
                className="w-full accent-emerald-700"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span>Deutsch</span>
                <span className="font-semibold">{settings.germanFontSize} px</span>
              </div>
              <input
                type="range"
                min={13}
                max={24}
                step={1}
                value={settings.germanFontSize}
                onChange={(e) =>
                  onUpdateSettings({ germanFontSize: Number(e.target.value) })
                }
                className="w-full accent-emerald-700"
              />
            </div>
          </section>

          {/* Audio Settings */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Audio, Durchlauf &amp; Hintergrund-Wiedergabe
            </h3>

            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--text-secondary)' }}>
                Wiedergabe-Modus
              </label>
              <select
                value={settings.audioScope}
                onChange={(e) =>
                  onUpdateSettings({
                    audioScope: e.target.value as AppSettings['audioScope']
                  })
                }
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)'
                }}
              >
                <option value="surah">
                  Ganze Sure (MP3 — ideal für Hintergrund &amp; Bildschirm aus)
                </option>
                <option value="ayah">
                  Vers für Vers (mit Hervorhebung &amp; Hifz-Wiederholung)
                </option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <div className="text-xs font-medium sm:text-sm">Ganzen Koran automatisch durchspielen (1→114)</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Spielt nach jeder Sure automatisch die nächste ab, bis du pausierst oder stoppst
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.continuousQuran}
                onChange={(e) =>
                  onUpdateSettings({ continuousQuran: e.target.checked })
                }
                className="ml-3 h-4 w-4 shrink-0 accent-emerald-700"
              />
            </label>

            {settings.continuousQuran && (
              <label className="flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <span className="text-xs sm:text-sm">Nach Sure 114 wieder bei Sure 1 starten</span>
                <input
                  type="checkbox"
                  checked={settings.loopFullQuran}
                  onChange={(e) =>
                    onUpdateSettings({ loopFullQuran: e.target.checked })
                  }
                  className="h-4 w-4 accent-emerald-700"
                />
              </label>
            )}

            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--text-secondary)' }}>
                Arabischer Rezitator
              </label>
              <select
                value={settings.reciterId}
                onChange={(e) => onUpdateSettings({ reciterId: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)'
                }}
              >
                {RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} — {r.style}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--text-secondary)' }}>
                Lokale deutsche Vorlesestimme (Offline)
              </label>
              <select
                value={settings.germanVoiceURI}
                onChange={(e) => onUpdateSettings({ germanVoiceURI: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)'
                }}
              >
                <option value="">System-Standard (Deutsch)</option>
                {germanVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span>Tempo Arabisch</span>
                  <span className="font-semibold">{settings.playbackRate}×</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.5}
                  step={0.05}
                  value={settings.playbackRate}
                  onChange={(e) =>
                    onUpdateSettings({ playbackRate: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-700"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span>Tempo Deutsch</span>
                  <span className="font-semibold">{settings.germanRate}×</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.35}
                  step={0.05}
                  value={settings.germanRate}
                  onChange={(e) =>
                    onUpdateSettings({ germanRate: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-700"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="text-xs sm:text-sm">Automatisch zum aktiven Vers scrollen</span>
              <input
                type="checkbox"
                checked={settings.autoScroll}
                onChange={(e) => onUpdateSettings({ autoScroll: e.target.checked })}
                className="h-4 w-4 accent-emerald-700"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="text-xs sm:text-sm">Fußnoten-Erklärung bei Deutsch mit vorlesen</span>
              <input
                type="checkbox"
                checked={settings.readExplanationOnDe}
                onChange={(e) =>
                  onUpdateSettings({ readExplanationOnDe: e.target.checked })
                }
                className="h-4 w-4 accent-emerald-700"
              />
            </label>
          </section>

          {/* Offline Cache & Local Backup */}
          <section className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Lokaler Speicher &amp; Datensicherung (ohne Anmeldung)
            </h3>

            <div
              className="flex items-center justify-between rounded-xl border px-3 py-2.5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <div className="text-xs font-semibold">Offline-Audio-Cache</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {cachedSurahsCount} Suren für aktuellen Rezitator gespeichert
                </div>
              </div>
              <button
                type="button"
                onClick={onClearAudioCache}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold text-red-500 transition hover:bg-red-500/10"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Leeren</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  borderColor: 'var(--border-strong)'
                }}
              >
                <Download className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                <span>Backup exportieren</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  borderColor: 'var(--border-strong)'
                }}
              >
                <Upload className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                <span>Backup importieren</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>

            {backupMessage && (
              <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                {backupMessage}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
