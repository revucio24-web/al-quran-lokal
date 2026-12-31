import React from 'react';
import {
  AlertCircle,
  Headphones,
  ListMusic,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  Volume2
} from 'lucide-react';
import { RECITERS } from '../data/reciters';
import { SURAH_INFO_DE } from '../data/surahInfoDe';
import type { ActiveSpeakStage } from '../hooks/useAudioPlayer';
import type {
  AppSettings,
  AudioPlaybackMode,
  AudioScopeMode,
  SurahMeta
} from '../types/quran';

interface AudioPlayerBarProps {
  playingMeta: SurahMeta | undefined;
  activeAyah: number | null;
  activeScope: AudioScopeMode;
  isPlaying: boolean;
  isPaused: boolean;
  activeStage: ActiveSpeakStage;
  currentTime: number;
  duration: number;
  audioError: string | null;
  settings: AppSettings;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSwitchScope: (scope: AudioScopeMode) => void;
  onJumpToPlayingSurah?: () => void;
}

const MODE_OPTIONS: { id: AudioPlaybackMode; label: string; short: string }[] = [
  { id: 'ar', label: 'Nur Arabisch (MP3)', short: 'AR' },
  { id: 'ar-de', label: 'Arabisch → Deutsch', short: 'AR → DE' },
  { id: 'de', label: 'Nur Deutsch (MP3 / Stimme)', short: 'DE' }
];

const REPEAT_CYCLE = [1, 3, 5, 0];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  playingMeta,
  activeAyah,
  activeScope,
  isPlaying,
  isPaused,
  activeStage,
  currentTime,
  duration,
  audioError,
  settings,
  onTogglePlayPause,
  onStop,
  onPrev,
  onNext,
  onSeek,
  onUpdateSettings,
  onSwitchScope,
  onJumpToPlayingSurah
}) => {
  const cycleRepeat = () => {
    const idx = REPEAT_CYCLE.indexOf(settings.repeatCount);
    const next = REPEAT_CYCLE[(idx + 1) % REPEAT_CYCLE.length];
    onUpdateSettings({ repeatCount: next });
  };

  const repeatLabel =
    settings.repeatCount === 0 ? '∞' : `${settings.repeatCount}×`;

  const showSeekBar = (isPlaying || isPaused) && activeScope === 'surah' && duration > 0;
  const surahDeName = playingMeta ? SURAH_INFO_DE[playingMeta.number]?.nameDe : '';

  return (
    <div
      className="fixed right-0 bottom-0 left-0 z-30 border-t shadow-lg backdrop-blur-md lg:left-80"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-subtle)'
      }}
    >
      {audioError && (
        <div className="flex items-center justify-center gap-2 bg-red-600/10 px-4 py-1.5 text-xs text-red-500">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{audioError}</span>
        </div>
      )}

      {/* Progress / Seek Bar for Full-Surah Background Audio */}
      {showSeekBar && (
        <div className="mx-auto flex max-w-4xl items-center gap-2.5 px-3 pt-2 sm:px-6">
          <span className="w-10 text-right font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration}
            step={1}
            value={Math.min(currentTime, duration)}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-emerald-700"
            aria-label="Wiedergabeposition"
          />
          <span className="w-10 font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {formatTime(duration)}
          </span>
        </div>
      )}

      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
        {/* Left: Track info */}
        <button
          type="button"
          onClick={onJumpToPlayingSurah}
          className="flex min-w-0 max-w-[230px] items-center gap-2.5 text-left sm:max-w-[260px]"
          title="Zur aktuell gespielten Sure springen"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: isPlaying ? 'var(--accent)' : 'var(--bg-surface-soft)',
              color: isPlaying ? 'var(--accent-contrast)' : 'var(--accent)'
            }}
          >
            {activeScope === 'surah' ? (
              <Headphones className={`h-4 w-4 ${isPlaying ? 'animate-pulse' : ''}`} />
            ) : (
              <Volume2 className={`h-4 w-4 ${isPlaying ? 'animate-pulse' : ''}`} />
            )}
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-bold sm:text-sm">
              {playingMeta ? `${playingMeta.number}. ${playingMeta.englishName}` : 'Al-Quran'}
              {activeAyah ? ` · Vers ${activeAyah}` : surahDeName ? ` (${surahDeName})` : ''}
            </div>
            <div
              className="truncate text-[11px]"
              style={{ color: 'var(--text-muted)' }}
            >
              {isPlaying
                ? activeStage === 'ar'
                  ? activeScope === 'surah'
                    ? 'Arabisch (Hintergrund-MP3)…'
                    : 'Arabisch (Vers)…'
                  : activeStage === 'de'
                    ? activeScope === 'surah'
                      ? 'Deutsch (Hintergrund-MP3)…'
                      : 'Deutsch (Stimme)…'
                    : 'Läuft…'
                : isPaused
                  ? 'Pausiert — tippe Play zum Fortsetzen'
                  : settings.continuousQuran
                    ? 'Durchlauf 1→114 bereit'
                    : 'Bereit zum Hören'}
            </div>
          </div>
        </button>

        {/* Center: Transport controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrev}
            className="rounded-lg p-2 transition hover:opacity-80"
            style={{ color: 'var(--text-primary)' }}
            title={activeScope === 'surah' ? 'Vorherige Sure' : 'Vorheriger Vers'}
            aria-label={activeScope === 'surah' ? 'Vorherige Sure' : 'Vorheriger Vers'}
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            className="flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition hover:opacity-95"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)'
            }}
            title={isPlaying ? 'Pausieren' : isPaused ? 'Fortsetzen' : 'Abspielen'}
            aria-label={isPlaying ? 'Pausieren' : 'Abspielen'}
          >
            {isPlaying ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="ml-0.5 h-5 w-5" />
            )}
          </button>

          {(isPlaying || isPaused) && (
            <button
              type="button"
              onClick={onStop}
              className="rounded-lg p-2 transition hover:opacity-80"
              style={{ color: 'var(--text-secondary)' }}
              title="Stoppen"
              aria-label="Stoppen"
            >
              <Square className="h-3.5 w-3.5" fill="currentColor" />
            </button>
          )}

          <button
            type="button"
            onClick={onNext}
            className="rounded-lg p-2 transition hover:opacity-80"
            style={{ color: 'var(--text-primary)' }}
            title={activeScope === 'surah' ? 'Nächste Sure' : 'Nächster Vers'}
            aria-label={activeScope === 'surah' ? 'Nächste Sure' : 'Nächster Vers'}
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        {/* Right: Scope + Language Mode + Continuous + Reciter */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Scope switch: Ganze Sure (Hintergrund) vs Vers für Vers */}
          <div
            className="flex shrink-0 rounded-xl p-0.5 text-[11px] font-semibold"
            style={{ backgroundColor: 'var(--bg-surface-soft)' }}
          >
            <button
              type="button"
              onClick={() => onSwitchScope('surah')}
              className="rounded-lg px-2 py-1 whitespace-nowrap transition"
              style={{
                backgroundColor:
                  settings.audioScope === 'surah' ? 'var(--accent)' : 'transparent',
                color:
                  settings.audioScope === 'surah'
                    ? 'var(--accent-contrast)'
                    : 'var(--text-secondary)'
              }}
              title="Ganze Sure als durchgehende MP3 — läuft auch bei ausgeschaltetem Bildschirm im Hintergrund weiter!"
            >
              Ganze Sure
            </button>
            <button
              type="button"
              onClick={() => onSwitchScope('ayah')}
              className="rounded-lg px-2 py-1 whitespace-nowrap transition"
              style={{
                backgroundColor:
                  settings.audioScope === 'ayah' ? 'var(--accent)' : 'transparent',
                color:
                  settings.audioScope === 'ayah'
                    ? 'var(--accent-contrast)'
                    : 'var(--text-secondary)'
              }}
              title="Vers für Vers mit Hervorhebung & Wiederholung zum Mitlesen"
            >
              Vers
            </button>
          </div>

          {/* Language mode selector */}
          <div
            className="flex shrink-0 rounded-xl p-0.5 text-[11px] font-semibold"
            style={{ backgroundColor: 'var(--bg-surface-soft)' }}
          >
            {MODE_OPTIONS.map((opt) => {
              const active = settings.audioMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ audioMode: opt.id })}
                  className="rounded-lg px-2 py-1 whitespace-nowrap transition"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    color: active ? 'var(--accent-contrast)' : 'var(--text-secondary)'
                  }}
                  title={opt.label}
                >
                  {opt.short}
                </button>
              );
            })}
          </div>

          {/* Continuous full-Quran auto-advance toggle */}
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ continuousQuran: !settings.continuousQuran })
            }
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition"
            style={{
              backgroundColor: settings.continuousQuran
                ? 'var(--accent-soft)'
                : 'var(--bg-surface-soft)',
              borderColor: settings.continuousQuran
                ? 'var(--accent)'
                : 'var(--border-subtle)',
              color: settings.continuousQuran
                ? 'var(--accent)'
                : 'var(--text-secondary)'
            }}
            title="Automatisch nächste Sure abspielen (Ganzer Koran 1→114), bis du pausierst oder stoppst"
          >
            <ListMusic className="h-3.5 w-3.5" />
            <span>1→114</span>
          </button>

          {/* Repeat button (in Ayah mode) */}
          {settings.audioScope === 'ayah' && (
            <button
              type="button"
              onClick={cycleRepeat}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition"
              style={{
                backgroundColor:
                  settings.repeatCount !== 1
                    ? 'var(--gold-soft)'
                    : 'var(--bg-surface-soft)',
                borderColor: 'var(--border-subtle)',
                color:
                  settings.repeatCount !== 1 ? 'var(--gold)' : 'var(--text-secondary)'
              }}
              title="Vers-Wiederholung (ideal zum Auswendiglernen)"
            >
              <Repeat className="h-3.5 w-3.5" />
              <span>{repeatLabel}</span>
            </button>
          )}

          {/* Reciter selector (fixed single-line layout) */}
          {settings.audioMode !== 'de' && (
            <select
              value={settings.reciterId}
              onChange={(e) => onUpdateSettings({ reciterId: e.target.value })}
              className="hidden h-7 w-40 shrink-0 truncate rounded-xl border px-2 text-xs font-medium whitespace-nowrap outline-none xl:block"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)'
              }}
              aria-label="Rezitator wählen"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    </div>
  );
};
