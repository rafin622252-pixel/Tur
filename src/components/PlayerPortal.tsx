import { useEffect, useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  Language,
  Registration,
  Room,
  RoomCredential,
  RoomPlayer,
  UserProfile,
} from '../types';
import { getCopy } from '../i18n';
import { fetchAssignedRoomCredential, saveUserProfile } from '../services/firestore';

interface Props {
  language: Language;
  user: User | null;
  profile: UserProfile | null;
  registrations: Registration[];
  assignments: RoomPlayer[];
  rooms: Room[];
  onSignIn: () => void;
  onProfileSaved: (profile: UserProfile) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function PlayerPortal({
  language,
  user,
  profile,
  registrations,
  assignments,
  rooms,
  onSignIn,
  onProfileSaved,
  onNotify,
}: Props) {
  const t = getCopy(language);
  const [displayName, setDisplayName] = useState('');
  const [inGameName, setInGameName] = useState('');
  const [freeFireUid, setFreeFireUid] = useState('');
  const [teamName, setTeamName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const [revealedCreds, setRevealedCreds] = useState<Record<string, RoomCredential | null>>({});
  const [loadingRoomId, setLoadingRoomId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setInGameName(profile?.inGameName || '');
    setFreeFireUid(profile?.freeFireUid || '');
    setTeamName(profile?.teamName || '');
    setPhone(profile?.phone || '');
  }, [profile, user]);

  if (!user) {
    return (
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        <div className="max-w-lg mx-auto bg-[#0F1629] border border-slate-800/80 rounded-xl p-8 text-center">
          <Lock className="w-8 h-8 text-blue-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">{t.auth.requireAuthTitle}</h2>
          <p className="text-sm text-slate-400 leading-relaxed mb-6">{t.auth.requireAuthDesc}</p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-2.5 text-sm font-semibold text-white arena-gradient-btn rounded-lg cursor-pointer"
          >
            {t.auth.continueGoogle}
          </button>
        </div>
      </section>
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.email) return;
    setSaving(true);
    try {
      const saved = await saveUserProfile(user.uid, user.email, profile, {
        displayName,
        inGameName,
        freeFireUid,
        teamName,
        phone,
        language,
      });
      onProfileSaved(saved);
      onNotify(
        'success',
        language === 'bn' ? 'প্লেয়ার প্রোফাইল সেভ হয়েছে।' : 'Player profile saved securely.',
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleReveal(roomId: string) {
    if (revealedCreds[roomId]) {
      setRevealedCreds((prev) => ({ ...prev, [roomId]: null }));
      return;
    }
    setLoadingRoomId(roomId);
    try {
      const cred = await fetchAssignedRoomCredential(roomId);
      if (!cred) {
        onNotify('info', 'Admin has not added the Game Room ID and password yet.');
      } else {
        setRevealedCreds((prev) => ({ ...prev, [roomId]: cred }));
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to access room credentials.');
    } finally {
      setLoadingRoomId(null);
    }
  }

  async function copyValue(key: string, val: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      onNotify('error', 'Clipboard copy failed.');
    }
  }

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16">
      <div className="mb-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {t.myRooms.heading}
        </h2>
        <p className="text-sm text-slate-400 mt-1">{t.myRooms.subheading}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Profile Column */}
        <div className="lg:col-span-4 bg-[#0F1629] border border-slate-800/80 rounded-xl p-6">
          <h3 className="text-base font-semibold text-white mb-1">{t.myRooms.profileTitle}</h3>
          <p className="text-xs text-slate-400 mb-5 truncate">{user.email}</p>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">
                {t.myRooms.displayName} *
              </label>
              <input
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">{t.myRooms.ign} *</label>
              <input
                required
                minLength={2}
                maxLength={40}
                value={inGameName}
                onChange={(e) => setInGameName(e.target.value)}
                placeholder="e.g. BDxTIGER"
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">{t.myRooms.ffUid} *</label>
              <input
                required
                inputMode="numeric"
                minLength={5}
                maxLength={20}
                value={freeFireUid}
                onChange={(e) => setFreeFireUid(e.target.value.replace(/\D/g, ''))}
                placeholder="1098765432"
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono tabular-nums focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">{t.myRooms.teamName}</label>
              <input
                maxLength={60}
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">{t.myRooms.phone}</label>
              <input
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1XXX-XXXXXX"
                className="w-full px-3 py-2 text-sm bg-[#070A12] border border-slate-700/70 rounded-lg text-white font-mono tabular-nums focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white arena-gradient-btn rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {saving ? t.common.loading : t.myRooms.saveProfile}
            </button>
          </form>
        </div>

        {/* Registrations & Private Room Credentials */}
        <div className="lg:col-span-8 space-y-4">
          <h3 className="text-base font-semibold text-white">{t.myRooms.registrationsTitle}</h3>

          {registrations.length === 0 ? (
            <div className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-10 text-center text-sm text-slate-400">
              {t.myRooms.noRegs}
            </div>
          ) : (
            registrations.map((reg) => {
              const room = rooms.find((r) => r.id === reg.assignedRoomId);
              const assignment = assignments.find(
                (a) => a.roomId === reg.assignedRoomId && a.status === 'assigned',
              );
              const creds = reg.assignedRoomId ? revealedCreds[reg.assignedRoomId] : null;
              const statusColor =
                reg.status === 'approved'
                  ? 'text-emerald-400'
                  : reg.status === 'rejected'
                    ? 'text-rose-400'
                    : 'text-amber-400';

              return (
                <article
                  key={reg.id}
                  className="bg-[#0F1629] border border-slate-800/80 rounded-xl p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-800/80">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
                        <span className={`font-medium capitalize ${statusColor}`}>
                          {reg.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">UID {reg.freeFireUid}</span>
                        <span aria-hidden="true">·</span>
                        <span>{reg.inGameName}</span>
                      </div>
                      <h4 className="text-lg font-semibold text-white">{reg.tournamentTitle}</h4>
                    </div>

                    {reg.assignedRoomName && (
                      <div className="text-right text-xs">
                        <div className="text-slate-400">{reg.assignedRoomName}</div>
                        {assignment && (
                          <div className="text-blue-300 font-mono tabular-nums mt-0.5">
                            {t.myRooms.slot} #{assignment.slotNumber}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {reg.squadMembers && reg.squadMembers.length > 1 && (
                    <div className="mt-4 pt-3 border-t border-slate-800/60">
                      <div className="text-xs text-slate-400 mb-2">
                        {language === 'bn' ? 'স্কোয়াড সদস্য' : 'Squad Roster'} · {reg.teamName || 'Squad'} ({reg.squadMembers.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {reg.squadMembers.map((member, idx) => (
                          <div
                            key={`${reg.id}-m-${idx}`}
                            className="bg-[#070A12] border border-slate-800/80 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="text-white font-medium truncate">
                                {idx + 1}. {member.inGameName}
                                {idx === 0 ? ' (C)' : ''}
                              </div>
                              <div className="text-slate-400 truncate">{member.name}</div>
                            </div>
                            <span className="text-slate-300 font-mono tabular-nums shrink-0">
                              {member.freeFireUid}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {reg.adminNote && (
                    <p className="text-xs text-slate-300 mt-3">
                      <span className="text-slate-500">Admin note: </span>
                      {reg.adminNote}
                    </p>
                  )}

                  {reg.status === 'pending' && (
                    <p className="text-sm text-amber-300/90 mt-4">{t.myRooms.awaitingApproval}</p>
                  )}

                  {reg.status === 'rejected' && (
                    <p className="text-sm text-rose-300/90 mt-4">{t.myRooms.rejectedMsg}</p>
                  )}

                  {reg.status === 'approved' && !reg.assignedRoomId && (
                    <p className="text-sm text-blue-300/90 mt-4">{t.myRooms.awaitingRoom}</p>
                  )}

                  {reg.status === 'approved' && room && (
                    <div className="mt-4 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
                        <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                          <span>{room.map}</span>
                          <span aria-hidden="true">·</span>
                          <span>{room.gameMode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{room.matchDateTime}</span>
                        </div>
                        <span className={room.isPublished ? 'text-emerald-400' : 'text-slate-400'}>
                          {room.isPublished ? 'Credentials Published' : 'Locked by Admin'}
                        </span>
                      </div>

                      {room.isPublished ? (
                        <div className="space-y-3">
                          <button
                            type="button"
                            onClick={() => handleReveal(room.id)}
                            disabled={loadingRoomId === room.id}
                            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white arena-gradient-btn rounded-lg disabled:opacity-50 cursor-pointer"
                          >
                            {creds ? (
                              <>
                                <EyeOff className="w-4 h-4" />
                                {t.myRooms.hideCreds}
                              </>
                            ) : (
                              <>
                                <Eye className="w-4 h-4" />
                                {loadingRoomId === room.id
                                  ? t.common.loading
                                  : t.myRooms.revealCreds}
                              </>
                            )}
                          </button>

                          {creds && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#070A12] border border-blue-500/30 rounded-lg p-4">
                              <div className="flex items-center justify-between gap-2">
                                <div>
                                  <div className="text-xs text-slate-400 flex items-center gap-1.5">
                                    <KeyRound className="w-3.5 h-3.5 text-blue-400" />
                                    {t.myRooms.roomId}
                                  </div>
                                  <div className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                                    {creds.gameRoomId}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => copyValue(`${room.id}-id`, creds.gameRoomId)}
                                  className="px-2.5 py-1.5 text-xs text-slate-200 bg-[#151D35] hover:bg-[#1E2947] rounded-md inline-flex items-center gap-1 cursor-pointer"
                                >
                                  {copiedKey === `${room.id}-id` ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  {copiedKey === `${room.id}-id` ? t.myRooms.copied : t.myRooms.copy}
                                </button>
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <div>
                                  <div className="text-xs text-slate-400">{t.myRooms.roomPass}</div>
                                  <div className="text-lg font-bold text-violet-300 font-mono tabular-nums mt-0.5">
                                    {creds.gameRoomPassword}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => copyValue(`${room.id}-pw`, creds.gameRoomPassword)}
                                  className="px-2.5 py-1.5 text-xs text-slate-200 bg-[#151D35] hover:bg-[#1E2947] rounded-md inline-flex items-center gap-1 cursor-pointer"
                                >
                                  {copiedKey === `${room.id}-pw` ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  {copiedKey === `${room.id}-pw` ? t.myRooms.copied : t.myRooms.copy}
                                </button>
                              </div>

                              {(creds.serverRegion || creds.notes) && (
                                <div className="sm:col-span-2 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                                  {creds.serverRegion && (
                                    <span>
                                      {t.myRooms.serverRegion}: {creds.serverRegion}
                                    </span>
                                  )}
                                  {creds.serverRegion && creds.notes && (
                                    <span className="mx-2">·</span>
                                  )}
                                  {creds.notes && <span>{creds.notes}</span>}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-400">{t.myRooms.credsHidden}</p>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
