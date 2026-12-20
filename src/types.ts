import type { Timestamp } from 'firebase/firestore';

export type Language = 'en' | 'bn';

export type GameMode = 'Solo' | 'Duo' | 'Squad' | 'Clash Squad';
export type MapName = 'Bermuda' | 'Purgatory' | 'Kalahari' | 'Alpine' | 'Nexterra';
export type TournamentStatus = 'open' | 'ongoing' | 'completed' | 'cancelled';
export type BannerKey = 'bermuda' | 'purgatory' | 'kalahari' | 'arena';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected';
export type RoomStatus = 'scheduled' | 'lobby_open' | 'live' | 'completed' | 'cancelled';
export type RoomPlayerStatus = 'assigned' | 'transferred' | 'removed';
export type AnnouncementCategory = 'general' | 'schedule' | 'rules' | 'results' | 'urgent';

export type AppTab = 'tournaments' | 'my-rooms' | 'leaderboard' | 'updates' | 'admin' | 'setup';

/**
 * Validation constants synced verbatim with firebase-blueprint.json and firestore.rules
 */
export const VALIDATION_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  uidDigitsPattern: /^[0-9]+$/,
  displayName: { min: 1, max: 80 },
  inGameName: { min: 2, max: 40 },
  freeFireUid: { min: 5, max: 20 },
  teamName: { max: 60 },
  phone: { max: 20 },
  title: { min: 3, max: 120 },
  description: { max: 1000 },
  rules: { max: 2000 },
  roomName: { min: 2, max: 80 },
  roomCred: { min: 1, max: 60 },
  note: { max: 300 },
  announcementTitle: { min: 2, max: 140 },
  announcementBody: { min: 2, max: 2000 },
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  inGameName: string;
  freeFireUid: string;
  teamName: string;
  phone: string;
  language: Language;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Tournament {
  id: string;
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
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SquadMember {
  name: string;
  inGameName: string;
  freeFireUid: string;
}

export interface Registration {
  id: string;
  tournamentId: string;
  tournamentTitle: string;
  userId: string;
  playerName: string;
  inGameName: string;
  freeFireUid: string;
  teamName: string;
  contactNote: string;
  status: RegistrationStatus;
  assignedRoomId: string;
  assignedRoomName: string;
  adminNote: string;
  squadMembers?: SquadMember[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Room {
  id: string;
  tournamentId: string;
  roomName: string;
  capacity: number;
  assignedCount: number;
  gameMode: GameMode;
  map: MapName;
  matchDateTime: string;
  roomStatus: RoomStatus;
  isPublished: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RoomCredential {
  roomId: string;
  tournamentId: string;
  gameRoomId: string;
  gameRoomPassword: string;
  serverRegion: string;
  notes: string;
  updatedAt?: Timestamp | null;
}

export interface RoomPlayer {
  id: string;
  roomId: string;
  tournamentId: string;
  userId: string;
  registrationId: string;
  playerName: string;
  inGameName: string;
  freeFireUid: string;
  teamName: string;
  slotNumber: number;
  status: RoomPlayerStatus;
  assignedAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MatchResult {
  id: string;
  tournamentId: string;
  roomId: string;
  roomName: string;
  matchTitle: string;
  winnerName: string;
  winnerIgn: string;
  kills: number;
  totalPoints: number;
  summary: string;
  publishedAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LeaderboardEntry {
  id: string;
  tournamentId: string;
  playerName: string;
  inGameName: string;
  teamName: string;
  matchesPlayed: number;
  wins: number;
  kills: number;
  points: number;
  updatedAt?: Timestamp | null;
}

export interface Announcement {
  id: string;
  title: string;
  titleBn: string;
  body: string;
  bodyBn: string;
  category: AnnouncementCategory;
  tournamentId: string;
  pinned: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const BANNER_IMAGES: Record<BannerKey, string> = {
  arena: '/src/assets/images/hero_arena_banner_1797648593586.jpg',
  bermuda: '/src/assets/images/map_bermuda_card_1797648593307.jpg',
  purgatory: '/src/assets/images/map_purgatory_card_1797648595198.jpg',
  kalahari: '/src/assets/images/map_kalahari_card_1797648595258.jpg',
};

export const TROPHY_IMAGE = '/src/assets/images/trophy_championship_1797648595059.jpg';
