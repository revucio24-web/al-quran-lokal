const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(num: number): string {
  return String(num)
    .split('')
    .map((ch) => {
      const idx = ch.charCodeAt(0) - 48;
      return idx >= 0 && idx <= 9 ? ARABIC_DIGITS[idx] : ch;
    })
    .join('');
}

export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ـ/g, '')
    .trim();
}

export const BISMILLAH_DISPLAY = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

const BISMILLAH_PREFIXES = [
  'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ',
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ',
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ '
];

/**
 * Entfernt bei Vers 1 (außer Sure 1 und Sure 9) die vorangestellte Bismillah aus dem Text,
 * damit sie sauber im eigenen Suren-Kopf angezeigt wird und nicht doppelt erscheint.
 */
export function cleanFirstAyahBismillah(
  surahNumber: number,
  ayahNumber: number,
  arabicText: string
): string {
  if (surahNumber === 1 || surahNumber === 9 || ayahNumber !== 1) {
    return arabicText;
  }
  for (const prefix of BISMILLAH_PREFIXES) {
    if (arabicText.startsWith(prefix)) {
      return arabicText.slice(prefix.length).trim();
    }
  }
  // Fallback: normalized check on first 4 words
  const words = arabicText.split(/\s+/);
  if (words.length > 4) {
    const first4Norm = normalizeArabic(words.slice(0, 4).join(' '));
    if (first4Norm === 'بسم الله الرحمن الرحيم') {
      return words.slice(4).join(' ').trim();
    }
  }
  return arabicText;
}

export function cleanGermanTextForSpeech(text: string): string {
  return text
    .replace(/\[\d+\]/g, '')
    .replace(/\(\d+\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseFootnotes(raw: string): string[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}
