import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'data');

async function fetchJson(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'QuranLokalApp/1.0' }
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return await res.json();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
}

async function fetchQuranEncGermanFootnotes() {
  console.log('Lade deutsche Übersetzung + Fußnoten/Erklärungen (QuranEnc Rowwad)...');
  const surahMap = new Map();
  const concurrency = 6;
  const surahNumbers = Array.from({ length: 114 }, (_, i) => i + 1);

  let idx = 0;
  let successCount = 0;

  async function worker() {
    while (idx < surahNumbers.length) {
      const surahNum = surahNumbers[idx++];
      try {
        const url = `https://quranenc.com/api/v1/translation/sura/german_rwwad/${surahNum}`;
        const json = await fetchJson(url, 3);
        if (json && Array.isArray(json.result)) {
          surahMap.set(surahNum, json.result);
          successCount++;
        }
      } catch (err) {
        console.warn(`Warnung: QuranEnc Sure ${surahNum} fehlgeschlagen (${err.message}), nutze Fallback.`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log(`QuranEnc fertig: ${successCount}/114 Suren geladen.`);
  return surahMap;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  console.log('Lade Arabisch (Uthmani), Deutsch (Bubenheim, Abu Rida, Zaidan, Rowwad + Fußnoten), Umschrift & Tafsir Al-Muyassar...');
  const [arRes, deBubRes, deAbuRes, deZaiRes, trRes, tafsirRes, quranEncMap] = await Promise.all([
    fetchJson('https://api.alquran.cloud/v1/quran/quran-uthmani'),
    fetchJson('https://api.alquran.cloud/v1/quran/de.bubenheim'),
    fetchJson('https://api.alquran.cloud/v1/quran/de.aburida'),
    fetchJson('https://api.alquran.cloud/v1/quran/de.zaidan'),
    fetchJson('https://api.alquran.cloud/v1/quran/en.transliteration'),
    fetchJson('https://api.alquran.cloud/v1/quran/ar.muyassar'),
    fetchQuranEncGermanFootnotes()
  ]);

  const arSurahs = arRes.data.surahs;
  const deBubSurahs = deBubRes.data.surahs;
  const deAbuSurahs = deAbuRes.data.surahs;
  const deZaiSurahs = deZaiRes.data.surahs;
  const trSurahs = trRes.data.surahs;
  const tafsirSurahs = tafsirRes.data.surahs;

  if (arSurahs.length !== 114) {
    throw new Error(`Erwartete 114 Suren, erhalten: ${arSurahs.length}`);
  }

  const surahsMeta = [];
  const quranCore = [];
  const tafsirAr = {};

  let totalAyahs = 0;
  let footnoteCount = 0;

  for (let s = 0; s < 114; s++) {
    const arS = arSurahs[s];
    const bubS = deBubSurahs[s];
    const abuS = deAbuSurahs[s];
    const zaiS = deZaiSurahs[s];
    const trS = trSurahs[s];
    const tafS = tafsirSurahs[s];
    const encList = quranEncMap.get(arS.number) || [];
    const encByAyah = new Map(encList.map((item) => [Number(item.aya), item]));

    const juzSet = new Set();
    const ayahs = [];
    const surahTafsir = {};

    for (let a = 0; a < arS.ayahs.length; a++) {
      const arA = arS.ayahs[a];
      const bubA = bubS.ayahs[a];
      const abuA = abuS.ayahs[a];
      const zaiA = zaiS.ayahs[a];
      const trA = trS.ayahs[a];
      const tafA = tafS.ayahs[a];
      const encA = encByAyah.get(arA.numberInSurah);

      juzSet.add(arA.juz);
      totalAyahs++;

      const footnotes = encA?.footnotes ? String(encA.footnotes).trim() : '';
      if (footnotes) footnoteCount++;

      ayahs.push({
        n: arA.numberInSurah,
        g: arA.number, // global ayah number 1..6236 (used for audio URLs)
        j: arA.juz,
        p: arA.page,
        sajda: Boolean(arA.sajda),
        ar: arA.text.trim(),
        de1: (bubA?.text || '').trim(),
        de2: (abuA?.text || '').trim(),
        de3: (zaiA?.text || '').trim(),
        deRwwad: (encA?.translation || '').trim(),
        tr: (trA?.text || '').trim(),
        fn: footnotes
      });

      surahTafsir[arA.numberInSurah] = (tafA?.text || '').trim();
    }

    surahsMeta.push({
      number: arS.number,
      nameAr: arS.name,
      englishName: arS.englishName,
      englishNameTranslation: arS.englishNameTranslation,
      revelationType: arS.revelationType === 'Meccan' ? 'Mekkanisch' : 'Medinensisch',
      ayahCount: arS.ayahs.length,
      juzList: Array.from(juzSet).sort((x, y) => x - y)
    });

    quranCore.push({
      number: arS.number,
      ayahs
    });

    tafsirAr[arS.number] = surahTafsir;
  }

  await fs.writeFile(
    path.join(OUT_DIR, 'surahs-meta.json'),
    JSON.stringify(surahsMeta),
    'utf-8'
  );
  await fs.writeFile(
    path.join(OUT_DIR, 'quran-core.json'),
    JSON.stringify(quranCore),
    'utf-8'
  );
  await fs.writeFile(
    path.join(OUT_DIR, 'tafsir-ar-muyassar.json'),
    JSON.stringify(tafsirAr),
    'utf-8'
  );

  console.log(`Fertig! ${surahsMeta.length} Suren, ${totalAyahs} Verse, ${footnoteCount} Verse mit deutschen Fußnoten/Erklärungen lokal gespeichert in ${OUT_DIR}.`);
}

main().catch((err) => {
  console.error('Fehler beim Laden der Quran-Daten:', err);
  process.exit(1);
});
