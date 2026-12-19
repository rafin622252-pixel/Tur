import { useMemo, useState } from 'react';
import type { Announcement, AnnouncementCategory, Language } from '../types';
import { getCopy } from '../i18n';

interface Props {
  language: Language;
  announcements: Announcement[];
}

const CATEGORIES: Array<'all' | AnnouncementCategory> = [
  'all',
  'schedule',
  'rules',
  'results',
  'urgent',
  'general',
];

export function AnnouncementsView({ language, announcements }: Props) {
  const t = getCopy(language);
  const [filter, setFilter] = useState<'all' | AnnouncementCategory>('all');

  const items = useMemo(() => {
    const filtered =
      filter === 'all' ? announcements : announcements.filter((a) => a.category === filter);
    return [...filtered].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [announcements, filter]);

  function categoryStyle(cat: AnnouncementCategory): string {
    switch (cat) {
      case 'urgent':
        return 'text-rose-400';
      case 'schedule':
        return 'text-blue-400';
      case 'results':
        return 'text-emerald-400';
      case 'rules':
        return 'text-violet-400';
      default:
        return 'text-slate-400';
    }
  }

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16">
      <div className="mb-6">
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {t.updates.heading}
        </h2>
        <p className="text-sm text-slate-400 mt-1">{t.updates.subheading}</p>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B1020] border border-slate-800/80 rounded-lg w-fit mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap cursor-pointer ${
              filter === cat ? 'bg-[#1E2947] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-10 text-center text-sm text-slate-400">
          {t.updates.empty}
        </div>
      ) : (
        <div className="space-y-4 max-w-3xl">
          {items.map((item) => {
            const title = language === 'bn' && item.titleBn ? item.titleBn : item.title;
            const body = language === 'bn' && item.bodyBn ? item.bodyBn : item.body;
            return (
              <article
                key={item.id}
                className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-6"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs mb-2">
                  <span className={`capitalize font-medium ${categoryStyle(item.category)}`}>
                    {item.category}
                  </span>
                  {item.pinned && (
                    <>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="text-amber-400">{t.updates.pinned}</span>
                    </>
                  )}
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{body}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
