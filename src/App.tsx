import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  WifiOff
} from 'lucide-react';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { SearchModal } from './components/SearchModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { SurahReader } from './components/SurahReader';
import { SURAH_INFO_DE } from './data/surahInfoDe';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { useOfflineCache } from './hooks/useOfflineCache';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useQuranData } from './hooks/useQuranData';
import { useAppStore } from './store/useAppStore';
import type { AudioScopeMode } from './types/quran';

export function App() {
  const {
    surahsMeta,
    quranCore,
    loading,
    error,
    getSurah,
    getSurahMeta,
    getTafsirAr
  } = useQuranData();

  const {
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
  } = useAppStore();

  const [selectedSurah, setSelectedSurah] = useState<number>(() => lastRead?.surah ?? 1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const { canInstall, installApp } = usePwaInstall();

  const currentMeta = getSurahMeta(selectedSurah);
  const currentSurah = getSurah(selectedSurah);

  const {
    cachedSurahsForCurrent,
    isSurahCached,
    downloadProgress,
    cacheError,
    downloadSurah,
    removeSurahCache,
    clearAllAudioCache,
    resolveAudioSrc
  } = useOfflineCache(settings.reciterId, settings.audioScope);

  const handleAutoAdvanceSurah = useCallback(
    (nextSurahNumber: number) => {
      setSelectedSurah(nextSurahNumber);
      setLastRead(nextSurahNumber, 1);
      const main = document.getElementById('main-scroll-area');
      main?.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setLastRead]
  );

  const audio = useAudioPlayer({
    quranCore,
    surahsMeta,
    viewedSurahNumber: selectedSurah,
    settings,
    isSurahCached,
    resolveAudioSrc,
    onAyahActive: setLastRead,
    onAutoAdvanceSurah: handleAutoAdvanceSurah
  });

  const playingMeta = getSurahMeta(audio.playingSurah ?? selectedSurah);

  // Track browser online/offline state
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Keyboard shortcut Ctrl+K / Cmd+K for instant offline search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNavigate = useCallback(
    (surahNumber: number, ayahNumber?: number) => {
      setSelectedSurah(surahNumber);
      setLastRead(surahNumber, ayahNumber ?? 1);
      setTimeout(() => {
        if (ayahNumber) {
          const el = document.getElementById(`ayah-${surahNumber}-${ayahNumber}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }
        }
        const main = document.getElementById('main-scroll-area');
        main?.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
    },
    [setLastRead]
  );

  const handlePlayFullQuran = useCallback(() => {
    updateSettings({ audioScope: 'surah', continuousQuran: true });
    const startSurah = audio.playingSurah ?? selectedSurah ?? 1;
    setSelectedSurah(startSurah);
    audio.playSurah(startSurah, 'surah');
  }, [audio, selectedSurah, updateSettings]);

  const handleSwitchScope = useCallback(
    (scope: AudioScopeMode) => {
      updateSettings({ audioScope: scope });
      if (audio.isPlaying || audio.isPaused) {
        const target = audio.playingSurah ?? selectedSurah;
        audio.playSurah(target, scope);
      }
    },
    [audio, selectedSurah, updateSettings]
  );

  const cycleTheme = () => {
    const order = ['light', 'sepia', 'dark'] as const;
    const next = order[(order.indexOf(settings.theme) + 1) % order.length];
    updateSettings({ theme: next });
  };

  if (loading) {
    return (
      <div
        className="flex h-screen flex-col items-center justify-center gap-3 p-6 text-center"
        style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
      >
        <div
          className="h-10 w-10 animate-spin rounded-full border-3 border-t-transparent"
          style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
        />
        <p className="text-sm font-semibold">Lade lokale Offline-Quran-Daten…</p>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          114 Suren · 6.236 Verse · Arabisch, Deutsch &amp; Tafsir
        </p>
      </div>
    );
  }

  if (error || !currentMeta || !currentSurah) {
    return (
      <div
        className="flex h-screen flex-col items-center justify-center gap-3 p-6 text-center"
        style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
      >
        <h1 className="text-lg font-bold">Lokale Quran-Daten nicht gefunden</h1>
        <p className="max-w-md text-sm" style={{ color: 'var(--text-secondary)' }}>
          {error ?? 'Bitte führe einmalig "npm run fetch-data" aus.'}
        </p>
      </div>
    );
  }

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      {/* Left Sidebar */}
      <Sidebar
        surahsMeta={surahsMeta}
        selectedSurah={selectedSurah}
        playingSurah={audio.playingSurah}
        isPlaying={audio.isPlaying}
        onSelectSurah={handleNavigate}
        onPlayFullQuran={handlePlayFullQuran}
        bookmarks={bookmarks}
        lastRead={lastRead}
        cachedSurahs={cachedSurahsForCurrent}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Header */}
        <header
          className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b px-3 backdrop-blur-md sm:px-6"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)'
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl p-2 lg:hidden"
              style={{ color: 'var(--text-primary)' }}
              aria-label="Suren-Menü öffnen"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold sm:text-base">
                  {currentMeta.number}. {currentMeta.englishName}
                </span>
                <span
                  className="hidden truncate text-xs sm:inline"
                  style={{ color: 'var(--text-muted)' }}
                >
                  ({SURAH_INFO_DE[currentMeta.number]?.nameDe})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {isOffline && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--gold-soft)',
                  color: 'var(--gold)'
                }}
                title="Du bist offline — Lesen, Suchen, Erklärungen und gespeicherte Audios funktionieren weiterhin vollständig!"
              >
                <WifiOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Offline-Modus</span>
              </span>
            )}

            {canInstall && (
              <button
                type="button"
                onClick={installApp}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold shadow-xs transition hover:opacity-95"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-contrast)'
                }}
              >
                <Download className="h-3.5 w-3.5" />
                <span>App installieren</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)'
              }}
              title="Volltextsuche (Strg+K)"
            >
              <Search className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              <span className="hidden sm:inline">Suchen</span>
              <kbd
                className="hidden rounded px-1 py-0.5 text-[10px] md:inline"
                style={{ backgroundColor: 'var(--bg-surface-soft)' }}
              >
                Strg+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              className="rounded-xl border p-2 transition hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)'
              }}
              title="Farbschema wechseln (Hell / Sepia / Nacht)"
              aria-label="Farbschema wechseln"
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="rounded-xl border p-2 transition hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)'
              }}
              title="Einstellungen"
              aria-label="Einstellungen"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Surah Content */}
        <main id="main-scroll-area" className="flex-1 overflow-y-auto">
          <SurahReader
            meta={currentMeta}
            surah={currentSurah}
            settings={settings}
            playingSurah={audio.playingSurah}
            activeAyah={audio.activeAyah}
            isPlaying={audio.isPlaying}
            activeStage={audio.activeStage}
            isSurahCached={isSurahCached(currentMeta.number)}
            downloadProgress={downloadProgress}
            cacheError={cacheError}
            isBookmarked={isBookmarked}
            notes={notes}
            getTafsirAr={getTafsirAr}
            onPlayFullSurah={() => {
              updateSettings({ audioScope: 'surah' });
              audio.playSurah(currentMeta.number, 'surah');
            }}
            onPlayAyah={(ayahNum) => {
              updateSettings({ audioScope: 'ayah' });
              audio.playAyah(currentMeta.number, ayahNum);
            }}
            onPauseAudio={audio.pause}
            onToggleBookmark={toggleBookmark}
            onSaveNote={saveNote}
            onSpeakGerman={audio.speakStandaloneGerman}
            onDownloadSurah={() =>
              downloadSurah(currentSurah, settings.audioMode !== 'ar')
            }
            onRemoveSurahCache={() => removeSurahCache(currentSurah)}
            onSelectSurah={(num) => handleNavigate(num)}
          />
        </main>
      </div>

      {/* Fixed Bottom Audio Bar */}
      <AudioPlayerBar
        playingMeta={playingMeta}
        activeAyah={audio.activeAyah}
        activeScope={audio.activeScope}
        isPlaying={audio.isPlaying}
        isPaused={audio.isPaused}
        activeStage={audio.activeStage}
        currentTime={audio.currentTime}
        duration={audio.duration}
        audioError={audio.audioError}
        settings={settings}
        onTogglePlayPause={audio.togglePlayPause}
        onStop={audio.stop}
        onPrev={audio.playPrev}
        onNext={audio.playNext}
        onSeek={audio.seekTo}
        onUpdateSettings={updateSettings}
        onSwitchScope={handleSwitchScope}
        onJumpToPlayingSurah={() => {
          if (audio.playingSurah) {
            handleNavigate(audio.playingSurah, audio.activeAyah ?? undefined);
          }
        }}
      />

      {/* Offline Full-Text Search Modal */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        surahsMeta={surahsMeta}
        quranCore={quranCore}
        onNavigate={handleNavigate}
      />

      {/* Settings & Local Backup Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        germanVoices={audio.germanVoices}
        cachedSurahsCount={cachedSurahsForCurrent.length}
        onClearAudioCache={clearAllAudioCache}
        onExportBackup={exportBackup}
        onImportBackup={importBackup}
      />
    </div>
  );
}

export default App;
