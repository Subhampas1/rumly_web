import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  startAfter,
  where,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { auth, db, formatFirestoreError, googleProvider, OperationType, testFirestoreConnection } from '../firebase/config';
import { JHARKHAND_DISTRICTS } from '../utils/helpers';
import { sanitizeEmailCandidates, sanitizeText } from '../utils/security';
import type {
  Announcement,
  AppLanguage,
  AppNotification,
  ChatMessage,
  FilterState,
  Listing,
  NotificationPrefs,
  ThemeMode,
  UserProfile,
  UserRole,
  VisitRequest,
} from '../types/roomee';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface RoomeeContextValue {
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setThemeMode: (mode: ThemeMode) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;

  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  signInWithGoogle: (preferredRole?: UserRole) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (params: {
    name: string;
    email: string;
    password: string;
    phone: string;
    role: UserRole;
  }) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateUserProfile: (patch: Partial<UserProfile>) => Promise<void>;

  listings: Listing[];
  listingsById: Map<string, Listing>;
  listingsLoading: boolean;
  listingsError: string | null;
  hasMoreListingsFromServer: boolean;
  loadingMoreListings: boolean;
  loadMoreListings: () => Promise<void>;
  refreshListings: () => Promise<void>;

  visitRequests: VisitRequest[];
  messages: ChatMessage[];
  announcements: Announcement[];
  adminUsers: UserProfile[];

  savedIds: string[];
  toggleSaved: (listingId: string) => void;

  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;
  userCoords: { lat: number; lng: number } | null;
  setUserCoords: React.Dispatch<React.SetStateAction<{ lat: number; lng: number } | null>>;

  notifications: AppNotification[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearAllNotifications: () => void;
  notificationPrefs: NotificationPrefs;
  setNotificationPrefs: React.Dispatch<React.SetStateAction<NotificationPrefs>>;

  toasts: ToastItem[];
  showToast: (message: string, tone?: ToastItem['tone']) => void;
}

const DEFAULT_FILTERS: FilterState = {
  searchQuery: '',
  selectedCity: 'All Locations',
  gender: 'All',
  maxBudget: null,
  minBudget: 0,
  roomTypes: [],
  locality: '',
  maxDistanceKm: null,
  sortBy: 'recommended',
  onlyVerified: false,
  onlyAvailable: false,
  onlySaved: false,
  amenities: [],
};

const LISTINGS_PAGE_SIZE = 36;

const RoomeeContext = createContext<RoomeeContextValue | null>(null);

function normalizeListing(id: string, data: Record<string, unknown>): Listing {
  const rawAmenities = data.amenities;
  const rawImageUrls = data.imageUrls;
  return {
    id,
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    locality: String(data.locality ?? ''),
    rentPerMonth: Number(data.rentPerMonth ?? data.rent ?? 0),
    deposit: Number(data.deposit ?? 0),
    roomType: (String(data.roomType ?? 'Single Bed') as Listing['roomType']),
    roomsAvailable: Number(data.roomsAvailable ?? 0),
    availableInDays: Number(data.availableInDays ?? 0),
    genderAllowed: (String(data.genderAllowed ?? 'All') as Listing['genderAllowed']),
    amenities: Array.isArray(rawAmenities)
      ? rawAmenities.map(String).join(', ')
      : String(rawAmenities ?? ''),
    ownerName: String(data.ownerName ?? 'Rumly Host'),
    ownerPhone: String(data.ownerPhone ?? ''),
    ownerEmail: String(data.ownerEmail ?? '').toLowerCase(),
    lat: Number(data.lat ?? 0),
    lng: Number(data.lng ?? 0),
    isVerified: Boolean(data.isVerified ?? data.verified),
    imageUrl: String(data.imageUrl ?? ''),
    imageUrls: Array.isArray(rawImageUrls)
      ? rawImageUrls.map(String).join(', ')
      : String(rawImageUrls ?? ''),
  };
}

function normalizeVisitRequest(id: string, data: Record<string, unknown>): VisitRequest {
  return {
    id,
    propertyId: String(data.propertyId ?? ''),
    propertyTitle: String(data.propertyTitle ?? ''),
    locality: String(data.locality ?? ''),
    propertyImageUrl: String(data.propertyImageUrl ?? ''),
    bookingType: (String(data.bookingType ?? 'Schedule Visit') as VisitRequest['bookingType']),
    date: String(data.date ?? ''),
    timeSlot: String(data.timeSlot ?? ''),
    roomsRequested: Number(data.roomsRequested ?? 1),
    stayDurationMonths: Number(data.stayDurationMonths ?? 1),
    monthlyRent: Number(data.monthlyRent ?? 0),
    securityDeposit: Number(data.securityDeposit ?? 0),
    notes: String(data.notes ?? ''),
    hostResponseNote: String(data.hostResponseNote ?? ''),
    bookingCode: String(data.bookingCode ?? ''),
    createdAt: Number(data.createdAt ?? 0),
    updatedAt: Number(data.updatedAt ?? 0),
    status: (String(data.status ?? 'Pending') as VisitRequest['status']),
    requesterEmail: String(data.requesterEmail ?? '').toLowerCase(),
    requesterName: String(data.requesterName ?? ''),
    requesterPhone: String(data.requesterPhone ?? ''),
    requesterUid: String(data.requesterUid ?? ''),
    ownerEmail: String(data.ownerEmail ?? '').toLowerCase(),
  };
}

export const RoomeeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('roomee_theme');
    return saved === 'light' || saved === 'dark' || saved === 'auto' ? saved : 'auto';
  });

  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  );

  const [language, setLanguageState] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem('roomee_language');
    return saved === 'hi' ? 'hi' : 'en';
  });

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [listings, setListings] = useState<Listing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState<string | null>(null);
  const [hasMoreListingsFromServer, setHasMoreListingsFromServer] = useState(false);
  const [loadingMoreListings, setLoadingMoreListings] = useState(false);
  const lastListingDocRef = React.useRef<QueryDocumentSnapshot | null>(null);
  const extraListingsRef = React.useRef<Listing[]>([]);

  const [visitRequests, setVisitRequests] = useState<VisitRequest[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);

  const [filters, setFilters] = useState<FilterState>(() => {
    const savedCity = localStorage.getItem('roomee_selected_city');
    const isValidSavedCity =
      savedCity &&
      (savedCity === 'All Locations' ||
        savedCity === 'Current Location' ||
        JHARKHAND_DISTRICTS.some((d) => d.name.toLowerCase() === savedCity.toLowerCase()));
    return {
      ...DEFAULT_FILTERS,
      selectedCity: isValidSavedCity ? savedCity : 'All Locations',
    };
  });

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('roomee_saved_ids');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('roomee_read_notifs');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [clearedBefore, setClearedBefore] = useState<number>(() => {
    const raw = localStorage.getItem('roomee_notifs_cleared_before');
    return raw ? Number(raw) : 0;
  });

  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>(() => {
    try {
      const raw = localStorage.getItem('roomee_notif_prefs');
      return raw
        ? JSON.parse(raw)
        : { bookings: true, messages: true, newStays: true, updates: true };
    } catch {
      return { bookings: true, messages: true, newStays: true, updates: true };
    }
  });

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  // Theme media listener & .dark class toggle
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    themeMode === 'auto' ? (systemDark ? 'dark' : 'light') : themeMode;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [resolvedTheme]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    localStorage.setItem('roomee_theme', mode);
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    localStorage.setItem('roomee_language', lang);
  }, []);

  useEffect(() => {
    localStorage.setItem('roomee_selected_city', filters.selectedCity);
  }, [filters.selectedCity]);

  useEffect(() => {
    localStorage.setItem('roomee_notif_prefs', JSON.stringify(notificationPrefs));
  }, [notificationPrefs]);

  // Startup connection validation
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setUserProfile(null);
        setVisitRequests([]);
        setMessages([]);
        setAdminUsers([]);
      }
    });
    return unsub;
  }, []);

  // Subscribe to users/{emailLower} (falling back to original email query or uid doc in roomee2026)
  const userEmailRaw = firebaseUser?.email ?? '';
  const userEmailLower = userEmailRaw.toLowerCase();
  const authUid = firebaseUser?.uid ?? '';
  useEffect(() => {
    if (!authReady || !userEmailLower) return;
    const docIdCandidates = sanitizeEmailCandidates([userEmailLower, userEmailRaw]);
    const userRef = doc(db, 'users', userEmailLower);
    const mapProfile = (docId: string, data: Record<string, unknown>): UserProfile => ({
      docId,
      email: String(data.email ?? userEmailLower),
      name: String(data.name ?? firebaseUser?.displayName ?? userEmailLower.split('@')[0]),
      phone: String(data.phone ?? ''),
      role: (String(data.role ?? 'Room Finder') as UserRole),
      bio: String(data.bio ?? ''),
      gender: String(data.gender ?? ''),
      universityOrWorkplace: String(data.universityOrWorkplace ?? ''),
      fcmToken: data.fcmToken ? String(data.fcmToken) : undefined,
    });

    const unsub = onSnapshot(
      userRef,
      async (snap) => {
        if (snap.exists()) {
          setUserProfile(mapProfile(snap.id, snap.data() as Record<string, unknown>));
        } else {
          // Check if an existing doc in roomee2026 uses original email casing or uid key
          try {
            if (docIdCandidates.length > 0) {
              const existingSnap = await getDocs(
                query(collection(db, 'users'), where('email', 'in', docIdCandidates), limit(1))
              );
              if (!existingSnap.empty) {
                const found = existingSnap.docs[0];
                setUserProfile(mapProfile(found.id, found.data() as Record<string, unknown>));
                return;
              }
            }
            if (authUid) {
              const uidSnap = await getDoc(doc(db, 'users', authUid));
              if (uidSnap.exists()) {
                setUserProfile(mapProfile(uidSnap.id, uidSnap.data() as Record<string, unknown>));
                return;
              }
            }
          } catch {
            // Proceed to create default profile
          }
          const pendingRoleRaw = localStorage.getItem('roomee_pending_role');
          const role: UserRole =
            pendingRoleRaw === 'Room Lister' ? 'Room Lister' : 'Room Finder';
          const initial: UserProfile = {
            docId: userEmailLower,
            email: userEmailLower,
            name: firebaseUser?.displayName || userEmailLower.split('@')[0],
            phone: '',
            role,
            bio: '',
            gender: '',
            universityOrWorkplace: '',
          };
          setUserProfile(initial);
          try {
            const { docId: _omit, ...persistPayload } = initial;
            await setDoc(userRef, persistPayload, { merge: true });
            localStorage.removeItem('roomee_pending_role');
          } catch (err) {
            console.warn('Could not auto-create user doc:', formatFirestoreError(err, OperationType.WRITE, `users/${userEmailLower}`));
          }
        }
      },
      (err) => {
        console.warn('User profile snapshot error:', formatFirestoreError(err, OperationType.GET, `users/${userEmailLower}`));
      }
    );
    return unsub;
  }, [authReady, userEmailLower, userEmailRaw, authUid, firebaseUser?.displayName]);

  const mergeUniqueListings = useCallback((primary: Listing[], extra: Listing[]): Listing[] => {
    const map = new Map<string, Listing>();
    primary.forEach((item) => map.set(item.id, item));
    extra.forEach((item) => {
      if (!map.has(item.id)) map.set(item.id, item);
    });
    return Array.from(map.values());
  }, []);

  // Listings real-time listener for first page chunk (re-subscribes when auth state changes)
  useEffect(() => {
    if (!authReady) return;
    setListingsLoading(true);
    setListingsError(null);
    const listingsQuery = query(
      collection(db, 'listings'),
      orderBy(documentId()),
      limit(LISTINGS_PAGE_SIZE)
    );
    const unsub = onSnapshot(
      listingsQuery,
      (snap) => {
        const items = snap.docs.map((d) =>
          normalizeListing(d.id, d.data() as Record<string, unknown>)
        );
        if (extraListingsRef.current.length === 0) {
          lastListingDocRef.current =
            snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
          setHasMoreListingsFromServer(snap.docs.length === LISTINGS_PAGE_SIZE);
        }
        setListings(mergeUniqueListings(items, extraListingsRef.current));
        setListingsLoading(false);
        setListingsError(null);
      },
      (err) => {
        const info = formatFirestoreError(err, OperationType.LIST, 'listings');
        console.warn('Listings listener error:', JSON.stringify(info));
        const errCode = (err as { code?: string })?.code ?? '';
        const errMsg = err instanceof Error ? err.message.toLowerCase() : '';
        const isPermDenied =
          errCode === 'permission-denied' || errMsg.includes('permission');
        setListingsError(
          isPermDenied && !authUid
            ? 'Sign in to view live stays from roomee2026.'
            : isPermDenied && !firebaseUser?.emailVerified
            ? 'Verify your email address to access live stays.'
            : 'Unable to load stays right now. Please check connection.'
        );
        setListingsLoading(false);
      }
    );
    return unsub;
  }, [authReady, authUid, firebaseUser?.emailVerified, mergeUniqueListings]);

  const loadMoreListings = useCallback(async () => {
    if (loadingMoreListings || !hasMoreListingsFromServer || !lastListingDocRef.current) {
      return;
    }
    setLoadingMoreListings(true);
    try {
      const nextSnap = await getDocs(
        query(
          collection(db, 'listings'),
          orderBy(documentId()),
          startAfter(lastListingDocRef.current),
          limit(LISTINGS_PAGE_SIZE)
        )
      );
      const nextItems = nextSnap.docs.map((d) =>
        normalizeListing(d.id, d.data() as Record<string, unknown>)
      );
      if (nextSnap.docs.length > 0) {
        lastListingDocRef.current = nextSnap.docs[nextSnap.docs.length - 1];
        extraListingsRef.current = mergeUniqueListings(extraListingsRef.current, nextItems);
        setListings((prev) => mergeUniqueListings(prev, nextItems));
      }
      setHasMoreListingsFromServer(nextSnap.docs.length === LISTINGS_PAGE_SIZE);
    } catch (err) {
      console.warn('Load more listings failed:', formatFirestoreError(err, OperationType.LIST, 'listings'));
    } finally {
      setLoadingMoreListings(false);
    }
  }, [loadingMoreListings, hasMoreListingsFromServer, mergeUniqueListings]);

  const refreshListings = useCallback(async () => {
    try {
      const snap = await getDocs(
        query(collection(db, 'listings'), orderBy(documentId()), limit(LISTINGS_PAGE_SIZE))
      );
      extraListingsRef.current = [];
      lastListingDocRef.current =
        snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
      setHasMoreListingsFromServer(snap.docs.length === LISTINGS_PAGE_SIZE);
      setListings(
        snap.docs.map((d) => normalizeListing(d.id, d.data() as Record<string, unknown>))
      );
      setListingsError(null);
    } catch (err) {
      console.warn('Manual refresh failed:', formatFirestoreError(err, OperationType.LIST, 'listings'));
    }
  }, []);

  const listingsById = useMemo(() => {
    const map = new Map<string, Listing>();
    listings.forEach((item) => map.set(item.id, item));
    return map;
  }, [listings]);

  // Announcements listener (re-subscribes when auth state changes)
  useEffect(() => {
    if (!authReady) return;
    const q = query(collection(db, 'announcements'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Announcement[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title ?? ''),
              message: String(data.message ?? ''),
              category: String(data.category ?? 'Updates'),
              targetPropertyId: data.targetPropertyId ? String(data.targetPropertyId) : undefined,
              createdAt: Number(data.createdAt ?? 0),
              createdBy: String(data.createdBy ?? ''),
            };
          })
          .sort((a, b) => b.createdAt - a.createdAt);
        setAnnouncements(list);
      },
      (err) => {
        console.warn('Announcements listener error:', formatFirestoreError(err, OperationType.LIST, 'announcements'));
      }
    );
    return unsub;
  }, [authReady, authUid]);

  // Visit requests listener scoped to requesterEmail/requesterUid and ownerEmail (plus all for Admin)
  useEffect(() => {
    if (!authReady || !userEmailLower) return;
    const emailCandidates = sanitizeEmailCandidates([userEmailLower, userEmailRaw]);
    if (emailCandidates.length === 0) return;
    let finderDocs: Record<string, VisitRequest> = {};
    let uidDocs: Record<string, VisitRequest> = {};
    let ownerDocs: Record<string, VisitRequest> = {};
    let adminDocs: Record<string, VisitRequest> = {};

    const syncMerged = () => {
      const merged = { ...finderDocs, ...uidDocs, ...ownerDocs, ...adminDocs };
      const sorted = Object.values(merged).sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
      setVisitRequests(sorted);
    };

    const unsubFinder = onSnapshot(
      query(collection(db, 'visit_requests'), where('requesterEmail', 'in', emailCandidates), limit(80)),
      (snap) => {
        finderDocs = {};
        snap.docs.forEach((d) => {
          finderDocs[d.id] = normalizeVisitRequest(d.id, d.data() as Record<string, unknown>);
        });
        syncMerged();
      },
      (err) => {
        console.warn('Finder visit_requests error:', formatFirestoreError(err, OperationType.LIST, 'visit_requests'));
      }
    );

    const unsubUid = authUid
      ? onSnapshot(
          query(collection(db, 'visit_requests'), where('requesterUid', '==', authUid), limit(80)),
          (snap) => {
            uidDocs = {};
            snap.docs.forEach((d) => {
              uidDocs[d.id] = normalizeVisitRequest(d.id, d.data() as Record<string, unknown>);
            });
            syncMerged();
          },
          () => {}
        )
      : undefined;

    const unsubOwner = onSnapshot(
      query(collection(db, 'visit_requests'), where('ownerEmail', 'in', emailCandidates), limit(80)),
      (snap) => {
        ownerDocs = {};
        snap.docs.forEach((d) => {
          ownerDocs[d.id] = normalizeVisitRequest(d.id, d.data() as Record<string, unknown>);
        });
        syncMerged();
      },
      (err) => {
        console.warn('Owner visit_requests error:', formatFirestoreError(err, OperationType.LIST, 'visit_requests'));
      }
    );

    let unsubAdmin: (() => void) | undefined;
    if (userProfile?.role === 'Admin') {
      unsubAdmin = onSnapshot(
        query(collection(db, 'visit_requests'), limit(120)),
        (snap) => {
          adminDocs = {};
          snap.docs.forEach((d) => {
            adminDocs[d.id] = normalizeVisitRequest(d.id, d.data() as Record<string, unknown>);
          });
          syncMerged();
        },
        (err) => {
          console.warn('Admin visit_requests error:', formatFirestoreError(err, OperationType.LIST, 'visit_requests'));
        }
      );
    }

    return () => {
      unsubFinder();
      unsubUid?.();
      unsubOwner();
      unsubAdmin?.();
    };
  }, [authReady, userEmailLower, userEmailRaw, authUid, userProfile?.role]);

  // Messages listener scoped to finderEmail and ownerEmail
  useEffect(() => {
    if (!authReady || !userEmailLower) return;
    const emailCandidates = sanitizeEmailCandidates([userEmailLower, userEmailRaw]);
    if (emailCandidates.length === 0) return;
    let finderMsgs: Record<string, ChatMessage> = {};
    let ownerMsgs: Record<string, ChatMessage> = {};

    const syncMsgs = () => {
      const merged = { ...finderMsgs, ...ownerMsgs };
      setMessages(Object.values(merged).sort((a, b) => a.timestamp - b.timestamp));
    };

    const normalizeMsg = (id: string, data: Record<string, unknown>): ChatMessage => ({
      id,
      propertyId: String(data.propertyId ?? ''),
      finderEmail: String(data.finderEmail ?? '').toLowerCase(),
      senderEmail: String(data.senderEmail ?? '').toLowerCase(),
      ownerEmail: String(data.ownerEmail ?? '').toLowerCase(),
      text: String(data.text ?? ''),
      timestamp: Number(data.timestamp ?? 0),
    });

    const unsubFinder = onSnapshot(
      query(collection(db, 'messages'), where('finderEmail', 'in', emailCandidates), limit(150)),
      (snap) => {
        finderMsgs = {};
        snap.docs.forEach((d) => {
          finderMsgs[d.id] = normalizeMsg(d.id, d.data() as Record<string, unknown>);
        });
        syncMsgs();
      },
      (err) => {
        console.warn('Finder messages error:', formatFirestoreError(err, OperationType.LIST, 'messages'));
      }
    );

    const unsubOwner = onSnapshot(
      query(collection(db, 'messages'), where('ownerEmail', 'in', emailCandidates), limit(150)),
      (snap) => {
        ownerMsgs = {};
        snap.docs.forEach((d) => {
          ownerMsgs[d.id] = normalizeMsg(d.id, d.data() as Record<string, unknown>);
        });
        syncMsgs();
      },
      (err) => {
        console.warn('Owner messages error:', formatFirestoreError(err, OperationType.LIST, 'messages'));
      }
    );

    return () => {
      unsubFinder();
      unsubOwner();
    };
  }, [authReady, userEmailLower, userEmailRaw]);

  // Admin users directory listener
  useEffect(() => {
    if (!authReady || userProfile?.role !== 'Admin') {
      setAdminUsers([]);
      return;
    }
    const unsub = onSnapshot(
      query(collection(db, 'users'), limit(100)),
      (snap) => {
        setAdminUsers(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              docId: d.id,
              email: String(data.email ?? d.id),
              name: String(data.name ?? ''),
              phone: String(data.phone ?? ''),
              role: (String(data.role ?? 'Room Finder') as UserRole),
              bio: String(data.bio ?? ''),
              gender: String(data.gender ?? ''),
              universityOrWorkplace: String(data.universityOrWorkplace ?? ''),
            };
          })
        );
      },
      (err) => {
        console.warn('Admin users error:', formatFirestoreError(err, OperationType.LIST, 'users'));
      }
    );
    return unsub;
  }, [authReady, userProfile?.role]);

  // Auth methods
  const signInWithGoogle = useCallback(async (preferredRole: UserRole = 'Room Finder') => {
    localStorage.setItem('roomee_pending_role', preferredRole);
    const cred = await signInWithPopup(auth, googleProvider);
    const emailLower = cred.user.email?.toLowerCase();
    if (emailLower) {
      const userRef = doc(db, 'users', emailLower);
      const snap = await getDocs(query(collection(db, 'users'), where('email', '==', emailLower), limit(1)));
      if (snap.empty) {
        await setDoc(
          userRef,
          {
            email: emailLower,
            name: cred.user.displayName || emailLower.split('@')[0],
            phone: '',
            role: preferredRole,
            bio: '',
            gender: '',
            universityOrWorkplace: '',
          },
          { merge: true }
        );
      }
    }
    showToast('Signed in with Google', 'success');
  }, [showToast]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
    showToast('Welcome back to Rumly', 'success');
  }, [showToast]);

  const signUpWithEmail = useCallback(
    async (params: {
      name: string;
      email: string;
      password: string;
      phone: string;
      role: UserRole;
    }) => {
      const emailLower = params.email.trim().toLowerCase();
      localStorage.setItem('roomee_pending_role', params.role);
      const cred = await createUserWithEmailAndPassword(auth, emailLower, params.password);
      await updateProfile(cred.user, { displayName: params.name.trim() });
      await sendEmailVerification(cred.user);
      await setDoc(
        doc(db, 'users', emailLower),
        {
          email: emailLower,
          name: params.name.trim(),
          phone: params.phone.trim(),
          role: params.role,
          bio: '',
          gender: '',
          universityOrWorkplace: '',
        },
        { merge: true }
      );
      showToast('Account created! Verification email sent.', 'success');
    },
    [showToast]
  );

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    showToast('Verification email resent. Check your inbox.', 'success');
  }, [showToast]);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setFirebaseUser({ ...auth.currentUser });
    if (auth.currentUser.emailVerified) {
      showToast('Email verified!', 'success');
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out', 'info');
  }, [showToast]);

  const updateUserProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!userEmailLower) return;
      const targetDocId = userProfile?.docId || userEmailLower;
      const userRef = doc(db, 'users', targetDocId);
      const { docId: _omit, ...rawPatch } = patch;
      const cleanPatch: Record<string, unknown> = { ...rawPatch };
      if (typeof rawPatch.name === 'string') cleanPatch.name = sanitizeText(rawPatch.name, 80);
      if (typeof rawPatch.phone === 'string') cleanPatch.phone = sanitizeText(rawPatch.phone, 20);
      if (typeof rawPatch.bio === 'string') cleanPatch.bio = sanitizeText(rawPatch.bio, 300);
      if (typeof rawPatch.universityOrWorkplace === 'string') {
        cleanPatch.universityOrWorkplace = sanitizeText(rawPatch.universityOrWorkplace, 120);
      }
      await setDoc(userRef, cleanPatch, { merge: true });
      if (typeof cleanPatch.name === 'string' && cleanPatch.name && auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: cleanPatch.name });
      }
      showToast('Profile updated', 'success');
    },
    [userEmailLower, userProfile?.docId, showToast]
  );

  const toggleSaved = useCallback((listingId: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(listingId);
      const next = exists ? prev.filter((id) => id !== listingId) : [...prev, listingId];
      localStorage.setItem('roomee_saved_ids', JSON.stringify(next));
      return next;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setFilters((prev) => ({
      ...DEFAULT_FILTERS,
      selectedCity: prev.selectedCity,
    }));
  }, []);

  // Derive live notifications from bookings, messages, announcements, and new verified stays
  const notifications = useMemo<AppNotification[]>(() => {
    const items: AppNotification[] = [];

    if (notificationPrefs.updates) {
      announcements.forEach((a) => {
        if (a.createdAt <= clearedBefore) return;
        const id = `ann_${a.id}`;
        items.push({
          id,
          title: a.title,
          body: a.message,
          category: 'Updates',
          createdAt: a.createdAt || Date.now(),
          targetPropertyId: a.targetPropertyId,
          read: readNotifIds.includes(id),
        });
      });
    }

    if (notificationPrefs.bookings && userEmailLower) {
      visitRequests.slice(0, 20).forEach((vr) => {
        const ts = vr.updatedAt || vr.createdAt;
        if (ts <= clearedBefore) return;
        const id = `vr_${vr.id}_${vr.status}_${ts}`;
        const isHost = vr.ownerEmail === userEmailLower;
        items.push({
          id,
          title: isHost
            ? `New ${vr.bookingType}: ${vr.propertyTitle}`
            : `${vr.bookingType} · ${vr.status}`,
          body: isHost
            ? `${vr.requesterName || vr.requesterEmail} requested ${vr.propertyTitle}`
            : `${vr.propertyTitle} (${vr.locality}) is ${vr.status}`,
          category: 'Bookings',
          createdAt: ts,
          targetPropertyId: vr.propertyId,
          targetTab: vr.bookingType === 'Callback Request' ? 'inbox' : 'bookings',
          read: readNotifIds.includes(id),
        });
      });
    }

    if (notificationPrefs.messages && userEmailLower) {
      // Latest incoming message per thread
      const latestByThread = new Map<string, ChatMessage>();
      messages.forEach((m) => {
        if (m.senderEmail === userEmailLower) return;
        const key = `${m.propertyId}__${m.finderEmail}`;
        const existing = latestByThread.get(key);
        if (!existing || m.timestamp > existing.timestamp) {
          latestByThread.set(key, m);
        }
      });
      latestByThread.forEach((m, key) => {
        if (m.timestamp <= clearedBefore) return;
        const prop = listingsById.get(m.propertyId);
        const id = `msg_${key}_${m.timestamp}`;
        items.push({
          id,
          title: `Message from ${m.senderEmail.split('@')[0]}`,
          body: `${prop ? prop.title + ': ' : ''}${m.text}`,
          category: 'Messages',
          createdAt: m.timestamp,
          targetTab: 'inbox',
          targetChat: {
            propertyId: m.propertyId,
            finderEmail: m.finderEmail,
            ownerEmail: m.ownerEmail,
          },
          read: readNotifIds.includes(id),
        });
      });
    }

    if (notificationPrefs.newStays) {
      listings.slice(0, 4).forEach((l, idx) => {
        const id = `stay_${l.id}`;
        const ts = Date.now() - (idx + 1) * 3_600_000;
        if (ts <= clearedBefore) return;
        items.push({
          id,
          title: l.isVerified ? `Verified Stay: ${l.title}` : `Featured Stay: ${l.title}`,
          body: `${l.locality} · ₹${l.rentPerMonth.toLocaleString('en-IN')}/mo`,
          category: 'New Stays',
          createdAt: ts,
          targetPropertyId: l.id,
          read: readNotifIds.includes(id),
        });
      });
    }

    return items.sort((a, b) => b.createdAt - a.createdAt);
  }, [
    announcements,
    visitRequests,
    messages,
    listings,
    listingsById,
    userEmailLower,
    readNotifIds,
    clearedBefore,
    notificationPrefs,
  ]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = useCallback((id: string) => {
    setReadNotifIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      localStorage.setItem('roomee_read_notifs', JSON.stringify(next));
      return next;
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    const allIds = notifications.map((n) => n.id);
    setReadNotifIds((prev) => {
      const merged = Array.from(new Set([...prev, ...allIds]));
      localStorage.setItem('roomee_read_notifs', JSON.stringify(merged));
      return merged;
    });
    showToast('All alerts marked as read', 'info');
  }, [notifications, showToast]);

  const clearAllNotifications = useCallback(() => {
    const now = Date.now();
    setClearedBefore(now);
    localStorage.setItem('roomee_notifs_cleared_before', String(now));
    showToast('Notifications cleared', 'info');
  }, [showToast]);

  const value: RoomeeContextValue = {
    themeMode,
    resolvedTheme,
    setThemeMode,
    language,
    setLanguage,
    authReady,
    firebaseUser,
    userProfile,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerification,
    refreshAuthUser,
    signOutUser,
    updateUserProfile,
    listings,
    listingsById,
    listingsLoading,
    listingsError,
    hasMoreListingsFromServer,
    loadingMoreListings,
    loadMoreListings,
    refreshListings,
    visitRequests,
    messages,
    announcements,
    adminUsers,
    savedIds,
    toggleSaved,
    filters,
    setFilters,
    resetFilters,
    userCoords,
    setUserCoords,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
    notificationPrefs,
    setNotificationPrefs,
    toasts,
    showToast,
  };

  return <RoomeeContext.Provider value={value}>{children}</RoomeeContext.Provider>;
};

export function useRoomee(): RoomeeContextValue {
  const ctx = useContext(RoomeeContext);
  if (!ctx) throw new Error('useRoomee must be used inside RoomeeProvider');
  return ctx;
}
