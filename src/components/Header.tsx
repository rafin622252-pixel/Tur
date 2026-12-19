import type { User } from 'firebase/auth';
import type { AppTab, Language } from '../types';
import { getCopy } from '../i18n';

interface Props {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  language: Language;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  language,
  user,
  onSignIn,
  onSignOut,
}: Props) {
  const t = getCopy(language);

  const navItems: { id: AppTab; label: string }[] = [
    { id: 'tournaments', label: t.nav.tournaments },
    { id: 'my-rooms', label: t.nav.myRooms },
    { id: 'leaderboard', label: t.nav.leaderboard },
    { id: 'updates', label: t.nav.updates },
    { id: 'admin', label: t.nav.admin },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#070A12]/90 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('tournaments')}
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-blue-400 transition-colors cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {t.brand}
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b ${
                  active
                    ? 'text-white border-blue-500'
                    : 'text-slate-400 hover:text-slate-100 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 text-xs font-medium text-slate-100 bg-[#151D35] hover:bg-[#1E2947] border border-slate-700/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.auth.signOut}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-xs font-semibold text-white arena-gradient-btn rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.auth.signIn}
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        className="flex md:hidden items-center gap-5 px-4 pb-2.5 overflow-x-auto text-xs font-medium"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`whitespace-nowrap shrink-0 pb-1 border-b transition-colors ${
                active
                  ? 'text-white border-blue-500'
                  : 'text-slate-400 hover:text-slate-200 border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
