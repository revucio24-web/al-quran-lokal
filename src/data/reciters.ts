import type { Reciter } from '../types/quran';

export const RECITERS: Reciter[] = [
  {
    id: 'ar.alafasy',
    name: 'Mishary Rashid Alafasy',
    nameAr: 'مشاري راشد العفاسي',
    style: 'Murattal — klar & melodiös',
    bitrate: 128,
    everyAyahFolder: 'Alafasy_128kbps',
    fullSurahBaseUrl: 'https://server8.mp3quran.net/afs'
  },
  {
    id: 'ar.husary',
    name: 'Mahmoud Khalil Al-Husary',
    nameAr: 'محمود خليل الحصري',
    style: 'Murattal — deutlich & ideal zum Lernen',
    bitrate: 128,
    everyAyahFolder: 'Husary_128kbps',
    fullSurahBaseUrl: 'https://server13.mp3quran.net/husr'
  },
  {
    id: 'ar.abdulbasitmurattal',
    name: 'Abdul Basit Abdus Samad',
    nameAr: 'عبد الباسط عبد الصمد',
    style: 'Murattal — klassisch',
    bitrate: 192,
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
    fullSurahBaseUrl: 'https://server7.mp3quran.net/basit'
  },
  {
    id: 'ar.minshawi',
    name: 'Muhammad Siddiq Al-Minshawi',
    nameAr: 'محمد صديق المنشاوي',
    style: 'Murattal — ruhig & eindrucksvoll',
    bitrate: 128,
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
    fullSurahBaseUrl: 'https://server10.mp3quran.net/minsh'
  },
  {
    id: 'ar.shaatree',
    name: 'Abu Bakr Al-Shatri',
    nameAr: 'أبو بكر الشاطري',
    style: 'Murattal — warm & fließend',
    bitrate: 128,
    everyAyahFolder: 'Abu_Bakr_Ash-Shaatree_128kbps',
    fullSurahBaseUrl: 'https://server11.mp3quran.net/shatri'
  }
];

export const GERMAN_FULL_SURAH_BASE_URL =
  'https://archive.org/download/TranslationOfTheMeaningsOfTheNobleQuranInGermanMp3';

export function pad3(num: number): string {
  return String(num).padStart(3, '0');
}

/** Primäre CORS-fähige Vers-MP3-URL (EveryAyah) */
export function getAyahAudioUrl(
  reciterId: string,
  surahNumber: number,
  ayahNumber: number
): string {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  return `https://everyayah.com/data/${reciter.everyAyahFolder}/${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`;
}

/** Ausweich-URL falls EveryAyah nicht erreichbar ist */
export function getAyahFallbackAudioUrl(
  reciterId: string,
  globalAyahNumber: number
): string {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  return `https://cdn.islamic.network/quran/audio/${reciter.bitrate}/${reciter.id}/${globalAyahNumber}.mp3`;
}

export function getFullSurahArabicUrl(reciterId: string, surahNumber: number): string {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  return `${reciter.fullSurahBaseUrl}/${pad3(surahNumber)}.mp3`;
}

export function getFullSurahGermanUrl(surahNumber: number): string {
  return `${GERMAN_FULL_SURAH_BASE_URL}/${pad3(surahNumber)}.mp3`;
}
