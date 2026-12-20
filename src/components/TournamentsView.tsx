import { useMemo, useState } from 'react';
import { Calendar, Search, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  BANNER_IMAGES,
  type GameMode,
  type Language,
  type Registration,
  type Room,
  type SquadMember,
  type Tournament,
  type TournamentStatus,
  type UserProfile,
} from '../types';
import { getCopy } from '../i18n';
import { createRegistration } from '../services/firestore';

interface Props {
  language: Language;
  tournaments: Tournament[];
  rooms: Room[];
  myRegistrations: Registration[];
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  onRequireSignIn: () => void;
  onRegistered: (reg: Registration) => void;
  onOpenAdmin: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const MODE_OPTIONS: Array<'All' | GameMode> = ['All', 'Solo', 'Duo', 'Squad', 'Clash Squad'];
const STATUS_OPTIONS: Array<'All' | TournamentStatus> = ['All', 'open', 'ongoing', 'completed'];

export function TournamentsView({
  language,
  tournaments,
  rooms,
  myRegistrations,
  user,
  profile,
  isAdmin,
  onRequireSignIn,
  onRegistered,
  onOpenAdmin,
  onNotify,
}: Props) {
  const t = getCopy(language);
  const [modeFilter, setModeFilter] = useState<'All' | GameMode>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | TournamentStatus>('All');
  const [search, setSearch] = useState('');
  const [joiningTournament, setJoiningTournament] = useState<Tournament | null>(null);
  const [scheduleTournament, setScheduleTournament] = useState<Tournament | null>(null);

  const [entryMode, setEntryMode] = useState<'solo' | 'squad'>('squad');
  const [playerName, setPlayerName] = useState('');
  const [inGameName, setInGameName] = useState('');
  const [freeFireUid, setFreeFireUid] = useState('');
  const [squadMembers, setSquadMembers] = useState<SquadMember[]>([
    { name: '', inGameName: '', freeFireUid: '' },
    { name: '', inGameName: '', freeFireUid: '' },
    { name: '', inGameName: '', freeFireUid: '' },
    { name: '', inGameName: '', freeFireUid: '' },
  ]);
  const [teamName, setTeamName] = useState('');
  const [contactNote, setContactNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const regByTournament = useMemo(() => {
    const map = new Map<string, Registration>();
    myRegistrations.forEach((r) => map.set(r.tournamentId, r));
    return map;
  }, [myRegistrations]);

  const roomsByTournament = useMemo(() => {
    const map = new Map<string, Room[]>();
    rooms.forEach((room) => {
      const list = map.get(room.tournamentId) ?? [];
      list.push(room);
      map.set(room.tournamentId, list);
    });
    return map;
  }, [rooms]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tournaments.filter((item) => {
      if (modeFilter !== 'All' && item.gameMode !== modeFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.titleBn.toLowerCase().includes(q) ||
        item.map.toLowerCase().includes(q) ||
        item.gameMode.toLowerCase().includes(q)
      );
    });
  }, [tournaments, modeFilter, statusFilter, search]);

  function openJoinModal(item: Tournament) {
    if (!user) {
      onRequireSignIn();
      return;
    }
    const captainName = profile?.displayName || user.displayName || '';
    const captainIgn = profile?.inGameName || '';
    const captainUid = profile?.freeFireUid || '';
    setPlayerName(captainName);
    setInGameName(captainIgn);
    setFreeFireUid(captainUid);
    setSquadMembers([
      { name: captainName, inGameName: captainIgn, freeFireUid: captainUid },
      { name: '', inGameName: '', freeFireUid: '' },
      { name: '', inGameName: '', freeFireUid: '' },
      { name: '', inGameName: '', freeFireUid: '' },
    ]);
    setEntryMode(item.gameMode === 'Squad' ? 'squad' : 'solo');
    setTeamName(profile?.teamName || '');
    setContactNote('');
    setJoiningTournament(item);
  }

  function updateSquadMember(index: number, field: keyof SquadMember, value: string) {
    setSquadMembers((prev) =>
      prev.map((member, i) =>
        i === index
          ? { ...member, [field]: field === 'freeFireUid' ? value.replace(/\D/g, '') : value }
          : member,
      ),
    );
  }

  async function handleJoinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !joiningTournament) return;
    setSubmitting(true);
    try {
      const created = await createRegistration(joiningTournament, user.uid, {
        playerName: entryMode === 'squad' ? squadMembers[0].name : playerName,
        inGameName: entryMode === 'squad' ? squadMembers[0].inGameName : inGameName,
        freeFireUid: entryMode === 'squad' ? squadMembers[0].freeFireUid : freeFireUid,
        teamName,
        contactNote,
        squadMembers: entryMode === 'squad' ? squadMembers : undefined,
      });
      onRegistered(created);
      onNotify(
        'success',
        language === 'bn'
          ? entryMode === 'squad'
            ? '৪ জন প্লেয়ারের স্কোয়াড রেজিস্ট্রেশন জমা হয়েছে!'
            : 'রেজিস্ট্রেশন জমা হয়েছে! অনুমোদনের পর My Rooms অংশে রুম তথ্য পাবেন।'
          : entryMode === 'squad'
            ? '4-player squad registration submitted. Track approval in My Rooms.'
            : 'Registration submitted. Track approval and room assignment in My Rooms.',
      );
      setJoiningTournament(null);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to submit registration.');
    } finally {
      setSubmitting(false);
    }
  }

  function statusText(status: TournamentStatus): { label: string; className: string } {
    switch (status) {
      case 'open':
        return { label: language === 'bn' ? 'খোলা' : 'Open', className: 'text-emerald-400' };
      case 'ongoing':
        return { label: language === 'bn' ? 'চলমান' : 'Ongoing', className: 'text-blue-400' };
      case 'completed':
        return { label: language === 'bn' ? 'সমাপ্ত' : 'Completed', className: 'text-slate-400' };
      case 'cancelled':
        return { label: language === 'bn' ? 'বাতিল' : 'Cancelled', className: 'text-rose-400' };
    }
  }

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t.tournaments.heading}
          </h2>
          <p className="text-sm text-slate-400 mt-1">{t.tournaments.subheading}</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.tournaments.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#0F1629] border border-slate-700/70 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Interactive Filter Bars */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-7 pb-4 border-b border-slate-800/80">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B1020] border border-slate-800/80 rounded-lg">
          {MODE_OPTIONS.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setModeFilter(mode)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                modeFilter === mode
                  ? 'bg-[#1E2947] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {mode === 'All' ? t.tournaments.allModes : mode}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B1020] border border-slate-800/80 rounded-lg">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap capitalize cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#1E2947] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {st === 'All' ? t.tournaments.allStatuses : statusText(st).label}
            </button>
          ))}
        </div>
      </div>

      {tournaments.length === 0 ? (
        <div className="border border-slate-800/80 rounded-xl bg-[#0B1020] p-12 text-center">
          <h3 className="text-lg font-semibold text-white mb-2">{t.tournaments.noDataTitle}</h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto mb-6">{t.tournaments.noDataDesc}</p>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-5 py-2.5 text-sm font-semibold text-white arena-gradient-btn rounded-lg cursor-pointer"
            >
              {t.nav.admin}
            </button>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-slate-800/80 rounded-xl bg-[#0B1020] p-10 text-center text-sm text-slate-400">
          {t.tournaments.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const st = statusText(item.status);
            const reg = regByTournament.get(item.id);
            const eventRooms = roomsByTournament.get(item.id) ?? [];
            const title = language === 'bn' && item.titleBn ? item.titleBn : item.title;
            const desc =
              language === 'bn' && item.descriptionBn ? item.descriptionBn : item.description;

            return (
              <article
                key={item.id}
                className="flex flex-col bg-[#0F1629] border border-slate-800/80 rounded-xl overflow-hidden hover:border-slate-700 transition-colors"
              >
                <div className="relative aspect-video bg-[#070A12] overflow-hidden">
                  <img
                    src={BANNER_IMAGES[item.bannerKey] || BANNER_IMAGES.bermuda}
                    alt={`${item.map} tournament banner`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F1629] via-[#0F1629]/30 to-transparent" />
                </div>

                <div className="p-5 flex flex-col flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2">
                    <span className={st.className}>{st.label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.gameMode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.map}</span>
                  </div>

                  <h3 className="text-lg font-semibold text-white leading-snug mb-2">{title}</h3>
                  <p className="text-sm text-slate-400 line-clamp-2 mb-5">{desc}</p>

                  <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-800/80 text-xs mb-4">
                    <div>
                      <div className="text-slate-500">{t.tournaments.prizePool}</div>
                      <div className="text-white font-semibold font-mono tabular-nums mt-0.5">
                        {item.prizePool}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">{t.tournaments.entryFee}</div>
                      <div className="text-slate-200 font-medium mt-0.5">{item.entryFee}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">{t.tournaments.roomsCount}</div>
                      <div className="text-slate-200 font-mono tabular-nums mt-0.5">
                        {eventRooms.length}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums mb-5">
                    <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">{item.matchDate}</span>
                  </div>

                  <div className="mt-auto flex items-center gap-2.5">
                    {reg ? (
                      <div className="flex-1 py-2.5 px-3 text-xs font-medium text-center rounded-lg bg-[#151D35] border border-blue-500/30 text-blue-300 whitespace-nowrap">
                        {t.tournaments.joined} · {reg.status.toUpperCase()}
                      </div>
                    ) : item.status === 'open' ? (
                      <button
                        type="button"
                        onClick={() => openJoinModal(item)}
                        className="flex-1 py-2.5 px-4 text-xs font-semibold text-white arena-gradient-btn rounded-lg transition-all whitespace-nowrap cursor-pointer"
                      >
                        {t.tournaments.join}
                      </button>
                    ) : (
                      <div className="flex-1 py-2.5 px-3 text-xs text-center rounded-lg bg-[#151D35] text-slate-400 whitespace-nowrap">
                        {t.tournaments.closed}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setScheduleTournament(item)}
                      className="py-2.5 px-3 text-xs font-medium text-slate-300 hover:text-white bg-[#151D35] hover:bg-[#1E2947] border border-slate-700/70 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.tournaments.viewSchedule}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Join Tournament Modal (1 Player or 4-Player Squad) */}
      {joiningTournament && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div
            className={`w-full ${
              entryMode === 'squad' ? 'max-w-2xl' : 'max-w-md'
            } max-h-[90vh] overflow-y-auto bg-[#0F1629] border border-slate-700/70 rounded-xl p-6`}
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3 className="text-lg font-semibold text-white">{t.tournaments.join}</h3>
                <p className="text-xs text-slate-400 mt-1">{joiningTournament.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setJoiningTournament(null)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Entry Mode Selector */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#070A12] border border-slate-800/80 rounded-lg mb-5">
              <button
                type="button"
                onClick={() => setEntryMode('solo')}
                className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  entryMode === 'solo'
                    ? 'bg-[#1E2947] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {language === 'bn' ? '১ জন প্লেয়ার' : '1 Player (Solo)'}
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('squad')}
                className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  entryMode === 'squad'
                    ? 'bg-[#1E2947] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {language === 'bn' ? '৪ জন (স্কোয়াড)' : '4 Players (Squad)'}
              </button>
            </div>

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              {entryMode === 'squad' ? (
                <>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1.5">
                      {language === 'bn' ? 'স্কোয়াড / টিমের নাম *' : 'Squad / Team Name *'}
                    </label>
                    <input
                      required
                      maxLength={60}
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="e.g. Bengal Wolves"
                      className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-3">
                    {squadMembers.map((member, index) => (
                      <div
                        key={index}
                        className="p-3.5 bg-[#070A12] border border-slate-800/80 rounded-lg space-y-2.5"
                      >
                        <div className="text-xs font-medium text-blue-300">
                          {index === 0
                            ? language === 'bn'
                              ? 'প্লেয়ার ১ (ক্যাপ্টেন)'
                              : 'Player 1 (Captain)'
                            : language === 'bn'
                              ? `প্লেয়ার ${index + 1}`
                              : `Player ${index + 1}`}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <input
                            required
                            maxLength={80}
                            value={member.name}
                            onChange={(e) => updateSquadMember(index, 'name', e.target.value)}
                            placeholder={language === 'bn' ? 'পূর্ণ নাম *' : 'Full Name *'}
                            className="px-3 py-2 text-sm bg-[#0F1629] border border-slate-700/70 rounded-lg text-white focus:outline-none focus:border-blue-500"
                          />
                          <input
                            required
                            minLength={2}
                            maxLength={40}
                            value={member.inGameName}
                            onChange={(e) => updateSquadMember(index, 'inGameName', e.target.value)}
                            placeholder={language === 'bn' ? 'ইন-গেম নাম (IGN) *' : 'In-Game Name *'}
                            className="px-3 py-2 text-sm bg-[#0F1629] border border-slate-700/70 rounded-lg text-white focus:outline-none focus:border-blue-500"
                          />
                          <input
                            required
                            inputMode="numeric"
                            minLength={5}
                            maxLength={20}
                            value={member.freeFireUid}
                            onChange={(e) => updateSquadMember(index, 'freeFireUid', e.target.value)}
                            placeholder={language === 'bn' ? 'ফ্রি ফায়ার UID *' : 'Free Fire UID *'}
                            className="px-3 py-2 text-sm bg-[#0F1629] border border-slate-700/70 rounded-lg text-white font-mono tabular-nums focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1.5">
                      {t.myRooms.displayName} *
                    </label>
                    <input
                      required
                      maxLength={80}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1.5">
                        {t.myRooms.ign} *
                      </label>
                      <input
                        required
                        minLength={2}
                        maxLength={40}
                        value={inGameName}
                        onChange={(e) => setInGameName(e.target.value)}
                        placeholder="BDxPLAYER"
                        className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1.5">
                        {t.myRooms.ffUid} *
                      </label>
                      <input
                        required
                        inputMode="numeric"
                        minLength={5}
                        maxLength={20}
                        value={freeFireUid}
                        onChange={(e) => setFreeFireUid(e.target.value.replace(/\D/g, ''))}
                        placeholder="123456789"
                        className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono tabular-nums focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1.5">
                      {t.myRooms.teamName}
                    </label>
                    <input
                      maxLength={60}
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Optional for Solo"
                      className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">
                  {language === 'bn' ? 'অ্যাডমিনের জন্য নোট' : 'Note for Admin'}
                </label>
                <input
                  maxLength={120}
                  value={contactNote}
                  onChange={(e) => setContactNote(e.target.value)}
                  placeholder="Optional squad contact or slot preference"
                  className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setJoiningTournament(null)}
                  className="px-4 py-2 text-sm text-slate-300 hover:text-white bg-[#151D35] rounded-lg cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold text-white arena-gradient-btn rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? t.common.loading
                    : entryMode === 'squad'
                      ? language === 'bn'
                        ? 'স্কোয়াড রেজিস্টার করুন'
                        : 'Register Squad (4)'
                      : t.tournaments.join}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Room Schedule & Rules Drawer Modal */}
      {scheduleTournament && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#0F1629] border border-slate-700/70 rounded-xl p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="text-xl font-semibold text-white">{scheduleTournament.title}</h3>
                <p className="text-xs text-slate-400 mt-1">
                  {scheduleTournament.gameMode} · {scheduleTournament.map} ·{' '}
                  {scheduleTournament.matchDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleTournament(null)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {scheduleTournament.rules && (
              <div className="mb-6 pb-5 border-b border-slate-800/80">
                <h4 className="text-xs font-semibold text-slate-300 mb-2">Match Rules</h4>
                <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {scheduleTournament.rules}
                </p>
              </div>
            )}

            <h4 className="text-xs font-semibold text-slate-300 mb-3">Scheduled Rooms</h4>
            {(roomsByTournament.get(scheduleTournament.id) ?? []).length === 0 ? (
              <p className="text-sm text-slate-400 py-4">
                No rooms scheduled for this tournament yet.
              </p>
            ) : (
              <div className="overflow-x-auto border border-slate-800/80 rounded-lg">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0B1020] text-xs text-slate-400">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Room</th>
                      <th className="py-2.5 px-3 font-medium">Map</th>
                      <th className="py-2.5 px-3 font-medium">Schedule</th>
                      <th className="py-2.5 px-3 font-medium text-right">Slots</th>
                      <th className="py-2.5 px-3 font-medium text-right">Credentials</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {(roomsByTournament.get(scheduleTournament.id) ?? []).map((room) => (
                      <tr key={room.id} className="text-slate-200">
                        <td className="py-2.5 px-3 font-medium">{room.roomName}</td>
                        <td className="py-2.5 px-3 text-slate-400">{room.map}</td>
                        <td className="py-2.5 px-3 text-xs font-mono tabular-nums text-slate-300">
                          {room.matchDateTime}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {room.assignedCount}/{room.capacity}
                        </td>
                        <td className="py-2.5 px-3 text-right text-xs">
                          <span
                            className={room.isPublished ? 'text-emerald-400' : 'text-slate-400'}
                          >
                            {room.isPublished ? 'Published' : 'Locked'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
