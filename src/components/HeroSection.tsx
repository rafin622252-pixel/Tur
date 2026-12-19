import { ArrowRight, Globe } from 'lucide-react';
import { BANNER_IMAGES, type Language } from '../types';
import { getCopy } from '../i18n';

interface Props {
  language: Language;
  onToggleLanguage: () => void;
  onBrowse: () => void;
  onOpenRooms: () => void;
  counts: {
    tournaments: number;
    rooms: number;
    leaderboard: number;
    announcements: number;
  };
}

export function HeroSection({
  language,
  onToggleLanguage,
  onBrowse,
  onOpenRooms,
  counts,
}: Props) {
  const t = getCopy(language);

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 pb-8">
      <div className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0B1020]">
        <img
          src={BANNER_IMAGES.arena}
          alt="Bangla Tournament esports arena"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070A12] via-[#070A12]/88 to-[#070A12]/35" />

        <div className="relative z-10 px-6 sm:px-10 py-12 sm:py-16 lg:py-20 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3 text-xs text-blue-300 tracking-wide mb-4">
            <span>{t.hero.eyebrow}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              {language === 'en' ? 'বাংলা সংস্করণ' : 'Switch to English'}
            </button>
          </div>

          <h1
            className="text-3xl sm:text-5xl font-bold text-white leading-[1.1] tracking-tight mb-5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t.hero.title}
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-8 max-w-xl">
            {t.hero.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBrowse}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white arena-gradient-btn rounded-lg transition-all whitespace-nowrap cursor-pointer"
            >
              {t.hero.browseCta}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenRooms}
              className="px-5 py-3 text-sm font-medium text-slate-200 bg-[#151D35]/90 hover:bg-[#1E2947] border border-slate-700/70 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.hero.portalCta}
            </button>
          </div>
        </div>
      </div>

      {/* Full-width 4-column live Firestore summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-800/80 rounded-xl bg-[#0B1020] mt-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-800/80">
        {[
          { label: t.hero.statTournaments, value: counts.tournaments },
          { label: t.hero.statRooms, value: counts.rooms },
          { label: t.hero.statLeaderboard, value: counts.leaderboard },
          { label: t.hero.statUpdates, value: counts.announcements },
        ].map((item) => (
          <div key={item.label} className="px-5 py-4 flex flex-col gap-1">
            <span className="text-xs text-slate-400">{item.label}</span>
            <span className="text-2xl font-bold text-white font-mono tabular-nums">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
