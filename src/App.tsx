import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RoomeeProvider, useRoomee } from './context/RoomeeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BottomDock } from './components/BottomDock';
import type { ActiveChatTarget } from './components/ChatSheet';
import { ExploreScreen } from './screens/ExploreScreen';
import { initBackNavigation, navigateHistoryTab, useBackButton } from './hooks/useBackButton';
import type { AppNotification, Listing, MainTab } from './types/roomee';

const BookingsScreen = lazy(() =>
  import('./screens/BookingsScreen').then((m) => ({ default: m.BookingsScreen }))
);
const InboxScreen = lazy(() =>
  import('./screens/InboxScreen').then((m) => ({ default: m.InboxScreen }))
);
const ProfileScreen = lazy(() =>
  import('./screens/ProfileScreen').then((m) => ({ default: m.ProfileScreen }))
);
const PropertyDetailsModal = lazy(() =>
  import('./screens/PropertyDetailsModal').then((m) => ({ default: m.PropertyDetailsModal }))
);
const NotificationsScreen = lazy(() =>
  import('./screens/NotificationsScreen').then((m) => ({ default: m.NotificationsScreen }))
);
const AddPropertyModal = lazy(() =>
  import('./screens/AddPropertyModal').then((m) => ({ default: m.AddPropertyModal }))
);
const AdminDashboardModal = lazy(() =>
  import('./screens/AdminDashboardModal').then((m) => ({ default: m.AdminDashboardModal }))
);
const ChatSheet = lazy(() =>
  import('./components/ChatSheet').then((m) => ({ default: m.ChatSheet }))
);
const AuthSheet = lazy(() =>
  import('./components/AuthSheet').then((m) => ({ default: m.AuthSheet }))
);

const GlassLoader: React.FC = () => (
  <div className="w-full h-full flex items-center justify-center p-6">
    <div className="glass-elevated px-5 py-3 rounded-full flex items-center gap-2.5 text-xs font-ui font-semibold text-[var(--text-secondary)]">
      <span className="w-3.5 h-3.5 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
      <span>Loading…</span>
    </div>
  </div>
);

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
    listingsById,
    setFilters,
    language,
    toasts,
  } = useRoomee();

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

  useBackButton(Boolean(selectedListing), () => setSelectedListing(null), 'listing');
  useBackButton(notificationsOpen, () => setNotificationsOpen(false), 'notifications');
  useBackButton(
    addPropertyOpen,
    () => {
      setAddPropertyOpen(false);
      setEditingListing(null);
    },
    'add_property'
  );
  useBackButton(adminOpen, () => setAdminOpen(false), 'admin');

  useEffect(() => {
    const initialTab = tabFromPath(window.location.pathname);
    return initBackNavigation(initialTab, (stateTab) => {
      if (
        stateTab === 'explore' ||
        stateTab === 'bookings' ||
        stateTab === 'inbox' ||
        stateTab === 'profile'
      ) {
        setActiveTab(stateTab);
      } else {
        setActiveTab(tabFromPath(window.location.pathname));
      }
    });
  }, []);

  const navigateTab = (tab: MainTab) => {
    setActiveTab(tab);
    navigateHistoryTab(tab, pathForTab(tab));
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
      const prop = listingsById.get(notif.targetChat.propertyId);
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
      const prop = listingsById.get(notif.targetPropertyId);
      if (prop) setSelectedListing(prop);
    }
  };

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
            <Suspense fallback={<GlassLoader />}>
              <BookingsScreen
                onRequireAuth={() => setAuthOpen(true)}
                onOpenChat={(target) => setChatTarget(target)}
                onOpenListing={(l) => setSelectedListing(l)}
              />
            </Suspense>
          )}

          {activeTab === 'inbox' && (
            <Suspense fallback={<GlassLoader />}>
              <InboxScreen
                onRequireAuth={() => setAuthOpen(true)}
                onOpenChat={(target) => setChatTarget(target)}
              />
            </Suspense>
          )}

          {activeTab === 'profile' && (
            <Suspense fallback={<GlassLoader />}>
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
            </Suspense>
          )}
        </main>
      </div>

      {/* Overlays & Modals (mounted lazily only when needed) */}
      {selectedListing && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}

      {notificationsOpen && (
        <Suspense fallback={null}>
          <NotificationsScreen
            onClose={() => setNotificationsOpen(false)}
            onSelectNotification={handleNotificationSelect}
          />
        </Suspense>
      )}

      {addPropertyOpen && (
        <Suspense fallback={null}>
          <AddPropertyModal
            open={addPropertyOpen}
            editingListing={editingListing}
            onClose={() => {
              setAddPropertyOpen(false);
              setEditingListing(null);
            }}
          />
        </Suspense>
      )}

      {adminOpen && (
        <Suspense fallback={null}>
          <AdminDashboardModal
            open={adminOpen}
            onClose={() => setAdminOpen(false)}
            onEditListing={(l) => {
              setAdminOpen(false);
              setEditingListing(l);
              setAddPropertyOpen(true);
            }}
          />
        </Suspense>
      )}

      {chatTarget && (
        <Suspense fallback={null}>
          <ChatSheet target={chatTarget} onClose={() => setChatTarget(null)} />
        </Suspense>
      )}

      {authOpen && (
        <Suspense fallback={null}>
          <AuthSheet open={authOpen} onClose={() => setAuthOpen(false)} />
        </Suspense>
      )}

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
