import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RoomeeProvider, useRoomee } from './context/RoomeeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SplashScreen } from './components/SplashScreen';
import { OnboardingFlow } from './components/OnboardingFlow';
import { BottomDock } from './components/BottomDock';
import { AuthSheet } from './components/AuthSheet';
import { ChatSheet, type ActiveChatTarget } from './components/ChatSheet';
import { ExploreScreen } from './screens/ExploreScreen';
import { BookingsScreen } from './screens/BookingsScreen';
import { InboxScreen } from './screens/InboxScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { PropertyDetailsModal } from './screens/PropertyDetailsModal';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { AddPropertyModal } from './screens/AddPropertyModal';
import { AdminDashboardModal } from './screens/AdminDashboardModal';
import type { AppNotification, Listing, MainTab } from './types/roomee';

function tabFromPath(pathname: string): MainTab {
  if (pathname.startsWith('/bookings')) return 'bookings';
  if (pathname.startsWith('/inbox')) return 'inbox';
  if (pathname.startsWith('/profile')) return 'profile';
  return 'explore';
}

function pathForTab(tab: MainTab): string {
  if (tab === 'explore') return '/';
  return `/${tab}`;
}

const RoomeeShell: React.FC = () => {
  const {
    firebaseUser,
    userProfile,
    visitRequests,
    messages,
    listings,
    setFilters,
    language,
    toasts,
  } = useRoomee();

  const [showSplash, setShowSplash] = useState(true);
  const [onboarded, setOnboarded] = useState<boolean>(
    () => localStorage.getItem('roomee_onboarded') === 'true'
  );

  const [activeTab, setActiveTab] = useState<MainTab>(() =>
    tabFromPath(window.location.pathname)
  );
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [addPropertyOpen, setAddPropertyOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [chatTarget, setChatTarget] = useState<ActiveChatTarget | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1250);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onPop = () => setActiveTab(tabFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigateTab = (tab: MainTab) => {
    setActiveTab(tab);
    const nextPath = pathForTab(tab);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  };

  const myEmail = firebaseUser?.email?.toLowerCase() ?? '';

  const bookingsBadge = useMemo(() => {
    if (!myEmail) return 0;
    return visitRequests.filter(
      (r) =>
        (r.bookingType === 'Book Room' || r.bookingType === 'Schedule Visit') &&
        r.status === 'Pending'
    ).length;
  }, [visitRequests, myEmail]);

  const inboxBadge = useMemo(() => {
    if (!myEmail) return 0;
    const pendingCallbacks = visitRequests.filter(
      (r) => r.bookingType === 'Callback Request' && r.status === 'Pending'
    ).length;
    const latestIncomingThreads = new Set<string>();
    const lastByThread = new Map<string, string>();
    messages.forEach((m) => {
      const key = `${m.propertyId}__${m.finderEmail}`;
      lastByThread.set(key, m.senderEmail);
    });
    lastByThread.forEach((sender, key) => {
      if (sender !== myEmail) latestIncomingThreads.add(key);
    });
    return pendingCallbacks + latestIncomingThreads.size;
  }, [visitRequests, messages, myEmail]);

  const handleNotificationSelect = (notif: AppNotification) => {
    setNotificationsOpen(false);
    if (notif.targetChat) {
      const prop = listings.find((l) => l.id === notif.targetChat?.propertyId);
      setChatTarget({
        propertyId: notif.targetChat.propertyId,
        propertyTitle: prop?.title || 'Stay Inquiry',
        finderEmail: notif.targetChat.finderEmail,
        ownerEmail: notif.targetChat.ownerEmail,
      });
      navigateTab('inbox');
      return;
    }
    if (notif.targetTab) {
      navigateTab(notif.targetTab);
      return;
    }
    if (notif.targetPropertyId) {
      const prop = listings.find((l) => l.id === notif.targetPropertyId);
      if (prop) setSelectedListing(prop);
    }
  };

  if (showSplash) {
    return <SplashScreen />;
  }

  if (!onboarded) {
    return (
      <OnboardingFlow
        onComplete={() => {
          localStorage.setItem('roomee_onboarded', 'true');
          setOnboarded(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen w-full roomee-canvas-bg roomee-theme-transition flex justify-center">
      {/* Fluid responsive shell: bottom dock on mobile/tablet, left sidebar + main on lg+ */}
      <div className="relative w-full max-w-[1600px] h-screen flex flex-col lg:flex-row overflow-hidden">
        <BottomDock
          activeTab={activeTab}
          onSelectTab={navigateTab}
          bookingsBadge={bookingsBadge}
          inboxBadge={inboxBadge}
          language={language}
          isSignedIn={Boolean(firebaseUser)}
          userName={userProfile?.name || firebaseUser?.displayName}
          userEmail={firebaseUser?.email}
          userRole={userProfile?.role}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenAddProperty={() => {
            if (!firebaseUser) setAuthOpen(true);
            else {
              setEditingListing(null);
              setAddPropertyOpen(true);
            }
          }}
        />

        <main className="flex-1 min-w-0 overflow-hidden">
          {activeTab === 'explore' && (
            <ExploreScreen
              onOpenListing={(l) => setSelectedListing(l)}
              onOpenNotifications={() => setNotificationsOpen(true)}
              onRequireAuth={() => setAuthOpen(true)}
              onOpenAddProperty={() => {
                if (!firebaseUser) setAuthOpen(true);
                else {
                  setEditingListing(null);
                  setAddPropertyOpen(true);
                }
              }}
            />
          )}

          {activeTab === 'bookings' && (
            <BookingsScreen
              onRequireAuth={() => setAuthOpen(true)}
              onOpenChat={(target) => setChatTarget(target)}
              onOpenListing={(l) => setSelectedListing(l)}
            />
          )}

          {activeTab === 'inbox' && (
            <InboxScreen
              onRequireAuth={() => setAuthOpen(true)}
              onOpenChat={(target) => setChatTarget(target)}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileScreen
              onOpenAuth={() => setAuthOpen(true)}
              onGoBookings={() => navigateTab('bookings')}
              onGoSavedExplore={() => {
                setFilters((p) => ({ ...p, onlySaved: true }));
                navigateTab('explore');
              }}
              onOpenAddProperty={() => {
                setEditingListing(null);
                setAddPropertyOpen(true);
              }}
              onOpenAdmin={() => setAdminOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Overlays & Modals */}
      <PropertyDetailsModal
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
        onRequireAuth={() => setAuthOpen(true)}
        onOpenChat={(l) => {
          if (!myEmail) {
            setAuthOpen(true);
            return;
          }
          setChatTarget({
            propertyId: l.id,
            propertyTitle: l.title,
            finderEmail: myEmail,
            ownerEmail: l.ownerEmail,
          });
        }}
        onBookingCreated={() => {
          setSelectedListing(null);
          navigateTab('bookings');
        }}
      />

      {notificationsOpen && (
        <NotificationsScreen
          onClose={() => setNotificationsOpen(false)}
          onSelectNotification={handleNotificationSelect}
        />
      )}

      <AddPropertyModal
        open={addPropertyOpen}
        editingListing={editingListing}
        onClose={() => {
          setAddPropertyOpen(false);
          setEditingListing(null);
        }}
      />

      <AdminDashboardModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        onEditListing={(l) => {
          setAdminOpen(false);
          setEditingListing(l);
          setAddPropertyOpen(true);
        }}
      />

      <ChatSheet target={chatTarget} onClose={() => setChatTarget(null)} />
      <AuthSheet open={authOpen} onClose={() => setAuthOpen(false)} />

      {/* Toast Stack */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-full max-w-[380px] px-4 pointer-events-none space-y-2">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              className="pointer-events-auto px-4 py-2.5 rounded-full glass-elevated text-center font-ui text-xs font-semibold shadow-xl"
              style={{
                color:
                  toast.tone === 'error'
                    ? 'var(--rejected-fg)'
                    : toast.tone === 'success'
                    ? 'var(--verified-fg)'
                    : 'var(--text-primary)',
              }}
            >
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <RoomeeProvider>
        <RoomeeShell />
      </RoomeeProvider>
    </ErrorBoundary>
  );
}
