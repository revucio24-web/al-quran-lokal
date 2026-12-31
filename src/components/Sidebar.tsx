import React, { useMemo, useState } from 'react';
import {
  Bookmark as BookmarkIcon,
  BookOpen,
  CheckCircle2,
  Filter,
  Headphones,
  Search,
  X
} from 'lucide-react';
import { SURAH_INFO_DE } from '../data/surahInfoDe';
import type { Bookmark, LastReadPosition, SurahMeta } from '../types/quran';

interface SidebarProps {
  surahsMeta: SurahMeta[];
  selectedSurah: number;
  playingSurah: number | null;
  isPlaying: boolean;
  onSelectSurah: (surahNumber: number, ayahNumber?: number) => void;
  onPlayFullQuran: () => void;
  bookmarks: Bookmark[];
  lastRead: LastReadPosition | null;
  cachedSurahs: number[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

type SidebarTab = 'surahs' | 'bookmarks' | 'juz';
type RevFilter = 'all' | 'Mekkanisch' | 'Medinensisch';

export const Sidebar: React.FC<SidebarProps> = ({
  surahsMeta,
  selectedSurah,
  playingSurah,
  isPlaying,
  onSelectSurah,
  onPlayFullQuran,
  bookmarks,
  lastRead,
  cachedSurahs,
  mobileOpen,
  onCloseMobile
}) => {
  const [tab, setTab] = useState<SidebarTab>('surahs');
  const [query, setQuery] = useState('');
  const [revFilter, setRevFilter] = useState<RevFilter>('all');

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return surahsMeta.filter((s) => {
      if (revFilter !== 'all' && s.revelationType !== revFilter) return false;
      if (!q) return true;
      const deInfo = SURAH_INFO_DE[s.number];
      return (
        String(s.number) === q ||
        s.englishName.toLowerCase().includes(q) ||
        s.nameAr.includes(q) ||
        (deInfo?.nameDe.toLowerCase().includes(q) ?? false)
      );
    });
  }, [surahsMeta, query, revFilter]);

  const juzEntries = useMemo(() => {
    return Array.from({ length: 30 }, (_, idx) => {
      const juzNum = idx + 1;
      const firstSurah = surahsMeta.find((s) => s.juzList.includes(juzNum));
      return { juzNum, firstSurah };
    });
  }, [surahsMeta]);

  const handleSelect = (surah: number, ayah?: number) => {
    onSelectSurah(surah, ayah);
    onCloseMobile();
  };

  const content = (
    <div
      className="flex h-full flex-col border-r"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)'
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between border-b px-4 py-3.5"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold shadow-sm"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)'
            }}
          >
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight">Al-Quran Lokal</h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Arabisch &amp; Deutsch · Offline
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 lg:hidden"
          style={{ color: 'var(--text-secondary)' }}
          aria-label="Seitenleiste schließen"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Full Quran Continuous Audio Quick Launch */}
      <div className="space-y-2 px-3 pt-3">
        <button
          type="button"
          onClick={() => {
            onPlayFullQuran();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left shadow-xs transition hover:opacity-95"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-contrast)'
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Headphones className="h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <div className="truncate text-xs font-bold">
                Ganzen Koran hören (1→114)
              </div>
              <div className="truncate text-[10px] opacity-85">
                {isPlaying && playingSurah
                  ? `Läuft gerade: Sure ${playingSurah}`
                  : 'Läuft auch bei Bildschirm aus weiter'}
              </div>
            </div>
          </div>
          <span className="ml-2 shrink-0 rounded-md bg-white/20 px-2 py-0.5 text-[11px] font-semibold">
            {isPlaying ? 'Aktiv' : 'Start'}
          </span>
        </button>

        {lastRead && (
          <button
            type="button"
            onClick={() => handleSelect(lastRead.surah, lastRead.ayah)}
            className="flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--border-subtle)'
            }}
          >
            <div className="min-w-0">
              <div
                className="text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--accent)' }}
              >
                Weiterlesen
              </div>
              <div className="truncate text-xs font-semibold">
                {lastRead.surah}. {SURAH_INFO_DE[lastRead.surah]?.nameDe ?? `Sure ${lastRead.surah}`} · Vers {lastRead.ayah}
              </div>
            </div>
            <span
              className="ml-2 shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-contrast)'
              }}
            >
              Öffnen
            </span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1 px-3 pt-3">
        {(
          [
            ['surahs', 'Suren'],
            ['juz', 'Juz (30)'],
            ['bookmarks', `Merker (${bookmarks.length})`]
          ] as const
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="rounded-lg px-2 py-1.5 text-xs font-semibold transition"
              style={{
                backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface-soft)',
                color: active ? 'var(--accent-contrast)' : 'var(--text-secondary)'
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Surah tab filter */}
      {tab === 'surahs' && (
        <div className="space-y-2 px-3 pt-3 pb-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Sure suchen (Name, Nr., Arabisch)..."
              className="w-full rounded-xl border py-2 pr-8 pl-9 text-sm outline-none transition focus:ring-2"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)'
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Filter leeren"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            <Filter className="h-3 w-3 shrink-0" style={{ color: 'var(--text-muted)' }} />
            {(['all', 'Mekkanisch', 'Medinensisch'] as const).map((f) => {
              const active = revFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRevFilter(f)}
                  className="rounded-md px-2 py-0.5 font-medium transition"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--text-muted)'
                  }}
                >
                  {f === 'all' ? 'Alle (114)' : f}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* List area */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {tab === 'surahs' && (
          <div className="space-y-1">
            {filteredSurahs.map((s) => {
              const active = s.number === selectedSurah;
              const deInfo = SURAH_INFO_DE[s.number];
              const isCached = cachedSurahs.includes(s.number);
              return (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => handleSelect(s.number)}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition"
                  style={{
                    backgroundColor: active ? 'var(--bg-active)' : 'transparent',
                    border: active
                      ? '1px solid var(--accent)'
                      : '1px solid transparent'
                  }}
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent)'
                        : 'var(--bg-surface-soft)',
                      color: active
                        ? 'var(--accent-contrast)'
                        : 'var(--text-secondary)'
                    }}
                  >
                    {s.number}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold">
                        {s.englishName}
                      </span>
                      <span
                        className="font-arabic-ui shrink-0 text-base font-bold"
                        dir="rtl"
                        style={{ color: active ? 'var(--accent)' : 'var(--text-primary)' }}
                      >
                        {s.nameAr.replace(/^سُورَةُ\s*/, '')}
                      </span>
                    </div>
                    <div
                      className="flex items-center justify-between text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <span className="truncate">{deInfo?.nameDe ?? s.englishNameTranslation}</span>
                      <span className="ml-2 flex shrink-0 items-center gap-1">
                        {isCached && (
                          <CheckCircle2
                            className="h-3 w-3"
                            style={{ color: 'var(--accent)' }}
                            aria-label="Offline-Audio gespeichert"
                          />
                        )}
                        {s.ayahCount} V.
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
            {filteredSurahs.length === 0 && (
              <p className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                Keine Sure gefunden.
              </p>
            )}
          </div>
        )}

        {tab === 'juz' && (
          <div className="grid grid-cols-2 gap-1.5 p-1">
            {juzEntries.map(({ juzNum, firstSurah }) => (
              <button
                key={juzNum}
                type="button"
                onClick={() => firstSurah && handleSelect(firstSurah.number)}
                className="rounded-xl border p-2.5 text-left transition hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  borderColor: 'var(--border-subtle)'
                }}
              >
                <div className="text-xs font-bold" style={{ color: 'var(--accent)' }}>
                  Juz {juzNum}
                </div>
                <div className="mt-0.5 truncate text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {firstSurah ? `${firstSurah.number}. ${firstSurah.englishName}` : '—'}
                </div>
              </button>
            ))}
          </div>
        )}

        {tab === 'bookmarks' && (
          <div className="space-y-1.5 p-1">
            {bookmarks.length === 0 ? (
              <div className="py-10 text-center">
                <BookmarkIcon
                  className="mx-auto mb-2 h-7 w-7 opacity-40"
                  style={{ color: 'var(--text-muted)' }}
                />
                <p className="text-sm font-medium">Noch keine Lesezeichen</p>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Tippe bei einem Vers auf das Lesezeichen-Symbol, um ihn lokal zu merken.
                </p>
              </div>
            ) : (
              bookmarks.map((b) => {
                const meta = surahsMeta.find((s) => s.number === b.surah);
                const deInfo = SURAH_INFO_DE[b.surah];
                return (
                  <button
                    key={`${b.surah}:${b.ayah}`}
                    type="button"
                    onClick={() => handleSelect(b.surah, b.ayah)}
                    className="flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--bg-page)',
                      borderColor: 'var(--border-subtle)'
                    }}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">
                        {meta?.englishName ?? `Sure ${b.surah}`} ({b.surah}:{b.ayah})
                      </div>
                      <div className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                        {deInfo?.nameDe}
                      </div>
                    </div>
                    <BookmarkIcon
                      className="ml-2 h-4 w-4 shrink-0"
                      style={{ color: 'var(--gold)' }}
                      fill="currentColor"
                    />
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden h-full w-80 shrink-0 lg:block">{content}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-80 max-w-[85vw] shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
