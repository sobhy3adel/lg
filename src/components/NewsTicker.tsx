import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  List,
  Pause,
  Play,
  Trash2,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { ClassRoom, Language } from '../types/league';
import { generateSmartInsights } from '../utils/leagueHelpers';
import { formatRelativeTime, getStrings } from '../utils/i18n';

interface NewsTickerProps {
  currentClass: ClassRoom | null;
  lastUpdateTick: number;
  onClearNews: () => void;
  lang: Language;
}

interface TickerEntry {
  id: string;
  tag: string;
  text: string;
  tone: 'breaking' | 'info' | 'win';
}

export const NewsTicker: React.FC<NewsTickerProps> = ({
  currentClass,
  lastUpdateTick,
  onClearNews,
  lang,
}) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showFeed, setShowFeed] = useState(false);
  const s = getStrings(lang);

  const entries: TickerEntry[] = useMemo(() => {
    if (!currentClass) return [];
    const list: TickerEntry[] = [];

    const latestEvent = currentClass.news?.[0];
    if (latestEvent) {
      list.push({
        id: latestEvent.id,
        tag: lang === 'en' ? latestEvent.enSource || latestEvent.source : latestEvent.source,
        text: lang === 'en' ? latestEvent.enMessage || latestEvent.message : latestEvent.message,
        tone:
          latestEvent.type === 'success' || latestEvent.type === 'warning'
            ? 'breaking'
            : 'info',
      });
    }

    const insights = generateSmartInsights(currentClass, lang);
    insights.forEach((msg, idx) => {
      list.push({
        id: `insight-${idx}-${currentClass.id}-${lang}`,
        tag: idx === 0 ? s.ticker.topRaceTag : s.ticker.statsTag,
        text: msg,
        tone: idx === 0 ? 'win' : 'info',
      });
    });

    return list;
  }, [currentClass, lang, s.ticker.statsTag, s.ticker.topRaceTag]);

  useEffect(() => {
    setIndex(0);
  }, [lastUpdateTick, currentClass?.id]);

  useEffect(() => {
    if (paused || entries.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % entries.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [paused, entries.length]);

  if (!currentClass || entries.length === 0) return null;

  const safeIndex = index % entries.length;
  const active = entries[safeIndex];
  const historyNews = currentClass.news || [];

  const tagBg =
    active.tone === 'breaking'
      ? 'bg-[#ff2882] text-white'
      : active.tone === 'win'
      ? 'bg-[#00ff87] text-[#14061f]'
      : 'bg-[#5c0866] text-white';

  return (
    <div className="relative bg-[#130117] text-white border-b-2 border-[#00ff87]/40">
      <div className="w-full h-14 flex items-stretch justify-between gap-3 pe-4 sm:pe-8">
        <div
          className="flex items-stretch gap-4 min-w-0 flex-1 cursor-pointer"
          onClick={() => setShowFeed((v) => !v)}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* TV Broadcast Slanted Tag Wing */}
          <div
            className={`tv-wing-start ps-4 sm:ps-8 pe-6 sm:pe-8 text-xs sm:text-sm font-black whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${tagBg}`}
          >
            {active.tone === 'breaking' ? (
              <Flame className="w-4 h-4 shrink-0" />
            ) : active.tone === 'win' ? (
              <Trophy className="w-4 h-4 shrink-0" />
            ) : (
              <Zap className="w-4 h-4 shrink-0" />
            )}
            <span>{active.tag}</span>
          </div>

          <div className="relative flex-1 min-w-0 overflow-hidden flex items-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${active.id}-${active.text}`}
                initial={{
                  opacity: 0,
                  clipPath: lang === 'ar' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
                }}
                animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0%)' }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-sm sm:text-base md:text-lg font-extrabold text-white truncate w-full"
              >
                {active.text}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span className="hidden sm:inline font-mono-nums text-xs font-bold text-white/65 me-2">
            {safeIndex + 1}/{entries.length}
          </span>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev - 1 + entries.length) % entries.length)}
            aria-label={s.ticker.prevAria}
            className="w-8 h-8 rounded hover:bg-white/15 inline-flex items-center justify-center cursor-pointer"
          >
            {lang === 'ar' ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? s.ticker.playAria : s.ticker.pauseAria}
            className="w-8 h-8 rounded hover:bg-white/15 inline-flex items-center justify-center cursor-pointer"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % entries.length)}
            aria-label={s.ticker.nextAria}
            className="w-8 h-8 rounded hover:bg-white/15 inline-flex items-center justify-center cursor-pointer"
          >
            {lang === 'ar' ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowFeed((v) => !v)}
            aria-label={s.ticker.historyAria}
            className={`w-8 h-8 rounded inline-flex items-center justify-center cursor-pointer ${
              showFeed ? 'bg-[#00ff87] text-[#14061f]' : 'hover:bg-white/15'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expandable History Drawer */}
      {showFeed && (
        <div className="absolute inset-x-0 top-full z-40 bg-[var(--bg-surface)] text-[var(--text-primary)] border-b border-[var(--border-hairline)] shadow-2xl">
          <div className="w-full px-4 sm:px-8 py-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-black text-base">{s.ticker.historyTitle}</h3>
              <div className="flex items-center gap-2">
                {historyNews.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearNews}
                    className="h-8 px-2.5 rounded border border-[var(--border-hairline)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--epl-crimson)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{s.ticker.clearHistory}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowFeed(false)}
                  aria-label={s.ticker.closeAria}
                  className="w-8 h-8 rounded hover:bg-[var(--bg-elevated)] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto">
              {(historyNews.length > 0
                ? historyNews.map((item) => ({
                    id: item.id,
                    source: lang === 'en' ? item.enSource || item.source : item.source,
                    message: lang === 'en' ? item.enMessage || item.message : item.message,
                    timestamp: item.timestamp,
                  }))
                : entries.map((e) => ({ id: e.id, source: e.tag, message: e.text, timestamp: '' }))
              ).map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <span className="text-xs font-black text-[var(--epl-emerald)]">
                      {item.source}
                    </span>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {item.message}
                    </p>
                  </div>
                  {item.timestamp && (
                    <span className="text-[11px] text-[var(--text-muted)] font-mono-nums shrink-0">
                      {formatRelativeTime(item.timestamp, lang)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
