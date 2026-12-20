import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  VALIDATION_LIMITS,
  type Announcement,
  type AnnouncementCategory,
  type BannerKey,
  type GameMode,
  type LeaderboardEntry,
  type MapName,
  type MatchResult,
  type Registration,
  type RegistrationStatus,
  type Room,
  type RoomCredential,
  type RoomPlayer,
  type RoomStatus,
  type SquadMember,
  type Tournament,
  type TournamentStatus,
  type UserProfile,
} from '../types';

export function makeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'doc';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`;
}

function clamp(value: string, max: number): string {
  return value.trim().slice(0, max);
}

// ------------------------------------------------------------------
// Admin Check
// ------------------------------------------------------------------
export async function checkIsAdminUser(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email?.toLowerCase() === 'rafin.622252@gmail.com') return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------
// Users
// ------------------------------------------------------------------
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function saveUserProfile(
  uid: string,
  email: string,
  existing: UserProfile | null,
  input: {
    displayName: string;
    inGameName: string;
    freeFireUid: string;
    teamName: string;
    phone: string;
    language: 'en' | 'bn';
  },
): Promise<UserProfile> {
  const displayName = clamp(input.displayName, VALIDATION_LIMITS.displayName.max);
  const inGameName = clamp(input.inGameName, VALIDATION_LIMITS.inGameName.max);
  const freeFireUid = input.freeFireUid.replace(/\D/g, '').slice(0, VALIDATION_LIMITS.freeFireUid.max);
  const teamName = clamp(input.teamName, VALIDATION_LIMITS.teamName.max);
  const phone = clamp(input.phone, VALIDATION_LIMITS.phone.max);

  if (!displayName) throw new Error('Full name is required.');
  if (inGameName.length < VALIDATION_LIMITS.inGameName.min) {
    throw new Error('In-Game Name must be at least 2 characters.');
  }
  if (freeFireUid.length < VALIDATION_LIMITS.freeFireUid.min) {
    throw new Error('Free Fire MAX UID must contain 5 to 20 digits.');
  }

  const ref = doc(db, 'users', uid);
  try {
    if (!existing) {
      await setDoc(ref, {
        uid,
        displayName,
        email: clamp(email, 120),
        inGameName,
        freeFireUid,
        teamName,
        phone,
        language: input.language,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        inGameName,
        freeFireUid,
        teamName,
        phone,
        language: input.language,
        updatedAt: serverTimestamp(),
      });
    }
    const fresh = await getDoc(ref);
    return fresh.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, existing ? OperationType.UPDATE : OperationType.CREATE, `users/${uid}`);
  }
}

// ------------------------------------------------------------------
// Public Catalog Reads
// ------------------------------------------------------------------
export async function fetchTournaments(): Promise<Tournament[]> {
  try {
    const q = query(collection(db, 'tournaments'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Tournament);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'tournaments');
  }
}

export async function fetchRooms(): Promise<Room[]> {
  try {
    const q = query(collection(db, 'rooms'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Room);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rooms');
  }
}

export async function fetchResults(): Promise<MatchResult[]> {
  try {
    const q = query(collection(db, 'results'), orderBy('publishedAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MatchResult);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'results');
  }
}

export async function fetchLeaderboards(): Promise<LeaderboardEntry[]> {
  try {
    const q = query(collection(db, 'leaderboards'), orderBy('points', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as LeaderboardEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'leaderboards');
  }
}

export async function fetchAnnouncements(): Promise<Announcement[]> {
  try {
    const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Announcement);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  }
}

// ------------------------------------------------------------------
// Player-Scoped Reads
// ------------------------------------------------------------------
export async function fetchPlayerRegistrations(uid: string): Promise<Registration[]> {
  try {
    const q = query(
      collection(db, 'registrations'),
      where('userId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Registration);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'registrations');
  }
}

export async function fetchPlayerRoomAssignments(uid: string): Promise<RoomPlayer[]> {
  try {
    const q = query(
      collection(db, 'roomPlayers'),
      where('userId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RoomPlayer);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'roomPlayers');
  }
}

export async function fetchAssignedRoomCredential(roomId: string): Promise<RoomCredential | null> {
  try {
    const snap = await getDoc(doc(db, 'roomCredentials', roomId));
    return snap.exists() ? (snap.data() as RoomCredential) : null;
  } catch (error) {
    // Throw a friendly message instead of crashing ErrorBoundary for expected denied peeks
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      throw new Error('Room credentials are locked until the admin publishes them and confirms your room slot.');
    }
    handleFirestoreError(error, OperationType.GET, `roomCredentials/${roomId}`);
  }
}

// ------------------------------------------------------------------
// Player Mutations
// ------------------------------------------------------------------
export async function createRegistration(
  tournament: Tournament,
  userId: string,
  input: {
    playerName: string;
    inGameName: string;
    freeFireUid: string;
    teamName: string;
    contactNote: string;
    squadMembers?: SquadMember[];
  },
): Promise<Registration> {
  const id = `${tournament.id}_${userId}`;
  const teamName = clamp(input.teamName, VALIDATION_LIMITS.teamName.max);
  const contactNote = clamp(input.contactNote, 120);

  let normalizedMembers: SquadMember[] = [];
  if (input.squadMembers && input.squadMembers.length > 0) {
    if (input.squadMembers.length > 4) {
      throw new Error('A squad can contain at most 4 players.');
    }
    const seenUids = new Set<string>();
    normalizedMembers = input.squadMembers.map((member, index) => {
      const name = clamp(member.name, VALIDATION_LIMITS.displayName.max);
      const ign = clamp(member.inGameName, VALIDATION_LIMITS.inGameName.max);
      const ffUid = member.freeFireUid.replace(/\D/g, '').slice(0, VALIDATION_LIMITS.freeFireUid.max);
      if (!name) throw new Error(`Player ${index + 1} full name is required.`);
      if (ign.length < 2) throw new Error(`Player ${index + 1} In-Game Name must be at least 2 characters.`);
      if (ffUid.length < 5) throw new Error(`Player ${index + 1} Free Fire MAX UID must be 5 to 20 digits.`);
      if (seenUids.has(ffUid)) throw new Error(`Duplicate Free Fire UID detected for Player ${index + 1}.`);
      seenUids.add(ffUid);
      return { name, inGameName: ign, freeFireUid: ffUid };
    });
  }

  const playerName = normalizedMembers[0]?.name ?? clamp(input.playerName, VALIDATION_LIMITS.displayName.max);
  const inGameName = normalizedMembers[0]?.inGameName ?? clamp(input.inGameName, VALIDATION_LIMITS.inGameName.max);
  const freeFireUid =
    normalizedMembers[0]?.freeFireUid ??
    input.freeFireUid.replace(/\D/g, '').slice(0, VALIDATION_LIMITS.freeFireUid.max);

  if (!playerName) throw new Error('Player name is required.');
  if (inGameName.length < 2) throw new Error('In-Game Name must be at least 2 characters.');
  if (freeFireUid.length < 5) throw new Error('Enter a valid numeric Free Fire MAX UID.');
  if (normalizedMembers.length > 1 && !teamName) {
    throw new Error('Squad / Team Name is required for 4-player registration.');
  }

  const payload: Record<string, unknown> = {
    id,
    tournamentId: tournament.id,
    tournamentTitle: clamp(tournament.title, 120),
    userId,
    playerName,
    inGameName,
    freeFireUid,
    teamName,
    contactNote,
    status: 'pending',
    assignedRoomId: '',
    assignedRoomName: '',
    adminNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (normalizedMembers.length > 0) {
    payload.squadMembers = normalizedMembers;
  }

  try {
    const ref = doc(db, 'registrations', id);
    await setDoc(ref, payload);
    const fresh = await getDoc(ref);
    return fresh.data() as Registration;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `registrations/${id}`);
  }
}

// ------------------------------------------------------------------
// Admin Reads
// ------------------------------------------------------------------
export async function fetchAllRegistrations(): Promise<Registration[]> {
  try {
    const q = query(collection(db, 'registrations'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Registration);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'registrations');
  }
}

export async function fetchAllRoomPlayers(): Promise<RoomPlayer[]> {
  try {
    const q = query(collection(db, 'roomPlayers'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RoomPlayer);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'roomPlayers');
  }
}

export async function fetchAllRoomCredentials(): Promise<RoomCredential[]> {
  try {
    const q = query(collection(db, 'roomCredentials'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RoomCredential);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'roomCredentials');
  }
}

// ------------------------------------------------------------------
// Admin Tournament Mutations
// ------------------------------------------------------------------
export async function saveTournament(
  adminUid: string,
  input: {
    id?: string;
    title: string;
    titleBn: string;
    description: string;
    descriptionBn: string;
    gameMode: GameMode;
    map: MapName;
    prizePool: string;
    entryFee: string;
    maxPlayers: number;
    matchDate: string;
    status: TournamentStatus;
    rules: string;
    bannerKey: BannerKey;
  },
): Promise<string> {
  const id = input.id || makeId('trn');
  const title = clamp(input.title, VALIDATION_LIMITS.title.max);
  if (title.length < 3) throw new Error('Tournament title must be at least 3 characters.');

  const payload = {
    id,
    title,
    titleBn: clamp(input.titleBn, 120),
    description: clamp(input.description, 1000),
    descriptionBn: clamp(input.descriptionBn, 1000),
    gameMode: input.gameMode,
    map: input.map,
    prizePool: clamp(input.prizePool || 'TBD', 60),
    entryFee: clamp(input.entryFee || 'Free', 40),
    maxPlayers: Math.min(2000, Math.max(2, Math.round(Number(input.maxPlayers) || 48))),
    matchDate: clamp(input.matchDate || 'TBA', 60),
    status: input.status,
    rules: clamp(input.rules, 2000),
    bannerKey: input.bannerKey,
  };

  try {
    const ref = doc(db, 'tournaments', id);
    if (input.id) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, `tournaments/${id}`);
  }
}

export async function removeTournament(tournamentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tournaments', tournamentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tournaments/${tournamentId}`);
  }
}

// ------------------------------------------------------------------
// Admin Room & Credential Vault Mutations
// ------------------------------------------------------------------
export async function saveRoomWithCredentials(input: {
  id?: string;
  tournamentId: string;
  roomName: string;
  capacity: number;
  assignedCount?: number;
  gameMode: GameMode;
  map: MapName;
  matchDateTime: string;
  roomStatus: RoomStatus;
  isPublished: boolean;
  gameRoomId: string;
  gameRoomPassword: string;
  serverRegion: string;
  notes: string;
}): Promise<string> {
  const id = input.id || makeId('room');
  const roomName = clamp(input.roomName, VALIDATION_LIMITS.roomName.max);
  if (roomName.length < 2) throw new Error('Room name must be at least 2 characters.');

  const gameRoomId = clamp(input.gameRoomId, VALIDATION_LIMITS.roomCred.max);
  const gameRoomPassword = clamp(input.gameRoomPassword, VALIDATION_LIMITS.roomCred.max);

  const batch = writeBatch(db);
  const roomRef = doc(db, 'rooms', id);

  const roomBase = {
    id,
    tournamentId: input.tournamentId,
    roomName,
    capacity: Math.min(100, Math.max(1, Math.round(Number(input.capacity) || 48))),
    assignedCount: Math.min(100, Math.max(0, Math.round(Number(input.assignedCount) || 0))),
    gameMode: input.gameMode,
    map: input.map,
    matchDateTime: clamp(input.matchDateTime || 'TBA', 60),
    roomStatus: input.roomStatus,
    isPublished: Boolean(input.isPublished),
  };

  if (input.id) {
    batch.update(roomRef, { ...roomBase, updatedAt: serverTimestamp() });
  } else {
    batch.set(roomRef, {
      ...roomBase,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (gameRoomId && gameRoomPassword) {
    const credRef = doc(db, 'roomCredentials', id);
    batch.set(credRef, {
      roomId: id,
      tournamentId: input.tournamentId,
      gameRoomId,
      gameRoomPassword,
      serverRegion: clamp(input.serverRegion || 'Bangladesh (SG)', 40),
      notes: clamp(input.notes, 300),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${id}`);
  }
}

export async function toggleRoomPublishStatus(room: Room, isPublished: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'rooms', room.id), {
      isPublished,
      roomStatus: isPublished && room.roomStatus === 'scheduled' ? 'lobby_open' : room.roomStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${room.id}`);
  }
}

export async function removeRoom(roomId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'rooms', roomId));
  batch.delete(doc(db, 'roomCredentials', roomId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}`);
  }
}

// ------------------------------------------------------------------
// Admin Registration Approval & Atomic Room Assignment / Transfer
// ------------------------------------------------------------------
export async function updateRegistrationStatus(
  reg: Registration,
  status: RegistrationStatus,
  adminNote: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'registrations', reg.id), {
      status,
      adminNote: clamp(adminNote, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `registrations/${reg.id}`);
  }
}

export async function assignOrTransferPlayerRoom(
  reg: Registration,
  targetRoom: Room,
  rooms: Room[],
  existingAssignments: RoomPlayer[],
): Promise<void> {
  if (reg.status !== 'approved') {
    throw new Error('Approve the registration before assigning a room.');
  }
  if (targetRoom.tournamentId !== reg.tournamentId) {
    throw new Error('Target room must belong to the same tournament.');
  }
  if (targetRoom.assignedCount >= targetRoom.capacity && reg.assignedRoomId !== targetRoom.id) {
    throw new Error('Target room is at full capacity.');
  }

  const batch = writeBatch(db);
  const sourceRoomId = reg.assignedRoomId;

  // Remove old assignment if moving rooms so old credential access is immediately revoked
  if (sourceRoomId && sourceRoomId !== targetRoom.id) {
    const oldAssignmentId = `${sourceRoomId}_${reg.userId}`;
    const hasOld = existingAssignments.some((a) => a.id === oldAssignmentId);
    if (hasOld) {
      batch.delete(doc(db, 'roomPlayers', oldAssignmentId));
    }
    const sourceRoom = rooms.find((r) => r.id === sourceRoomId);
    if (sourceRoom) {
      batch.update(doc(db, 'rooms', sourceRoomId), {
        assignedCount: Math.max(0, sourceRoom.assignedCount - 1),
        updatedAt: serverTimestamp(),
      });
    }
  }

  const newAssignmentId = `${targetRoom.id}_${reg.userId}`;
  const isAlreadyInTarget = existingAssignments.some(
    (a) => a.id === newAssignmentId && a.status === 'assigned',
  );
  const nextCount = isAlreadyInTarget
    ? targetRoom.assignedCount
    : Math.min(targetRoom.capacity, targetRoom.assignedCount + 1);

  const existingInTarget = existingAssignments.find((a) => a.id === newAssignmentId);
  const slotNumber = existingInTarget?.slotNumber ?? nextCount;

  batch.set(doc(db, 'roomPlayers', newAssignmentId), {
    id: newAssignmentId,
    roomId: targetRoom.id,
    tournamentId: reg.tournamentId,
    userId: reg.userId,
    registrationId: reg.id,
    playerName: reg.playerName,
    inGameName: reg.inGameName,
    freeFireUid: reg.freeFireUid,
    teamName: reg.teamName,
    slotNumber: Math.max(1, Math.min(100, slotNumber)),
    status: 'assigned',
    assignedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (!isAlreadyInTarget) {
    batch.update(doc(db, 'rooms', targetRoom.id), {
      assignedCount: nextCount,
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(doc(db, 'registrations', reg.id), {
    assignedRoomId: targetRoom.id,
    assignedRoomName: targetRoom.roomName,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `roomPlayers/${newAssignmentId}`);
  }
}

export async function removePlayerFromRoom(reg: Registration, rooms: Room[]): Promise<void> {
  if (!reg.assignedRoomId) return;
  const batch = writeBatch(db);
  const oldAssignmentId = `${reg.assignedRoomId}_${reg.userId}`;
  batch.delete(doc(db, 'roomPlayers', oldAssignmentId));

  const room = rooms.find((r) => r.id === reg.assignedRoomId);
  if (room) {
    batch.update(doc(db, 'rooms', room.id), {
      assignedCount: Math.max(0, room.assignedCount - 1),
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(doc(db, 'registrations', reg.id), {
    assignedRoomId: '',
    assignedRoomName: '',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `roomPlayers/${oldAssignmentId}`);
  }
}

// ------------------------------------------------------------------
// Results, Leaderboards & Announcements
// ------------------------------------------------------------------
export async function saveMatchResult(input: {
  id?: string;
  tournamentId: string;
  roomId: string;
  roomName: string;
  matchTitle: string;
  winnerName: string;
  winnerIgn: string;
  kills: number;
  totalPoints: number;
  summary: string;
}): Promise<string> {
  const id = input.id || makeId('res');
  const data = {
    id,
    tournamentId: input.tournamentId,
    roomId: input.roomId || '',
    roomName: clamp(input.roomName || 'Lobby', 80),
    matchTitle: clamp(input.matchTitle, 100),
    winnerName: clamp(input.winnerName, 80),
    winnerIgn: clamp(input.winnerIgn, 40),
    kills: Math.min(100, Math.max(0, Math.round(Number(input.kills) || 0))),
    totalPoints: Math.min(500, Math.max(0, Math.round(Number(input.totalPoints) || 0))),
    summary: clamp(input.summary, 500),
  };

  try {
    if (input.id) {
      await updateDoc(doc(db, 'results', id), { ...data, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'results', id), {
        ...data,
        publishedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `results/${id}`);
  }
}

export async function removeMatchResult(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'results', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `results/${id}`);
  }
}

export async function saveLeaderboardEntry(input: {
  id?: string;
  tournamentId: string;
  playerName: string;
  inGameName: string;
  teamName: string;
  matchesPlayed: number;
  wins: number;
  kills: number;
  points: number;
}): Promise<string> {
  const id = input.id || makeId('lb');
  const data = {
    id,
    tournamentId: input.tournamentId,
    playerName: clamp(input.playerName, 80),
    inGameName: clamp(input.inGameName, 40),
    teamName: clamp(input.teamName, 60),
    matchesPlayed: Math.min(100, Math.max(0, Math.round(Number(input.matchesPlayed) || 0))),
    wins: Math.min(100, Math.max(0, Math.round(Number(input.wins) || 0))),
    kills: Math.min(1000, Math.max(0, Math.round(Number(input.kills) || 0))),
    points: Math.min(5000, Math.max(0, Math.round(Number(input.points) || 0))),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'leaderboards', id), data);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `leaderboards/${id}`);
  }
}

export async function removeLeaderboardEntry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'leaderboards', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `leaderboards/${id}`);
  }
}

export async function saveAnnouncement(input: {
  id?: string;
  title: string;
  titleBn: string;
  body: string;
  bodyBn: string;
  category: AnnouncementCategory;
  tournamentId: string;
  pinned: boolean;
}): Promise<string> {
  const id = input.id || makeId('ann');
  const data = {
    id,
    title: clamp(input.title, VALIDATION_LIMITS.announcementTitle.max),
    titleBn: clamp(input.titleBn, VALIDATION_LIMITS.announcementTitle.max),
    body: clamp(input.body, VALIDATION_LIMITS.announcementBody.max),
    bodyBn: clamp(input.bodyBn, VALIDATION_LIMITS.announcementBody.max),
    category: input.category,
    tournamentId: input.tournamentId || '',
    pinned: Boolean(input.pinned),
  };

  try {
    if (input.id) {
      await updateDoc(doc(db, 'announcements', id), { ...data, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'announcements', id), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `announcements/${id}`);
  }
}

export async function removeAnnouncement(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `announcements/${id}`);
  }
}

// ------------------------------------------------------------------
// Explicit Admin Starter Event Seeder (<= 10 docs, never called on mount!)
// ------------------------------------------------------------------
export async function seedStarterTournamentData(adminUid: string): Promise<void> {
  const batch = writeBatch(db);

  batch.set(doc(db, 'tournaments', 'dhaka_squad_s1'), {
    id: 'dhaka_squad_s1',
    title: 'Dhaka Clash Masters — Season 1',
    titleBn: 'ঢাকা ক্ল্যাশ মাস্টার্স — সিজন ১',
    description: 'Premier Free Fire MAX Bermuda squad championship with multi-room qualifiers and verified custom lobbies.',
    descriptionBn: 'একাধিক কোয়ালিফায়ার রুম ও ভেরিফাইড কাস্টম লবিসহ প্রিমিয়ার ফ্রি ফায়ার ম্যাক্স বারমুডা স্কোয়াড চ্যাম্পিয়নশিপ।',
    gameMode: 'Squad',
    map: 'Bermuda',
    prizePool: '৳50,000',
    entryFee: 'Free',
    maxPlayers: 144,
    matchDate: 'Dec 22, 2026 · 8:00 PM BST',
    status: 'open',
    rules: 'No emulators or third-party panels. All players must match registered numeric UID before lobby lock.',
    bannerKey: 'bermuda',
    createdBy: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'tournaments', 'ctg_solo_rush'), {
    id: 'ctg_solo_rush',
    title: 'Chattogram Solo Rush Open',
    titleBn: 'চট্টগ্রাম সলো রাশ ওপেন',
    description: 'Fast-paced Purgatory solo qualifier series awarding points for Booyah finishes and eliminations.',
    descriptionBn: 'বুইয়াহ ও এলিমিনেশন পয়েন্টসহ দ্রুতগতির পারগেটরি সলো কোয়ালিফায়ার সিরিজ।',
    gameMode: 'Solo',
    map: 'Purgatory',
    prizePool: '৳20,000',
    entryFee: 'Free',
    maxPlayers: 96,
    matchDate: 'Dec 24, 2026 · 9:00 PM BST',
    status: 'open',
    rules: 'Screenshot match scoreboard immediately after finish. Teaming in Solo results in disqualification.',
    bannerKey: 'purgatory',
    createdBy: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'tournaments', 'kalahari_duo_cup'), {
    id: 'kalahari_duo_cup',
    title: 'Kalahari Nightfall Duo Cup',
    titleBn: 'কালাহারি নাইটফল ডুও কাপ',
    description: 'High-pressure tactical Duo matches under night desert conditions with dedicated room stewards.',
    descriptionBn: 'ডেডিকেটেড রুম স্টুয়ার্ডসহ ট্যাকটিক্যাল ডুও ম্যাচ।',
    gameMode: 'Duo',
    map: 'Kalahari',
    prizePool: '৳30,000',
    entryFee: 'Free',
    maxPlayers: 96,
    matchDate: 'Dec 26, 2026 · 8:30 PM BST',
    status: 'ongoing',
    rules: 'Check in 15 minutes prior to match start. Credentials unlock exclusively for assigned players.',
    bannerKey: 'kalahari',
    createdBy: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'rooms', 'dhaka_room_a'), {
    id: 'dhaka_room_a',
    tournamentId: 'dhaka_squad_s1',
    roomName: 'Group A — Bermuda',
    capacity: 48,
    assignedCount: 0,
    gameMode: 'Squad',
    map: 'Bermuda',
    matchDateTime: 'Dec 22, 2026 · 8:00 PM BST',
    roomStatus: 'scheduled',
    isPublished: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'rooms', 'dhaka_room_b'), {
    id: 'dhaka_room_b',
    tournamentId: 'dhaka_squad_s1',
    roomName: 'Group B — Bermuda',
    capacity: 48,
    assignedCount: 0,
    gameMode: 'Squad',
    map: 'Bermuda',
    matchDateTime: 'Dec 22, 2026 · 9:00 PM BST',
    roomStatus: 'scheduled',
    isPublished: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'roomCredentials', 'dhaka_room_a'), {
    roomId: 'dhaka_room_a',
    tournamentId: 'dhaka_squad_s1',
    gameRoomId: '48291034',
    gameRoomPassword: 'BT-A-904',
    serverRegion: 'Bangladesh (SG)',
    notes: 'Join 10 minutes before match lock.',
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'roomCredentials', 'dhaka_room_b'), {
    roomId: 'dhaka_room_b',
    tournamentId: 'dhaka_squad_s1',
    gameRoomId: '48291088',
    gameRoomPassword: 'BT-B-612',
    serverRegion: 'Bangladesh (SG)',
    notes: 'Stay in assigned slot number.',
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'announcements', 'welcome_s1'), {
    id: 'welcome_s1',
    title: 'Season 1 Registrations Are Now Open',
    titleBn: 'সিজন ১ রেজিস্ট্রেশন শুরু হয়েছে',
    body: 'Register with your exact Free Fire MAX UID. Room IDs and passwords unlock privately inside My Rooms once approved and published.',
    bodyBn: 'আপনার সঠিক ফ্রি ফায়ার ম্যাক্স UID দিয়ে রেজিস্ট্রেশন করুন। অনুমোদন ও প্রকাশের পর My Rooms অংশে প্রাইভেট রুম আইডি ও পাসওয়ার্ড দেখা যাবে।',
    category: 'schedule',
    tournamentId: 'dhaka_squad_s1',
    pinned: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'leaderboards', 'sample_lb_1'), {
    id: 'sample_lb_1',
    tournamentId: 'kalahari_duo_cup',
    playerName: 'Tanvir Ahmed',
    inGameName: 'BDxTIGER',
    teamName: 'Bengal Wolves',
    matchesPlayed: 3,
    wins: 2,
    kills: 19,
    points: 49,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'leaderboards', 'sample_lb_2'), {
    id: 'sample_lb_2',
    tournamentId: 'kalahari_duo_cup',
    playerName: 'Sajib Hossain',
    inGameName: 'APEX_SAJIB',
    teamName: 'Mirpur Nine',
    matchesPlayed: 3,
    wins: 1,
    kills: 14,
    points: 38,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'starter-seed');
  }
}
