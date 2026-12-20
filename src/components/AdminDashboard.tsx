import { useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  Announcement,
  AnnouncementCategory,
  BannerKey,
  GameMode,
  Language,
  LeaderboardEntry,
  MapName,
  MatchResult,
  Registration,
  Room,
  RoomCredential,
  RoomPlayer,
  RoomStatus,
  Tournament,
  TournamentStatus,
} from '../types';
import { getCopy } from '../i18n';
import {
  assignOrTransferPlayerRoom,
  fetchAllRegistrations,
  fetchAllRoomCredentials,
  fetchAllRoomPlayers,
  removeAnnouncement,
  removeLeaderboardEntry,
  removeMatchResult,
  removePlayerFromRoom,
  removeRoom,
  removeTournament,
  saveAnnouncement,
  saveLeaderboardEntry,
  saveMatchResult,
  saveRoomWithCredentials,
  saveTournament,
  seedStarterTournamentData,
  toggleRoomPublishStatus,
  updateRegistrationStatus,
} from '../services/firestore';

type AdminTab = 'overview' | 'tournaments' | 'rooms' | 'registrations' | 'results' | 'announcements';

interface Props {
  language: Language;
  user: User;
  tournaments: Tournament[];
  rooms: Room[];
  results: MatchResult[];
  leaderboards: LeaderboardEntry[];
  announcements: Announcement[];
  onRefreshPublic: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const GAME_MODES: GameMode[] = ['Solo', 'Duo', 'Squad', 'Clash Squad'];
const MAPS: MapName[] = ['Bermuda', 'Purgatory', 'Kalahari', 'Alpine', 'Nexterra'];
const TOURNAMENT_STATUSES: TournamentStatus[] = ['open', 'ongoing', 'completed', 'cancelled'];
const ROOM_STATUSES: RoomStatus[] = ['scheduled', 'lobby_open', 'live', 'completed', 'cancelled'];
const BANNERS: BannerKey[] = ['bermuda', 'purgatory', 'kalahari', 'arena'];
const ANN_CATEGORIES: AnnouncementCategory[] = ['schedule', 'rules', 'results', 'urgent', 'general'];

export function AdminDashboard({
  language,
  user,
  tournaments,
  rooms,
  results,
  leaderboards,
  announcements,
  onRefreshPublic,
  onNotify,
}: Props) {
  const t = getCopy(language);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [roomPlayers, setRoomPlayers] = useState<RoomPlayer[]>([]);
  const [credentials, setCredentials] = useState<RoomCredential[]>([]);
  const [busy, setBusy] = useState(false);

  // Tournament form
  const [editingTournamentId, setEditingTournamentId] = useState<string | undefined>();
  const [trnTitle, setTrnTitle] = useState('');
  const [trnTitleBn, setTrnTitleBn] = useState('');
  const [trnDesc, setTrnDesc] = useState('');
  const [trnDescBn, setTrnDescBn] = useState('');
  const [trnMode, setTrnMode] = useState<GameMode>('Squad');
  const [trnMap, setTrnMap] = useState<MapName>('Bermuda');
  const [trnPrize, setTrnPrize] = useState('৳25,000');
  const [trnEntry, setTrnEntry] = useState('Free');
  const [trnMax, setTrnMax] = useState(96);
  const [trnDate, setTrnDate] = useState('Dec 28, 2026 · 8:00 PM BST');
  const [trnStatus, setTrnStatus] = useState<TournamentStatus>('open');
  const [trnRules, setTrnRules] = useState('');
  const [trnBanner, setTrnBanner] = useState<BannerKey>('bermuda');

  // Room + credential form
  const [editingRoomId, setEditingRoomId] = useState<string | undefined>();
  const [roomTournamentId, setRoomTournamentId] = useState('');
  const [roomName, setRoomName] = useState('');
  const [roomCapacity, setRoomCapacity] = useState(48);
  const [roomMode, setRoomMode] = useState<GameMode>('Squad');
  const [roomMap, setRoomMap] = useState<MapName>('Bermuda');
  const [roomDateTime, setRoomDateTime] = useState('Dec 28, 2026 · 8:00 PM BST');
  const [roomStatus, setRoomStatus] = useState<RoomStatus>('scheduled');
  const [roomPublished, setRoomPublished] = useState(false);
  const [gameRoomId, setGameRoomId] = useState('');
  const [gameRoomPassword, setGameRoomPassword] = useState('');
  const [serverRegion, setServerRegion] = useState('Bangladesh (SG)');
  const [roomNotes, setRoomNotes] = useState('');

  // Registration filter & transfer target state
  const [regTournamentFilter, setRegTournamentFilter] = useState('all');
  const [transferTargets, setTransferTargets] = useState<Record<string, string>>({});
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});

  // Result form
  const [resTournamentId, setResTournamentId] = useState('');
  const [resRoomId, setResRoomId] = useState('');
  const [resMatchTitle, setResMatchTitle] = useState('');
  const [resWinnerName, setResWinnerName] = useState('');
  const [resWinnerIgn, setResWinnerIgn] = useState('');
  const [resKills, setResKills] = useState(0);
  const [resPoints, setResPoints] = useState(0);
  const [resSummary, setResSummary] = useState('');

  // Leaderboard form
  const [lbTournamentId, setLbTournamentId] = useState('');
  const [lbPlayerName, setLbPlayerName] = useState('');
  const [lbIgn, setLbIgn] = useState('');
  const [lbTeam, setLbTeam] = useState('');
  const [lbMatches, setLbMatches] = useState(1);
  const [lbWins, setLbWins] = useState(0);
  const [lbKills, setLbKills] = useState(0);
  const [lbPoints, setLbPoints] = useState(0);

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annTitleBn, setAnnTitleBn] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annBodyBn, setAnnBodyBn] = useState('');
  const [annCategory, setAnnCategory] = useState<AnnouncementCategory>('schedule');
  const [annTournamentId, setAnnTournamentId] = useState('');
  const [annPinned, setAnnPinned] = useState(false);

  async function loadAdminData() {
    try {
      const [regs, players, creds] = await Promise.all([
        fetchAllRegistrations(),
        fetchAllRoomPlayers(),
        fetchAllRoomCredentials(),
      ]);
      setRegistrations(regs);
      setRoomPlayers(players);
      setCredentials(creds);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load admin records.');
    }
  }

  useEffect(() => {
    void loadAdminData();
  }, []);

  useEffect(() => {
    if (!roomTournamentId && tournaments[0]) setRoomTournamentId(tournaments[0].id);
    if (!resTournamentId && tournaments[0]) setResTournamentId(tournaments[0].id);
    if (!lbTournamentId && tournaments[0]) setLbTournamentId(tournaments[0].id);
  }, [tournaments, roomTournamentId, resTournamentId, lbTournamentId]);

  const credMap = useMemo(() => {
    const map = new Map<string, RoomCredential>();
    credentials.forEach((c) => map.set(c.roomId, c));
    return map;
  }, [credentials]);

  const pendingCount = registrations.filter((r) => r.status === 'pending').length;
  const approvedCount = registrations.filter((r) => r.status === 'approved').length;

  const filteredRegs = useMemo(() => {
    if (regTournamentFilter === 'all') return registrations;
    return registrations.filter((r) => r.tournamentId === regTournamentFilter);
  }, [registrations, regTournamentFilter]);

  async function handleSeedStarter() {
    setBusy(true);
    try {
      await seedStarterTournamentData(user.uid);
      await onRefreshPublic();
      await loadAdminData();
      onNotify('success', 'Starter Free Fire MAX tournaments and rooms loaded.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load starter events.');
    } finally {
      setBusy(false);
    }
  }

  function editTournament(item: Tournament) {
    setEditingTournamentId(item.id);
    setTrnTitle(item.title);
    setTrnTitleBn(item.titleBn);
    setTrnDesc(item.description);
    setTrnDescBn(item.descriptionBn);
    setTrnMode(item.gameMode);
    setTrnMap(item.map);
    setTrnPrize(item.prizePool);
    setTrnEntry(item.entryFee);
    setTrnMax(item.maxPlayers);
    setTrnDate(item.matchDate);
    setTrnStatus(item.status);
    setTrnRules(item.rules);
    setTrnBanner(item.bannerKey);
    setTab('tournaments');
  }

  function resetTournamentForm() {
    setEditingTournamentId(undefined);
    setTrnTitle('');
    setTrnTitleBn('');
    setTrnDesc('');
    setTrnDescBn('');
    setTrnRules('');
  }

  async function handleSaveTournament(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await saveTournament(user.uid, {
        id: editingTournamentId,
        title: trnTitle,
        titleBn: trnTitleBn,
        description: trnDesc,
        descriptionBn: trnDescBn,
        gameMode: trnMode,
        map: trnMap,
        prizePool: trnPrize,
        entryFee: trnEntry,
        maxPlayers: trnMax,
        matchDate: trnDate,
        status: trnStatus,
        rules: trnRules,
        bannerKey: trnBanner,
      });
      await onRefreshPublic();
      resetTournamentForm();
      onNotify('success', editingTournamentId ? 'Tournament updated.' : 'Tournament created.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save tournament.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTournament(id: string) {
    setBusy(true);
    try {
      await removeTournament(id);
      await onRefreshPublic();
      onNotify('info', 'Tournament deleted.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  }

  function editRoom(room: Room) {
    const cred = credMap.get(room.id);
    setEditingRoomId(room.id);
    setRoomTournamentId(room.tournamentId);
    setRoomName(room.roomName);
    setRoomCapacity(room.capacity);
    setRoomMode(room.gameMode);
    setRoomMap(room.map);
    setRoomDateTime(room.matchDateTime);
    setRoomStatus(room.roomStatus);
    setRoomPublished(room.isPublished);
    setGameRoomId(cred?.gameRoomId || '');
    setGameRoomPassword(cred?.gameRoomPassword || '');
    setServerRegion(cred?.serverRegion || 'Bangladesh (SG)');
    setRoomNotes(cred?.notes || '');
    setTab('rooms');
  }

  function resetRoomForm() {
    setEditingRoomId(undefined);
    setRoomName('');
    setGameRoomId('');
    setGameRoomPassword('');
    setRoomNotes('');
    setRoomPublished(false);
  }

  async function handleSaveRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!roomTournamentId) {
      onNotify('error', 'Select a tournament first.');
      return;
    }
    setBusy(true);
    try {
      const existing = editingRoomId ? rooms.find((r) => r.id === editingRoomId) : undefined;
      await saveRoomWithCredentials({
        id: editingRoomId,
        tournamentId: roomTournamentId,
        roomName,
        capacity: roomCapacity,
        assignedCount: existing?.assignedCount ?? 0,
        gameMode: roomMode,
        map: roomMap,
        matchDateTime: roomDateTime,
        roomStatus,
        isPublished: roomPublished,
        gameRoomId,
        gameRoomPassword,
        serverRegion,
        notes: roomNotes,
      });
      await onRefreshPublic();
      await loadAdminData();
      resetRoomForm();
      onNotify('success', editingRoomId ? 'Room & credentials updated.' : 'Room created securely.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save room.');
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePublish(room: Room) {
    setBusy(true);
    try {
      await toggleRoomPublishStatus(room, !room.isPublished);
      await onRefreshPublic();
      onNotify(
        'success',
        !room.isPublished
          ? `Credentials published for ${room.roomName}.`
          : `Credentials hidden for ${room.roomName}.`,
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Toggle failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteRoom(roomId: string) {
    setBusy(true);
    try {
      await removeRoom(roomId);
      await onRefreshPublic();
      await loadAdminData();
      onNotify('info', 'Room deleted.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete room.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRegDecision(reg: Registration, status: 'approved' | 'rejected') {
    setBusy(true);
    try {
      await updateRegistrationStatus(reg, status, adminNotes[reg.id] ?? reg.adminNote);
      await loadAdminData();
      onNotify('success', `Registration ${status}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAssignOrTransfer(reg: Registration) {
    const targetId = transferTargets[reg.id];
    const targetRoom = rooms.find((r) => r.id === targetId);
    if (!targetRoom) {
      onNotify('error', 'Choose a destination room.');
      return;
    }
    setBusy(true);
    try {
      await assignOrTransferPlayerRoom(reg, targetRoom, rooms, roomPlayers);
      await onRefreshPublic();
      await loadAdminData();
      onNotify('success', `${reg.inGameName} assigned to ${targetRoom.roomName}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Room transfer failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveFromRoom(reg: Registration) {
    setBusy(true);
    try {
      await removePlayerFromRoom(reg, rooms);
      await onRefreshPublic();
      await loadAdminData();
      onNotify('info', `${reg.inGameName} removed from room.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Removal failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveResult(e: React.FormEvent) {
    e.preventDefault();
    if (!resTournamentId) return;
    setBusy(true);
    try {
      const room = rooms.find((r) => r.id === resRoomId);
      await saveMatchResult({
        tournamentId: resTournamentId,
        roomId: resRoomId,
        roomName: room?.roomName || 'Main Lobby',
        matchTitle: resMatchTitle,
        winnerName: resWinnerName,
        winnerIgn: resWinnerIgn,
        kills: resKills,
        totalPoints: resPoints,
        summary: resSummary,
      });
      await onRefreshPublic();
      setResMatchTitle('');
      setResWinnerName('');
      setResWinnerIgn('');
      setResKills(0);
      setResPoints(0);
      setResSummary('');
      onNotify('success', 'Match result published.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Result save failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveLeaderboard(e: React.FormEvent) {
    e.preventDefault();
    if (!lbTournamentId) return;
    setBusy(true);
    try {
      await saveLeaderboardEntry({
        tournamentId: lbTournamentId,
        playerName: lbPlayerName,
        inGameName: lbIgn,
        teamName: lbTeam,
        matchesPlayed: lbMatches,
        wins: lbWins,
        kills: lbKills,
        points: lbPoints,
      });
      await onRefreshPublic();
      setLbPlayerName('');
      setLbIgn('');
      setLbTeam('');
      onNotify('success', 'Leaderboard entry saved.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Leaderboard update failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await saveAnnouncement({
        title: annTitle,
        titleBn: annTitleBn,
        body: annBody,
        bodyBn: annBodyBn,
        category: annCategory,
        tournamentId: annTournamentId,
        pinned: annPinned,
      });
      await onRefreshPublic();
      setAnnTitle('');
      setAnnTitleBn('');
      setAnnBody('');
      setAnnBodyBn('');
      setAnnPinned(false);
      onNotify('success', 'Announcement published.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Announcement publish failed.');
    } finally {
      setBusy(false);
    }
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: t.admin.tabs.overview },
    { id: 'tournaments', label: t.admin.tabs.tournaments },
    { id: 'rooms', label: t.admin.tabs.rooms },
    { id: 'registrations', label: t.admin.tabs.registrations },
    { id: 'results', label: t.admin.tabs.results },
    { id: 'announcements', label: t.admin.tabs.announcements },
  ];

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t.admin.heading}
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">{t.admin.subheading}</p>
        </div>
        {tournaments.length === 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={handleSeedStarter}
            className="px-4 py-2 text-xs font-semibold text-white arena-gradient-btn rounded-lg disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {t.admin.seedStarter}
          </button>
        )}
      </div>

      {/* Admin Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B1020] border border-slate-800/80 rounded-lg mb-8 w-fit">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === item.id ? 'bg-[#1E2947] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-800/80 rounded-xl bg-[#0F1629] divide-y lg:divide-y-0 lg:divide-x divide-slate-800/80">
            {[
              { label: 'Tournaments', value: tournaments.length },
              { label: 'Rooms', value: rooms.length },
              { label: 'Pending Approvals', value: pendingCount },
              { label: 'Approved Players', value: approvedCount },
            ].map((kpi) => (
              <div key={kpi.label} className="p-5">
                <div className="text-xs text-slate-400">{kpi.label}</div>
                <div className="text-3xl font-bold text-white font-mono tabular-nums mt-1">
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-white">Room Credential Vault</h3>
              <p className="text-sm text-slate-400 mt-1">
                Private game room IDs and passwords are stored separately in{' '}
                <span className="font-mono text-slate-200">roomCredentials</span> and stay locked
                until you explicitly publish them.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('rooms')}
              className="px-4 py-2 text-xs font-semibold text-white arena-gradient-btn rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manage Rooms
            </button>
          </div>
        </div>
      )}

      {/* TOURNAMENTS */}
      {tab === 'tournaments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveTournament}
            className="lg:col-span-5 bg-[#0F1629] border border-slate-800/80 rounded-xl p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-400" />
              {editingTournamentId ? 'Edit Tournament' : 'Create Tournament'}
            </h3>
            <input
              required
              placeholder="Title (English) *"
              value={trnTitle}
              onChange={(e) => setTrnTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <input
              placeholder="Title (Bengali)"
              value={trnTitleBn}
              onChange={(e) => setTrnTitleBn(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <textarea
              rows={2}
              placeholder="Description (English)"
              value={trnDesc}
              onChange={(e) => setTrnDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <textarea
              rows={2}
              placeholder="Description (Bengali)"
              value={trnDescBn}
              onChange={(e) => setTrnDescBn(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={trnMode}
                onChange={(e) => setTrnMode(e.target.value as GameMode)}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                {GAME_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={trnMap}
                onChange={(e) => setTrnMap(e.target.value as MapName)}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                {MAPS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <input
                placeholder="Prize Pool"
                value={trnPrize}
                onChange={(e) => setTrnPrize(e.target.value)}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              />
              <input
                placeholder="Entry Fee"
                value={trnEntry}
                onChange={(e) => setTrnEntry(e.target.value)}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              />
              <input
                type="number"
                min={2}
                max={2000}
                value={trnMax}
                onChange={(e) => setTrnMax(Number(e.target.value))}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono"
              />
            </div>
            <input
              placeholder="Match Date & Time"
              value={trnDate}
              onChange={(e) => setTrnDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={trnStatus}
                onChange={(e) => setTrnStatus(e.target.value as TournamentStatus)}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                {TOURNAMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={trnBanner}
                onChange={(e) => setTrnBanner(e.target.value as BannerKey)}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                {BANNERS.map((b) => (
                  <option key={b} value={b}>
                    Banner: {b}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Rules"
              value={trnRules}
              onChange={(e) => setTrnRules(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 py-2.5 text-sm font-semibold text-white arena-gradient-btn rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {editingTournamentId ? t.common.save : t.common.create}
              </button>
              {editingTournamentId && (
                <button
                  type="button"
                  onClick={resetTournamentForm}
                  className="px-4 py-2.5 text-sm text-slate-300 bg-[#151D35] rounded-lg cursor-pointer"
                >
                  {t.common.cancel}
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {tournaments.map((item) => (
              <div
                key={item.id}
                className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-slate-400">
                    {item.status} · {item.gameMode} · {item.map} · {item.prizePool}
                  </div>
                  <div className="text-base font-semibold text-white mt-0.5">{item.title}</div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                    {item.matchDate}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => editTournament(item)}
                    className="px-3 py-1.5 text-xs text-slate-200 bg-[#151D35] hover:bg-[#1E2947] rounded-lg cursor-pointer"
                  >
                    {t.common.edit}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTournament(item.id)}
                    className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                    aria-label="Delete tournament"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ROOMS & PRIVATE CREDENTIALS */}
      {tab === 'rooms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveRoom}
            className="lg:col-span-5 bg-[#0F1629] border border-slate-800/80 rounded-xl p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-white">
              {editingRoomId ? 'Edit Room & Credentials' : 'Create Room & Vault Credentials'}
            </h3>
            <select
              required
              value={roomTournamentId}
              onChange={(e) => setRoomTournamentId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            >
              <option value="">Select tournament</option>
              {tournaments.map((trn) => (
                <option key={trn.id} value={trn.id}>
                  {trn.title}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Room Name (e.g. Group A — Bermuda)"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <div className="grid grid-cols-3 gap-3">
              <select
                value={roomMode}
                onChange={(e) => setRoomMode(e.target.value as GameMode)}
                className="px-2.5 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                {GAME_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={roomMap}
                onChange={(e) => setRoomMap(e.target.value as MapName)}
                className="px-2.5 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                {MAPS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={100}
                value={roomCapacity}
                onChange={(e) => setRoomCapacity(Number(e.target.value))}
                placeholder="Cap"
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Match Date & Time"
                value={roomDateTime}
                onChange={(e) => setRoomDateTime(e.target.value)}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              />
              <select
                value={roomStatus}
                onChange={(e) => setRoomStatus(e.target.value as RoomStatus)}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                {ROOM_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-3 border-t border-slate-800/80 space-y-3">
              <div className="text-xs font-medium text-blue-300">
                Private Vault Credentials (stored in roomCredentials)
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Game Room ID"
                  value={gameRoomId}
                  onChange={(e) => setGameRoomId(e.target.value)}
                  className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono"
                />
                <input
                  placeholder="Room Password"
                  value={gameRoomPassword}
                  onChange={(e) => setGameRoomPassword(e.target.value)}
                  className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono"
                />
              </div>
              <input
                placeholder="Server Region"
                value={serverRegion}
                onChange={(e) => setServerRegion(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              />
              <input
                placeholder="Lobby notes for players"
                value={roomNotes}
                onChange={(e) => setRoomNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              />
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={roomPublished}
                  onChange={(e) => setRoomPublished(e.target.checked)}
                />
                Publish credentials to assigned, approved players immediately
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 py-2.5 text-sm font-semibold text-white arena-gradient-btn rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {editingRoomId ? t.common.save : t.common.create}
              </button>
              {editingRoomId && (
                <button
                  type="button"
                  onClick={resetRoomForm}
                  className="px-4 py-2.5 text-sm text-slate-300 bg-[#151D35] rounded-lg cursor-pointer"
                >
                  {t.common.cancel}
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {rooms.length === 0 ? (
              <div className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-8 text-center text-sm text-slate-400">
                No rooms created yet.
              </div>
            ) : (
              rooms.map((room) => {
                const cred = credMap.get(room.id);
                const trn = tournaments.find((x) => x.id === room.tournamentId);
                return (
                  <div
                    key={room.id}
                    className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-400">
                          {trn?.title || room.tournamentId} · {room.map} · {room.roomStatus}
                        </div>
                        <h4 className="text-base font-semibold text-white mt-0.5">
                          {room.roomName}
                        </h4>
                        <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                          {room.matchDateTime} · {room.assignedCount}/{room.capacity} players
                        </div>
                      </div>
                      <span
                        className={`text-xs font-medium ${
                          room.isPublished ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {room.isPublished ? 'Published' : 'Hidden'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-300 bg-[#070A12] border border-slate-800/80 rounded-lg px-3 py-2 font-mono tabular-nums flex flex-wrap gap-x-5 gap-y-1">
                      <span>ID: {cred?.gameRoomId || 'Not set'}</span>
                      <span>Pass: {cred?.gameRoomPassword || 'Not set'}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleTogglePublish(room)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#151D35] hover:bg-[#1E2947] border border-slate-700/70 rounded-lg cursor-pointer"
                      >
                        {room.isPublished ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            {t.admin.hideCreds}
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            {t.admin.publishCreds}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => editRoom(room)}
                        className="px-3 py-1.5 text-xs text-slate-200 bg-[#151D35] hover:bg-[#1E2947] rounded-lg cursor-pointer"
                      >
                        {t.common.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRoom(room.id)}
                        className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                        aria-label="Delete room"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* REGISTRATIONS, APPROVALS & ROOM TRANSFERS */}
      {tab === 'registrations' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={regTournamentFilter}
              onChange={(e) => setRegTournamentFilter(e.target.value)}
              className="px-3.5 py-2 text-sm bg-[#0F1629] border border-slate-700/70 rounded-lg text-white"
            >
              <option value="all">All Tournaments</option>
              {tournaments.map((trn) => (
                <option key={trn.id} value={trn.id}>
                  {trn.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void loadAdminData()}
              className="px-3.5 py-2 text-xs text-slate-300 bg-[#151D35] hover:bg-[#1E2947] rounded-lg cursor-pointer"
            >
              Refresh
            </button>
          </div>

          {filteredRegs.length === 0 ? (
            <div className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-10 text-center text-sm text-slate-400">
              No player registrations yet.
            </div>
          ) : (
            filteredRegs.map((reg) => {
              const eventRooms = rooms.filter((r) => r.tournamentId === reg.tournamentId);
              return (
                <div
                  key={reg.id}
                  className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-400">
                        <span
                          className={
                            reg.status === 'approved'
                              ? 'text-emerald-400'
                              : reg.status === 'rejected'
                                ? 'text-rose-400'
                                : 'text-amber-400'
                          }
                        >
                          {reg.status}
                        </span>{' '}
                        · {reg.tournamentTitle} ·{' '}
                        <span className="font-mono tabular-nums">UID {reg.freeFireUid}</span>
                      </div>
                      <h4 className="text-base font-semibold text-white mt-0.5">
                        {reg.inGameName}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          ({reg.playerName}
                          {reg.teamName ? ` · ${reg.teamName}` : ''}
                          {reg.squadMembers && reg.squadMembers.length > 1
                            ? ` · ${reg.squadMembers.length} players`
                            : ''}
                          )
                        </span>
                      </h4>
                      {reg.assignedRoomName && (
                        <div className="text-xs text-blue-300 mt-1">
                          Assigned: {reg.assignedRoomName}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRegDecision(reg, 'approved')}
                        className="px-3 py-1.5 text-xs font-medium text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg cursor-pointer"
                      >
                        {t.admin.approve}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRegDecision(reg, 'rejected')}
                        className="px-3 py-1.5 text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg cursor-pointer"
                      >
                        {t.admin.reject}
                      </button>
                    </div>
                  </div>

                  {reg.squadMembers && reg.squadMembers.length > 1 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-slate-800/70">
                      {reg.squadMembers.map((member, idx) => (
                        <div
                          key={`${reg.id}-adm-${idx}`}
                          className="bg-[#070A12] border border-slate-800/80 rounded-lg px-3 py-2 text-xs"
                        >
                          <div className="text-white font-medium truncate">
                            {idx + 1}. {member.inGameName}
                            {idx === 0 ? ' (C)' : ''}
                          </div>
                          <div className="text-slate-400 truncate">{member.name}</div>
                          <div className="text-blue-300 font-mono tabular-nums mt-0.5">
                            UID {member.freeFireUid}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-800/80">
                    <input
                      placeholder="Optional admin note"
                      value={adminNotes[reg.id] ?? reg.adminNote}
                      onChange={(e) =>
                        setAdminNotes((prev) => ({ ...prev, [reg.id]: e.target.value }))
                      }
                      className="md:col-span-5 px-3 py-1.5 text-xs bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
                    />

                    {reg.status === 'approved' && (
                      <>
                        <select
                          value={transferTargets[reg.id] ?? reg.assignedRoomId ?? ''}
                          onChange={(e) =>
                            setTransferTargets((prev) => ({ ...prev, [reg.id]: e.target.value }))
                          }
                          className="md:col-span-4 px-3 py-1.5 text-xs bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
                        >
                          <option value="">Select room</option>
                          {eventRooms.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.roomName} ({r.assignedCount}/{r.capacity})
                            </option>
                          ))}
                        </select>
                        <div className="md:col-span-3 flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAssignOrTransfer(reg)}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-white arena-gradient-btn rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            {reg.assignedRoomId ? t.admin.transfer : t.admin.assignRoom}
                          </button>
                          {reg.assignedRoomId && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRemoveFromRoom(reg)}
                              className="px-2.5 py-1.5 text-xs text-rose-300 bg-[#151D35] hover:bg-rose-500/20 rounded-lg cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* RESULTS & LEADERBOARD */}
      {tab === 'results' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-4">
            <form
              onSubmit={handleSaveResult}
              className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-6 space-y-3"
            >
              <h3 className="text-base font-semibold text-white">Publish Match Result</h3>
              <select
                required
                value={resTournamentId}
                onChange={(e) => setResTournamentId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                <option value="">Select tournament</option>
                {tournaments.map((trn) => (
                  <option key={trn.id} value={trn.id}>
                    {trn.title}
                  </option>
                ))}
              </select>
              <select
                value={resRoomId}
                onChange={(e) => setResRoomId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                <option value="">Select room (optional)</option>
                {rooms
                  .filter((r) => r.tournamentId === resTournamentId)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.roomName}
                    </option>
                  ))}
              </select>
              <input
                required
                placeholder="Match Title (e.g. Match 1 — Bermuda)"
                value={resMatchTitle}
                onChange={(e) => setResMatchTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Winner Name"
                  value={resWinnerName}
                  onChange={(e) => setResWinnerName(e.target.value)}
                  className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
                />
                <input
                  required
                  placeholder="Winner IGN"
                  value={resWinnerIgn}
                  onChange={(e) => setResWinnerIgn(e.target.value)}
                  className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Kills"
                  value={resKills}
                  onChange={(e) => setResKills(Number(e.target.value))}
                  className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono"
                />
                <input
                  type="number"
                  min={0}
                  max={500}
                  placeholder="Points"
                  value={resPoints}
                  onChange={(e) => setResPoints(Number(e.target.value))}
                  className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono"
                />
              </div>
              <input
                placeholder="Brief summary"
                value={resSummary}
                onChange={(e) => setResSummary(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-semibold text-white arena-gradient-btn rounded-lg cursor-pointer"
              >
                Publish Result
              </button>
            </form>

            {results.map((r) => (
              <div
                key={r.id}
                className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-4 flex justify-between items-center gap-3"
              >
                <div className="text-sm">
                  <div className="text-white font-medium">{r.matchTitle}</div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums">
                    {r.winnerIgn} · {r.kills} kills · {r.totalPoints} pts
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await removeMatchResult(r.id);
                    await onRefreshPublic();
                    onNotify('info', 'Result deleted.');
                  }}
                  className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <form
              onSubmit={handleSaveLeaderboard}
              className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-6 space-y-3"
            >
              <h3 className="text-base font-semibold text-white">Add Leaderboard Standing</h3>
              <select
                required
                value={lbTournamentId}
                onChange={(e) => setLbTournamentId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                <option value="">Select tournament</option>
                {tournaments.map((trn) => (
                  <option key={trn.id} value={trn.id}>
                    {trn.title}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Player Name"
                  value={lbPlayerName}
                  onChange={(e) => setLbPlayerName(e.target.value)}
                  className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
                />
                <input
                  required
                  placeholder="In-Game Name"
                  value={lbIgn}
                  onChange={(e) => setLbIgn(e.target.value)}
                  className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
                />
              </div>
              <input
                placeholder="Team Name"
                value={lbTeam}
                onChange={(e) => setLbTeam(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              />
              <div className="grid grid-cols-4 gap-2">
                <input
                  type="number"
                  min={0}
                  value={lbMatches}
                  onChange={(e) => setLbMatches(Number(e.target.value))}
                  placeholder="MP"
                  className="px-2 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={lbWins}
                  onChange={(e) => setLbWins(Number(e.target.value))}
                  placeholder="W"
                  className="px-2 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={lbKills}
                  onChange={(e) => setLbKills(Number(e.target.value))}
                  placeholder="K"
                  className="px-2 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={lbPoints}
                  onChange={(e) => setLbPoints(Number(e.target.value))}
                  placeholder="Pts"
                  className="px-2 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-semibold text-white arena-gradient-btn rounded-lg cursor-pointer"
              >
                Save Standing
              </button>
            </form>

            {leaderboards.map((entry) => (
              <div
                key={entry.id}
                className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-4 flex justify-between items-center gap-3"
              >
                <div className="text-sm">
                  <div className="text-white font-medium">{entry.inGameName}</div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums">
                    {entry.wins}W · {entry.kills}K · {entry.points} pts
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await removeLeaderboardEntry(entry.id);
                    await onRefreshPublic();
                    onNotify('info', 'Standing removed.');
                  }}
                  className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ANNOUNCEMENTS */}
      {tab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveAnnouncement}
            className="lg:col-span-5 bg-[#0F1629] border border-slate-800/80 rounded-xl p-6 space-y-3"
          >
            <h3 className="text-base font-semibold text-white">Post Announcement</h3>
            <input
              required
              placeholder="Title (English) *"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <input
              placeholder="Title (Bengali)"
              value={annTitleBn}
              onChange={(e) => setAnnTitleBn(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <textarea
              required
              rows={3}
              placeholder="Message (English) *"
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <textarea
              rows={2}
              placeholder="Message (Bengali)"
              value={annBodyBn}
              onChange={(e) => setAnnBodyBn(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={annCategory}
                onChange={(e) => setAnnCategory(e.target.value as AnnouncementCategory)}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                {ANN_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={annTournamentId}
                onChange={(e) => setAnnTournamentId(e.target.value)}
                className="px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white"
              >
                <option value="">Global notice</option>
                {tournaments.map((trn) => (
                  <option key={trn.id} value={trn.id}>
                    {trn.title}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={annPinned}
                onChange={(e) => setAnnPinned(e.target.checked)}
              />
              Pin announcement at top
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 text-sm font-semibold text-white arena-gradient-btn rounded-lg cursor-pointer"
            >
              Publish Announcement
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-4 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-slate-400">
                    {a.category}
                    {a.pinned ? ' · Pinned' : ''}
                  </div>
                  <div className="text-sm font-semibold text-white mt-0.5">{a.title}</div>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{a.body}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await removeAnnouncement(a.id);
                    await onRefreshPublic();
                    onNotify('info', 'Announcement deleted.');
                  }}
                  className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
