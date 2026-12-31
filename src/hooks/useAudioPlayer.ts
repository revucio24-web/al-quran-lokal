import { useState, useRef, useEffect, useCallback } from 'react';
import {
  getAyahAudioUrl,
  getAyahFallbackAudioUrl,
  getFullSurahArabicUrl,
  getFullSurahGermanUrl,
  RECITERS
} from '../data/reciters';
import { SURAH_INFO_DE } from '../data/surahInfoDe';
import { cleanGermanTextForSpeech } from '../utils/arabic';
import type {
  AppSettings,
  AyahData,
  AudioScopeMode,
  SurahData,
  SurahMeta
} from '../types/quran';

export type ActiveSpeakStage = 'idle' | 'ar' | 'de';

interface UseAudioPlayerOptions {
  quranCore: SurahData[];
  surahsMeta: SurahMeta[];
  viewedSurahNumber: number;
  settings: AppSettings;
  isSurahCached: (surahNumber: number) => boolean;
  resolveAudioSrc: (url: string) => Promise<{ src: string; revoke?: () => void }>;
  onAyahActive?: (surahNumber: number, ayahNumber: number) => void;
  onAutoAdvanceSurah?: (nextSurahNumber: number) => void;
}

export function useAudioPlayer({
  quranCore,
  surahsMeta,
  viewedSurahNumber,
  settings,
  isSurahCached,
  resolveAudioSrc,
  onAyahActive,
  onAutoAdvanceSurah
}: UseAudioPlayerOptions) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [playingSurah, setPlayingSurah] = useState<number | null>(null);
  const [activeAyah, setActiveAyah] = useState<number | null>(null);
  const [activeScope, setActiveScope] = useState<AudioScopeMode>(settings.audioScope);
  const [activeStage, setActiveStage] = useState<ActiveSpeakStage>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [germanVoices, setGermanVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Single persistent <audio> element for uninterrupted background & lock-screen playback
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const preloadElRef = useRef<HTMLAudioElement | null>(null);
  const revokeRef = useRef<(() => void) | null>(null);

  const sessionIdRef = useRef(0);
  const repeatDoneRef = useRef(0);
  const isPausedRef = useRef(false);
  const activeScopeRef = useRef<AudioScopeMode>(settings.audioScope);
  const playingSurahRef = useRef<number | null>(null);
  const activeAyahRef = useRef<number | null>(null);

  const settingsRef = useRef(settings);
  const quranCoreRef = useRef(quranCore);
  const surahsMetaRef = useRef(surahsMeta);
  const viewedSurahRef = useRef(viewedSurahNumber);

  useEffect(() => {
    settingsRef.current = settings;
    if (audioElRef.current) {
      audioElRef.current.playbackRate = settings.playbackRate;
    }
  }, [settings]);

  useEffect(() => {
    quranCoreRef.current = quranCore;
  }, [quranCore]);

  useEffect(() => {
    surahsMetaRef.current = surahsMeta;
  }, [surahsMeta]);

  useEffect(() => {
    viewedSurahRef.current = viewedSurahNumber;
  }, [viewedSurahNumber]);

  const getOrCreateAudio = useCallback(() => {
    if (!audioElRef.current) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.setAttribute('playsinline', 'true');
      audio.addEventListener('timeupdate', () => {
        setCurrentTime(audio.currentTime || 0);
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
          if (
            'mediaSession' in navigator &&
            typeof navigator.mediaSession.setPositionState === 'function'
          ) {
            try {
              navigator.mediaSession.setPositionState({
                duration: audio.duration,
                playbackRate: audio.playbackRate || 1,
                position: Math.min(audio.currentTime || 0, audio.duration)
              });
            } catch {
              // ignore unsupported state
            }
          }
        }
      });
      audio.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
        }
      });
      audioElRef.current = audio;
    }
    return audioElRef.current;
  }, []);

  const preloadUrl = useCallback((url: string) => {
    try {
      if (!preloadElRef.current) {
        const pre = new Audio();
        pre.preload = 'auto';
        preloadElRef.current = pre;
      }
      preloadElRef.current.src = url;
    } catch {
      // ignore
    }
  }, []);

  // Discover available local German TTS voices (used in Vers-für-Vers DE mode)
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const deVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('de'));
      setGermanVoices(deVoices);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // Update OS Lock-Screen / Notification Media Session metadata
  const updateMediaSessionMetadata = useCallback(
    (surahNum: number, ayahNum: number | null, stage: ActiveSpeakStage) => {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
      const meta = surahsMetaRef.current.find((s) => s.number === surahNum);
      const infoDe = SURAH_INFO_DE[surahNum];
      const reciter =
        RECITERS.find((r) => r.id === settingsRef.current.reciterId) ?? RECITERS[0];

      const surahLabel = `${surahNum}. ${meta?.englishName ?? `Sure ${surahNum}`}${
        infoDe ? ` (${infoDe.nameDe})` : ''
      }`;
      const title = ayahNum ? `${surahLabel} · Vers ${ayahNum}` : surahLabel;
      const artist =
        stage === 'de'
          ? 'Der Edle Koran auf Deutsch'
          : `${reciter.name} (${reciter.nameAr})`;

      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist,
          album: 'Al-Quran Lokal — Durchlauf',
          artwork: [
            {
              src: `${import.meta.env.BASE_URL}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png'
            },
            {
              src: `${import.meta.env.BASE_URL}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png'
            }
          ]
        });
      } catch {
        // ignore if MediaMetadata unavailable
      }
    },
    []
  );

  const setMediaPlaybackState = useCallback((state: MediaSessionPlaybackState) => {
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = state;
      } catch {
        // ignore
      }
    }
  }, []);

  const stop = useCallback(() => {
    sessionIdRef.current++;
    isPausedRef.current = false;
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    if (revokeRef.current) {
      revokeRef.current();
      revokeRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
    setActiveStage('idle');
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
    setMediaPlaybackState('none');
  }, [setMediaPlaybackState]);

  const pause = useCallback(() => {
    if (!isPlaying) return;
    isPausedRef.current = true;
    if (audioElRef.current && !audioElRef.current.paused) {
      audioElRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
      }
    }
    setIsPlaying(false);
    setIsPaused(true);
    setMediaPlaybackState('paused');
  }, [isPlaying, setMediaPlaybackState]);

  const resume = useCallback(() => {
    if (!isPausedRef.current) return;
    isPausedRef.current = false;
    setAudioError(null);

    if (
      activeStage === 'de' &&
      activeScopeRef.current === 'ayah' &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      window.speechSynthesis.paused
    ) {
      window.speechSynthesis.resume();
      setIsPlaying(true);
      setIsPaused(false);
      setMediaPlaybackState('playing');
      return;
    }

    if (audioElRef.current && audioElRef.current.src) {
      audioElRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsPaused(false);
          setMediaPlaybackState('playing');
        })
        .catch(() => {
          setAudioError('Fortsetzen fehlgeschlagen. Bitte erneut auf Play tippen.');
        });
    }
  }, [activeStage, setMediaPlaybackState]);

  const seekTo = useCallback((seconds: number) => {
    if (!audioElRef.current || !Number.isFinite(seconds)) return;
    const clamped = Math.max(
      0,
      Math.min(seconds, Number.isFinite(audioElRef.current.duration) ? audioElRef.current.duration : seconds)
    );
    audioElRef.current.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      sessionIdRef.current++;
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      if (revokeRef.current) {
        revokeRef.current();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const playSingleSrc = useCallback(
    (
      src: string,
      revoke: (() => void) | undefined,
      sessionId: number
    ): Promise<'ended' | 'aborted' | 'error'> => {
      const audio = getOrCreateAudio();
      if (revokeRef.current) {
        revokeRef.current();
      }
      revokeRef.current = revoke ?? null;

      audio.onended = null;
      audio.onerror = null;
      audio.src = src;
      audio.playbackRate = settingsRef.current.playbackRate;
      setCurrentTime(0);
      setDuration(0);

      return new Promise<'ended' | 'aborted' | 'error'>((resolve) => {
        let settled = false;
        const finish = (status: 'ended' | 'aborted' | 'error') => {
          if (settled) return;
          settled = true;
          resolve(status);
        };

        audio.onended = () => {
          finish(sessionIdRef.current === sessionId ? 'ended' : 'aborted');
        };
        audio.onerror = () => {
          finish(sessionIdRef.current === sessionId ? 'error' : 'aborted');
        };

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch((err: unknown) => {
            if (sessionIdRef.current !== sessionId) {
              finish('aborted');
              return;
            }
            const errName = err instanceof DOMException ? err.name : '';
            if (errName === 'AbortError') {
              finish('aborted');
              return;
            }
            finish('error');
          });
        }
      });
    },
    [getOrCreateAudio]
  );

  const playMp3Url = useCallback(
    async (
      url: string,
      sessionId: number,
      surahNum: number,
      fallbackError: string,
      fallbackUrl?: string
    ): Promise<boolean> => {
      const shouldCheckCache =
        !navigator.onLine || isSurahCached(surahNum);

      let result: 'ended' | 'aborted' | 'error';

      if (shouldCheckCache) {
        const { src, revoke } = await resolveAudioSrc(url);
        if (sessionIdRef.current !== sessionId) {
          revoke?.();
          return false;
        }
        result = await playSingleSrc(src, revoke, sessionId);
      } else {
        // Synchroner Start ohne await vorher -> keine Autoplay-Blockade im Browser!
        result = await playSingleSrc(url, undefined, sessionId);
      }

      if (result === 'ended') return true;
      if (result === 'aborted' || sessionIdRef.current !== sessionId) return false;

      // Automatischer Fallback auf zweiten Server
      if (fallbackUrl && navigator.onLine) {
        const fallbackResult = await playSingleSrc(fallbackUrl, undefined, sessionId);
        if (fallbackResult === 'ended') return true;
        if (fallbackResult === 'aborted' || sessionIdRef.current !== sessionId) {
          return false;
        }
      }

      if (sessionIdRef.current === sessionId) {
        setAudioError(fallbackError);
      }
      return false;
    },
    [isSurahCached, playSingleSrc, resolveAudioSrc]
  );

  const speakGermanText = useCallback(
    (text: string, sessionId: number): Promise<void> => {
      return new Promise((resolve) => {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
          setAudioError('Deutsche Sprachausgabe wird von diesem Browser nicht unterstützt.');
          resolve();
          return;
        }
        const cleaned = cleanGermanTextForSpeech(text);
        if (!cleaned) {
          resolve();
          return;
        }
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(cleaned);
        utter.lang = 'de-DE';
        utter.rate = settingsRef.current.germanRate;

        const voices = window.speechSynthesis.getVoices();
        const chosen =
          voices.find((v) => v.voiceURI === settingsRef.current.germanVoiceURI) ||
          voices.find((v) => v.lang.toLowerCase() === 'de-de') ||
          voices.find((v) => v.lang.toLowerCase().startsWith('de'));
        if (chosen) utter.voice = chosen;

        utter.onend = () => {
          if (sessionIdRef.current === sessionId) resolve();
        };
        utter.onerror = () => {
          if (sessionIdRef.current === sessionId) resolve();
        };
        window.speechSynthesis.speak(utter);
      });
    },
    []
  );

  const getNextSurahNumber = useCallback((currentSurahNum: number): number | null => {
    if (!settingsRef.current.continuousQuran) return null;
    if (currentSurahNum < 114) return currentSurahNum + 1;
    if (settingsRef.current.loopFullQuran) return 1;
    return null;
  }, []);

  /**
   * FULL-SURAH MP3 ENGINE (Rock-solid background & lock-screen playback, auto-advances 1 -> 114)
   */
  const playFullSurahInternal = useCallback(
    async (surahNum: number) => {
      const sessionId = ++sessionIdRef.current;
      isPausedRef.current = false;
      activeScopeRef.current = 'surah';
      playingSurahRef.current = surahNum;
      activeAyahRef.current = null;

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      setActiveScope('surah');
      setPlayingSurah(surahNum);
      setActiveAyah(null);
      setAudioError(null);
      setIsPlaying(true);
      setIsPaused(false);
      setMediaPlaybackState('playing');
      onAyahActive?.(surahNum, 1);

      const mode = settingsRef.current.audioMode;

      // Preload next surah MP3 quietly for seamless background transition
      const nextNumForPreload = getNextSurahNumber(surahNum);
      if (nextNumForPreload) {
        const nextUrl =
          mode === 'de'
            ? getFullSurahGermanUrl(nextNumForPreload)
            : getFullSurahArabicUrl(settingsRef.current.reciterId, nextNumForPreload);
        preloadUrl(nextUrl);
      }

      // 1) Arabic full-surah MP3
      if (mode === 'ar' || mode === 'ar-de') {
        setActiveStage('ar');
        updateMediaSessionMetadata(surahNum, null, 'ar');
        const arUrl = getFullSurahArabicUrl(settingsRef.current.reciterId, surahNum);
        const ok = await playMp3Url(
          arUrl,
          sessionId,
          surahNum,
          'Arabische Suren-MP3 konnte nicht geladen werden. Prüfe die Internetverbindung oder speichere die Sure offline.'
        );
        if (!ok || sessionIdRef.current !== sessionId) {
          if (sessionIdRef.current === sessionId) {
            setIsPlaying(false);
            setActiveStage('idle');
            setMediaPlaybackState('none');
          }
          return;
        }
      }

      // 2) German full-surah MP3 (REAL MP3 — keeps playing with screen off!)
      if (mode === 'de' || mode === 'ar-de') {
        setActiveStage('de');
        updateMediaSessionMetadata(surahNum, null, 'de');
        const deUrl = getFullSurahGermanUrl(surahNum);
        const ok = await playMp3Url(
          deUrl,
          sessionId,
          surahNum,
          'Deutsche Suren-MP3 konnte nicht geladen werden. Prüfe die Internetverbindung oder speichere die Sure offline.'
        );
        if (!ok || sessionIdRef.current !== sessionId) {
          if (sessionIdRef.current === sessionId) {
            setIsPlaying(false);
            setActiveStage('idle');
            setMediaPlaybackState('none');
          }
          return;
        }
      }

      // 3) Auto-advance to next Surah until user pauses or stops!
      const nextSurah = getNextSurahNumber(surahNum);
      if (nextSurah !== null && sessionIdRef.current === sessionId) {
        onAutoAdvanceSurah?.(nextSurah);
        playFullSurahInternal(nextSurah);
      } else if (sessionIdRef.current === sessionId) {
        setIsPlaying(false);
        setActiveStage('idle');
        setMediaPlaybackState('none');
      }
    },
    [
      getNextSurahNumber,
      onAutoAdvanceSurah,
      onAyahActive,
      playMp3Url,
      preloadUrl,
      setMediaPlaybackState,
      updateMediaSessionMetadata
    ]
  );

  /**
   * VERSE-BY-VERSE ENGINE (Ayah highlighting, repeat for Hifz, auto-advances across all 114 surahs)
   */
  const playAyahInternal = useCallback(
    async (surahNum: number, ayahNumber: number, resetRepeat: boolean) => {
      const surah = quranCoreRef.current.find((s) => s.number === surahNum);
      if (!surah) return;
      const ayah: AyahData | undefined = surah.ayahs.find((a) => a.n === ayahNumber);
      if (!ayah) {
        stop();
        return;
      }

      const sessionId = ++sessionIdRef.current;
      isPausedRef.current = false;
      activeScopeRef.current = 'ayah';
      playingSurahRef.current = surahNum;
      activeAyahRef.current = ayahNumber;
      if (resetRepeat) repeatDoneRef.current = 0;

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      setActiveScope('ayah');
      setPlayingSurah(surahNum);
      setActiveAyah(ayahNumber);
      setAudioError(null);
      setIsPlaying(true);
      setIsPaused(false);
      setMediaPlaybackState('playing');
      onAyahActive?.(surahNum, ayahNumber);

      const mode = settingsRef.current.audioMode;

      // Preload next ayah MP3 to prevent gaps in background playback
      const nextAyahInSurah = surah.ayahs.find((a) => a.n === ayahNumber + 1);
      if (nextAyahInSurah && mode !== 'de') {
        preloadUrl(
          getAyahAudioUrl(settingsRef.current.reciterId, surahNum, nextAyahInSurah.n)
        );
      }

      // 1) Arabic verse MP3 (EveryAyah mit CORS * + Fallback auf Islamic Network)
      if (mode === 'ar' || mode === 'ar-de') {
        setActiveStage('ar');
        updateMediaSessionMetadata(surahNum, ayahNumber, 'ar');
        const url = getAyahAudioUrl(settingsRef.current.reciterId, surahNum, ayahNumber);
        const fallbackUrl = getAyahFallbackAudioUrl(settingsRef.current.reciterId, ayah.g);
        const ok = await playMp3Url(
          url,
          sessionId,
          surahNum,
          'Arabische Vers-Audio konnte nicht geladen werden. Prüfe Internet oder speichere die Sure offline.',
          fallbackUrl
        );
        if (!ok || sessionIdRef.current !== sessionId) {
          if (sessionIdRef.current === sessionId) {
            setIsPlaying(false);
            setActiveStage('idle');
            setMediaPlaybackState('none');
          }
          return;
        }
      }

      // 2) German local TTS
      if (mode === 'de' || mode === 'ar-de') {
        setActiveStage('de');
        updateMediaSessionMetadata(surahNum, ayahNumber, 'de');
        const tMode = settingsRef.current.translationMode;
        const baseText =
          tMode === 'aburida' && ayah.de2
            ? ayah.de2
            : tMode === 'zaidan' && ayah.de3
              ? ayah.de3
              : tMode === 'rwwad' && ayah.deRwwad
                ? ayah.deRwwad
                : ayah.de1;
        const fullText =
          settingsRef.current.readExplanationOnDe && ayah.fn
            ? `${baseText}. Erklärung: ${ayah.fn}`
            : baseText;

        await speakGermanText(fullText, sessionId);
        if (sessionIdRef.current !== sessionId) return;
      }

      // 3) Repeat logic or advance to next Ayah / next Surah
      repeatDoneRef.current += 1;
      const targetRepeat = settingsRef.current.repeatCount; // 0 = infinite
      if (targetRepeat === 0 || repeatDoneRef.current < targetRepeat) {
        playAyahInternal(surahNum, ayahNumber, false);
        return;
      }

      const nextIndex = surah.ayahs.findIndex((a) => a.n === ayahNumber) + 1;
      if (nextIndex > 0 && nextIndex < surah.ayahs.length) {
        playAyahInternal(surahNum, surah.ayahs[nextIndex].n, true);
      } else {
        const nextSurah = getNextSurahNumber(surahNum);
        if (nextSurah !== null && sessionIdRef.current === sessionId) {
          onAutoAdvanceSurah?.(nextSurah);
          playAyahInternal(nextSurah, 1, true);
        } else if (sessionIdRef.current === sessionId) {
          setIsPlaying(false);
          setActiveStage('idle');
          setMediaPlaybackState('none');
        }
      }
    },
    [
      getNextSurahNumber,
      onAutoAdvanceSurah,
      onAyahActive,
      playMp3Url,
      preloadUrl,
      setMediaPlaybackState,
      speakGermanText,
      stop,
      updateMediaSessionMetadata
    ]
  );

  const playSurah = useCallback(
    (surahNum: number, forceScope?: AudioScopeMode) => {
      const scope = forceScope ?? settingsRef.current.audioScope;
      if (scope === 'surah') {
        playFullSurahInternal(surahNum);
      } else {
        playAyahInternal(surahNum, 1, true);
      }
    },
    [playAyahInternal, playFullSurahInternal]
  );

  const playAyah = useCallback(
    (surahNum: number, ayahNumber: number) => {
      playAyahInternal(surahNum, ayahNumber, true);
    },
    [playAyahInternal]
  );

  const togglePlayPause = useCallback(() => {
    if (isPlaying) {
      pause();
    } else if (isPausedRef.current) {
      resume();
    } else {
      const targetSurah = playingSurahRef.current ?? viewedSurahRef.current;
      playSurah(targetSurah);
    }
  }, [isPlaying, pause, resume, playSurah]);

  const playNext = useCallback(() => {
    const sNum = playingSurahRef.current ?? viewedSurahRef.current;
    if (activeScopeRef.current === 'surah') {
      const nextS = sNum < 114 ? sNum + 1 : 1;
      onAutoAdvanceSurah?.(nextS);
      playFullSurahInternal(nextS);
      return;
    }
    const surah = quranCoreRef.current.find((s) => s.number === sNum);
    const curAyah = activeAyahRef.current ?? 1;
    if (surah && curAyah < surah.ayahs.length) {
      playAyahInternal(sNum, curAyah + 1, true);
    } else {
      const nextS = sNum < 114 ? sNum + 1 : 1;
      onAutoAdvanceSurah?.(nextS);
      playAyahInternal(nextS, 1, true);
    }
  }, [onAutoAdvanceSurah, playAyahInternal, playFullSurahInternal]);

  const playPrev = useCallback(() => {
    const sNum = playingSurahRef.current ?? viewedSurahRef.current;
    if (activeScopeRef.current === 'surah') {
      const prevS = sNum > 1 ? sNum - 1 : 114;
      onAutoAdvanceSurah?.(prevS);
      playFullSurahInternal(prevS);
      return;
    }
    const curAyah = activeAyahRef.current ?? 1;
    if (curAyah > 1) {
      playAyahInternal(sNum, curAyah - 1, true);
    } else {
      const prevS = sNum > 1 ? sNum - 1 : 114;
      onAutoAdvanceSurah?.(prevS);
      playAyahInternal(prevS, 1, true);
    }
  }, [onAutoAdvanceSurah, playAyahInternal, playFullSurahInternal]);

  // Wire up OS Lock-Screen / Bluetooth / Headphone Media Session controls
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const safeSet = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // unsupported action on this platform
      }
    };

    safeSet('play', () => {
      if (isPausedRef.current) {
        resume();
      } else {
        playSurah(playingSurahRef.current ?? viewedSurahRef.current);
      }
    });
    safeSet('pause', () => pause());
    safeSet('stop', () => stop());
    safeSet('nexttrack', () => playNext());
    safeSet('previoustrack', () => playPrev());
    safeSet('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        seekTo(details.seekTime);
      }
    });
    safeSet('seekbackward', (details) => {
      const offset = details.seekOffset ?? 10;
      seekTo((audioElRef.current?.currentTime ?? 0) - offset);
    });
    safeSet('seekforward', (details) => {
      const offset = details.seekOffset ?? 10;
      seekTo((audioElRef.current?.currentTime ?? 0) + offset);
    });

    return () => {
      safeSet('play', null);
      safeSet('pause', null);
      safeSet('stop', null);
      safeSet('nexttrack', null);
      safeSet('previoustrack', null);
      safeSet('seekto', null);
      safeSet('seekbackward', null);
      safeSet('seekforward', null);
    };
  }, [pause, playNext, playPrev, playSurah, resume, seekTo, stop]);

  const speakStandaloneGerman = useCallback(
    (text: string) => {
      stop();
      const sid = ++sessionIdRef.current;
      speakGermanText(text, sid);
    },
    [speakGermanText, stop]
  );

  return {
    isPlaying,
    isPaused,
    playingSurah,
    activeAyah,
    activeScope,
    activeStage,
    currentTime,
    duration,
    audioError,
    germanVoices,
    playSurah,
    playAyah,
    togglePlayPause,
    pause,
    resume,
    stop,
    playNext,
    playPrev,
    seekTo,
    speakStandaloneGerman
  };
}
