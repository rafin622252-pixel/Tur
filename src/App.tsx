import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from './firebase';
import {
  checkIsAdminUser,
  fetchAnnouncements,
  fetchLeaderboards,
  fetchPlayerRegistrations,
  fetchPlayerRoomAssignments,
  fetchResults,
  fetchRooms,
  fetchTournaments,
  fetchUserProfile,
} from './services/firestore';
import type {
  Announcement,
  AppTab,
  Language,
  LeaderboardEntry,
  MatchResult,
  Registration,
  Room,
  RoomPlayer,
  Tournament,
  UserProfile,
} from './types';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { TournamentsView } from './components/TournamentsView';
import { PlayerPortal } from './components/PlayerPortal';
import { LeaderboardView } from './components/LeaderboardView';
import { AnnouncementsView } from './components/AnnouncementsView';
import { AdminDashboard } from './components/AdminDashboard';
import { SetupDeliverablesView } from './components/SetupDeliverablesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastStack, type ToastMessage } from './components/Toast';
import { getCopy } from './i18n';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('tournaments');
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('bt_lang');
    return saved === 'bn' ? 'bn' : 'en';
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [results, setResults] = useState<MatchResult[]>([]);
  const [leaderboards, setLeaderboards] = useState<LeaderboardEntry[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [myRegistrations, setMyRegistrations] = useState<Registration[]>([]);
  const [myAssignments, setMyAssignments] = useState<RoomPlayer[]>([]);

  const [loadingPublic, setLoadingPublic] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const refreshPublic = useCallback(async () => {
    try {
      const [trn, rms, res, lbs, anns] = await Promise.all([
        fetchTournaments(),
        fetchRooms(),
        fetchResults(),
        fetchLeaderboards(),
        fetchAnnouncements(),
      ]);
      setTournaments(trn);
      setRooms(rms);
      setResults(res);
      setLeaderboards(lbs);
      setAnnouncements(anns);
    } catch (err) {
      console.error('Failed loading public tournament catalog:', err);
      notify('error', 'Unable to load tournament data right now.');
    } finally {
      setLoadingPublic(false);
    }
  }, [notify]);

  const refreshUserState = useCallback(async (currentUser: User) => {
    try {
      const [adminFlag, userProfile, regs, assigns] = await Promise.all([
        checkIsAdminUser(currentUser.uid, currentUser.email, currentUser.emailVerified),
        fetchUserProfile(currentUser.uid),
        fetchPlayerRegistrations(currentUser.uid),
        fetchPlayerRoomAssignments(currentUser.uid),
      ]);
      setIsAdmin(adminFlag);
      setProfile(userProfile);
      setMyRegistrations(regs);
      setMyAssignments(assigns);
    } catch (err) {
      console.error('Failed loading player data:', err);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    void refreshPublic();
  }, [refreshPublic]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        void refreshUserState(currentUser);
      } else {
        setIsAdmin(false);
        setProfile(null);
        setMyRegistrations([]);
        setMyAssignments([]);
      }
    });
    return unsubscribe;
  }, [refreshUserState]);

  function toggleLanguage() {
    const next: Language = language === 'en' ? 'bn' : 'en';
    setLanguage(next);
    localStorage.setItem('bt_lang', next);
  }

  async function handleSignIn() {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('success', language === 'bn' ? 'সফলভাবে লগইন হয়েছে।' : 'Signed in successfully.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!message.includes('popup-closed')) {
        notify('error', message);
      }
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    if (activeTab === 'admin') setActiveTab('tournaments');
    notify('info', language === 'bn' ? 'লগআউট সম্পন্ন হয়েছে।' : 'Signed out.');
  }

  const t = getCopy(language);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#070A12] text-slate-100 flex flex-col">
        <Header
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          language={language}
          user={user}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
        />

        <main className="flex-1">
          {activeTab === 'tournaments' && (
            <>
              <HeroSection
                language={language}
                onToggleLanguage={toggleLanguage}
                onBrowse={() => {
                  const el = document.getElementById('events-section');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                onOpenRooms={() => setActiveTab('my-rooms')}
                counts={{
                  tournaments: tournaments.length,
                  rooms: rooms.length,
                  leaderboard: leaderboards.length,
                  announcements: announcements.length,
                }}
              />
              <div id="events-section">
                {loadingPublic ? (
                  <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="h-80 rounded-xl bg-[#0F1629] border border-slate-800/80 animate-pulse"
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <TournamentsView
                    language={language}
                    tournaments={tournaments}
                    rooms={rooms}
                    myRegistrations={myRegistrations}
                    user={user}
                    profile={profile}
                    isAdmin={isAdmin}
                    onRequireSignIn={() => void handleSignIn()}
                    onRegistered={(reg) => setMyRegistrations((prev) => [reg, ...prev])}
                    onOpenAdmin={() => setActiveTab('admin')}
                    onNotify={notify}
                  />
                )}
              </div>
            </>
          )}

          {activeTab === 'my-rooms' && (
            <div className="pt-8">
              {!authReady ? (
                <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 text-sm text-slate-400">
                  {t.common.loading}
                </div>
              ) : (
                <PlayerPortal
                  language={language}
                  user={user}
                  profile={profile}
                  registrations={myRegistrations}
                  assignments={myAssignments}
                  rooms={rooms}
                  onSignIn={() => void handleSignIn()}
                  onProfileSaved={setProfile}
                  onNotify={notify}
                />
              )}
            </div>
          )}

          {activeTab === 'leaderboard' && (
            <div className="pt-8">
              <LeaderboardView
                language={language}
                tournaments={tournaments}
                leaderboards={leaderboards}
                results={results}
              />
            </div>
          )}

          {activeTab === 'updates' && (
            <div className="pt-8">
              <AnnouncementsView language={language} announcements={announcements} />
            </div>
          )}

          {activeTab === 'admin' && (
            <div className="pt-8">
              {isAdmin && user ? (
                <AdminDashboard
                  language={language}
                  user={user}
                  tournaments={tournaments}
                  rooms={rooms}
                  results={results}
                  leaderboards={leaderboards}
                  announcements={announcements}
                  onRefreshPublic={refreshPublic}
                  onNotify={notify}
                />
              ) : (
                <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
                  <div className="max-w-lg mx-auto bg-[#0F1629] border border-slate-800/80 rounded-xl p-8 text-center">
                    <h2 className="text-xl font-bold text-white mb-2">
                      {language === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Console'}
                    </h2>
                    {!user ? (
                      <>
                        <p className="text-sm text-slate-400 leading-relaxed mb-6">
                          {language === 'bn'
                            ? 'অ্যাডমিন ড্যাশবোর্ডে প্রবেশ করতে আপনার অনুমোদিত Google অ্যাকাউন্ট দিয়ে লগইন করুন।'
                            : 'Sign in with your authorized Google account to open the Admin Console.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleSignIn()}
                          className="px-6 py-2.5 text-sm font-semibold text-white arena-gradient-btn rounded-lg cursor-pointer"
                        >
                          {t.auth.continueGoogle}
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-slate-400 leading-relaxed mb-4">
                          {language === 'bn'
                            ? `আপনি বর্তমানে ${user.email} দিয়ে লগইন আছেন, যার অ্যাডমিন অ্যাক্সেস নেই।`
                            : `You are signed in as ${user.email}, which does not have admin access.`}
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleSignOut()}
                          className="px-5 py-2 text-xs font-medium text-slate-100 bg-[#151D35] hover:bg-[#1E2947] border border-slate-700/70 rounded-lg cursor-pointer"
                        >
                          {language === 'bn' ? 'অন্য অ্যাকাউন্টে লগইন করুন' : 'Switch Account'}
                        </button>
                      </>
                    )}
                  </div>
                </section>
              )}
            </div>
          )}

          {activeTab === 'setup' && (
            <div className="pt-8">
              <SetupDeliverablesView language={language} onNotify={notify} />
            </div>
          )}
        </main>

        <footer className="border-t border-slate-800/80 bg-[#070A12] py-6 px-4 sm:px-6">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div>© {new Date().getFullYear()} Bangla Tournament · Free Fire MAX Esports</div>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={toggleLanguage}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {t.common.languageLabel}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('setup')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {t.nav.setup}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.admin}
                </button>
              )}
            </div>
          </div>
        </footer>

        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
        />
      </div>
    </ErrorBoundary>
  );
}
