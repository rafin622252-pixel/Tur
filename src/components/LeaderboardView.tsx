import { useMemo, useState } from 'react';
import {
  TROPHY_IMAGE,
  type Language,
  type LeaderboardEntry,
  type MatchResult,
  type Tournament,
} from '../types';
import { getCopy } from '../i18n';

interface Props {
  language: Language;
  tournaments: Tournament[];
  leaderboards: LeaderboardEntry[];
  results: MatchResult[];
}

export function LeaderboardView({ language, tournaments, leaderboards, results }: Props) {
  const t = getCopy(language);
  const [selectedTournamentId, setSelectedTournamentId] = useState<string>('all');

  const filteredLeaderboard = useMemo(() => {
    const base =
      selectedTournamentId === 'all'
        ? leaderboards
        : leaderboards.filter((row) => row.tournamentId === selectedTournamentId);
    return [...base].sort((a, b) => b.points - a.points || b.kills - a.kills);
  }, [leaderboards, selectedTournamentId]);

  const filteredResults = useMemo(() => {
    if (selectedTournamentId === 'all') return results;
    return results.filter((row) => row.tournamentId === selectedTournamentId);
  }, [results, selectedTournamentId]);

  const topPlayer = filteredLeaderboard[0];

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t.leaderboard.heading}
          </h2>
          <p className="text-sm text-slate-400 mt-1">{t.leaderboard.subheading}</p>
        </div>

        <select
          value={selectedTournamentId}
          onChange={(e) => setSelectedTournamentId(e.target.value)}
          aria-label="Filter by tournament"
          className="px-3.5 py-2 text-sm bg-[#0F1629] border border-slate-700/70 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
        >
          <option value="all">{t.leaderboard.allEvents}</option>
          {tournaments.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <div className="overflow-x-auto bg-[#0F1629] border border-slate-800/80 rounded-xl">
            {filteredLeaderboard.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                {t.leaderboard.noLeaderboard}
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0B1020] text-xs text-slate-400 border-b border-slate-800/80">
                  <tr>
                    <th className="py-3 px-4 font-medium">{t.leaderboard.rank}</th>
                    <th className="py-3 px-4 font-medium">{t.leaderboard.player}</th>
                    <th className="py-3 px-4 font-medium hidden sm:table-cell">
                      {t.leaderboard.team}
                    </th>
                    <th className="py-3 px-4 font-medium text-right">{t.leaderboard.matches}</th>
                    <th className="py-3 px-4 font-medium text-right">{t.leaderboard.wins}</th>
                    <th className="py-3 px-4 font-medium text-right">{t.leaderboard.kills}</th>
                    <th className="py-3 px-4 font-medium text-right">{t.leaderboard.points}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredLeaderboard.map((row, index) => (
                    <tr
                      key={row.id}
                      className="hover:bg-[#151D35]/60 transition-colors text-slate-200"
                    >
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-400">
                        #{index + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{row.inGameName}</div>
                        <div className="text-xs text-slate-400">{row.playerName}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-300 hidden sm:table-cell">
                        {row.teamName || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                        {row.matchesPlayed}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                        {row.wins}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                        {row.kills}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-blue-400">
                        {row.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Trophy & Top Leader Card */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#0F1629] border border-slate-800/80 rounded-xl overflow-hidden">
            <div className="aspect-square bg-[#070A12] overflow-hidden max-h-64 w-full">
              <img
                src={TROPHY_IMAGE}
                alt="Championship trophy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-400 mb-1">Current Leader</div>
              {topPlayer ? (
                <>
                  <div className="text-xl font-bold text-white">{topPlayer.inGameName}</div>
                  <div className="text-xs text-slate-400 mt-1">
                    {topPlayer.teamName || topPlayer.playerName} ·{' '}
                    <span className="font-mono tabular-nums text-blue-400">
                      {topPlayer.points} pts
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-sm text-slate-400">Standings pending</div>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-base font-semibold text-white mb-3">
              {t.leaderboard.resultsTitle}
            </h3>
            {filteredResults.length === 0 ? (
              <div className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-6 text-sm text-slate-400">
                {t.leaderboard.noResults}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredResults.map((res) => (
                  <article
                    key={res.id}
                    className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-4"
                  >
                    <div className="text-xs text-slate-400 mb-1">{res.roomName}</div>
                    <h4 className="text-sm font-semibold text-white">{res.matchTitle}</h4>
                    <div className="text-xs text-blue-300 mt-1.5 font-mono tabular-nums">
                      Winner: {res.winnerIgn} · {res.kills} kills · {res.totalPoints} pts
                    </div>
                    {res.summary && (
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">{res.summary}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
