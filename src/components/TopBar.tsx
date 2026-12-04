import React from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { Language, TabId } from '../types/league';
import { APP_LOGO_URL, getStrings } from '../utils/i18n';

interface TopBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  lang: Language;
  appLogoSrc?: string;
}

const TAB_IDS: TabId[] = ['points', 'standings', 'match', 'draw', 'studio'];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  isFullscreen,
  onToggleFullscreen,
  lang,
  appLogoSrc,
}) => {
  const s = getStrings(lang);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
      <div className="w-full px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => onSelectTab('standings')}
          className="inline-flex items-center gap-3 font-display text-lg sm:text-2xl font-black tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img
            src={appLogoSrc || APP_LOGO_URL}
            alt={s.appTitle}
            referrerPolicy="no-referrer"
            className="h-9 sm:h-10 w-auto max-w-[165px] object-contain logo-adaptive shrink-0"
          />
          <span className="hidden sm:inline">{s.appTitle}</span>
        </button>

        <nav aria-label={s.navAriaLabel} className="hidden md:flex items-center gap-7">
          {TAB_IDS.map((tabId) => {
            const isActive = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => onSelectTab(tabId)}
                className={`relative py-5 text-sm sm:text-base font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s.tabs[tabId]}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[3px] bg-[var(--epl-emerald)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer bg-[var(--epl-plum)] text-white dark:bg-[var(--epl-emerald)] dark:text-[#14061f]"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4 shrink-0" />
                <span>{s.exitFullscreen}</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4 shrink-0" />
                <span>{s.fullscreen}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <nav
        aria-label={s.quickNavAriaLabel}
        className="md:hidden border-t border-[var(--border-hairline)] px-4 overflow-x-auto flex items-center justify-around gap-2"
      >
        {TAB_IDS.map((tabId) => {
          const isActive = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => onSelectTab(tabId)}
              className={`relative py-3 px-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              {s.tabs[tabId]}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-[var(--epl-emerald)]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
