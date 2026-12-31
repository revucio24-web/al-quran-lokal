export interface SurahMeta {
  number: number;
  nameAr: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: 'Mekkanisch' | 'Medinensisch';
  ayahCount: number;
  juzList: number[];
}

export interface AyahData {
  /** Versnummer innerhalb der Sure (1..N) */
  n: number;
  /** Globale Versnummer (1..6236) für Audio-CDN */
  g: number;
  /** Juz-Nummer (1..30) */
  j: number;
  /** Mushaf-Seite */
  p: number;
  /** Sajda-Vers (Niederwerfung) */
  sajda: boolean;
  /** Arabischer Text (Uthmani) */
  ar: string;
  /** Deutsche Übersetzung 1: Bubenheim & Elyas */
  de1: string;
  /** Deutsche Übersetzung 2: Abu Rida */
  de2: string;
  /** Erläuternde deutsche Übersetzung: Amir Zaidan */
  de3: string;
  /** Moderne deutsche Sinn-Übersetzung: Rowwad / IslamHouse */
  deRwwad: string;
  /** Umschrift (Transliteration) */
  tr: string;
  /** Deutsche Fußnoten / Erklärung (QuranEnc Rowwad) */
  fn: string;
}

export interface SurahData {
  number: number;
  ayahs: AyahData[];
}

export type TafsirArMap = Record<string, Record<string, string>>;

export type ThemeMode = 'light' | 'sepia' | 'dark';
export type TranslationMode = 'bubenheim' | 'aburida' | 'zaidan' | 'rwwad' | 'both' | 'none';
export type AudioPlaybackMode = 'ar' | 'de' | 'ar-de';
export type AudioScopeMode = 'surah' | 'ayah';

export interface Reciter {
  id: string;
  name: string;
  nameAr: string;
  style: string;
  bitrate: number;
  /** Ordnername auf everyayah.com (CORS-fähig für Vers-für-Vers MP3s) */
  everyAyahFolder: string;
  /** Basis-URL für durchgehende Komplett-Suren-MP3s (001.mp3 .. 114.mp3) */
  fullSurahBaseUrl: string;
}

export interface Bookmark {
  surah: number;
  ayah: number;
  createdAt: number;
}

export interface AppSettings {
  theme: ThemeMode;
  translationMode: TranslationMode;
  showTransliteration: boolean;
  arabicFontSize: number;
  germanFontSize: number;
  reciterId: string;
  audioMode: AudioPlaybackMode;
  audioScope: AudioScopeMode;
  continuousQuran: boolean;
  loopFullQuran: boolean;
  playbackRate: number;
  germanRate: number;
  germanVoiceURI: string;
  repeatCount: number; // 1, 3, 5, 0 (infinite)
  autoScroll: boolean;
  readExplanationOnDe: boolean;
}

export interface LastReadPosition {
  surah: number;
  ayah: number;
  updatedAt: number;
}

export interface UserBackup {
  version: 1;
  exportedAt: string;
  bookmarks: Bookmark[];
  notes: Record<string, string>; // key: "surah:ayah"
  lastRead: LastReadPosition | null;
  settings: AppSettings;
}
