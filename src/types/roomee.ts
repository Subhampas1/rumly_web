export type UserRole = 'Room Finder' | 'Room Lister' | 'Admin';

export type RoomType = 'Single Bed' | 'Double Bed' | '1BHK' | '2BHK' | '3BHK';

export type GenderAllowed = 'All' | 'Boys' | 'Girls';

export type BookingType = 'Schedule Visit' | 'Book Room' | 'Callback Request';

export type BookingStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type AppLanguage = 'en' | 'hi';

export type MainTab = 'explore' | 'bookings' | 'inbox' | 'profile';

export interface UserProfile {
  docId?: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  bio: string;
  gender: string;
  universityOrWorkplace: string;
  fcmToken?: string;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  locality: string;
  rentPerMonth: number;
  deposit: number;
  roomType: RoomType;
  roomsAvailable: number;
  availableInDays: number;
  genderAllowed: GenderAllowed;
  amenities: string; // comma-separated
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  lat: number;
  lng: number;
  isVerified: boolean;
  imageUrl: string;
  imageUrls: string; // comma-separated HTTPS URLs
}

export interface VisitRequest {
  id: string;
  propertyId: string;
  propertyTitle: string;
  locality: string;
  propertyImageUrl: string;
  bookingType: BookingType;
  date: string;
  timeSlot: string;
  roomsRequested: number;
  stayDurationMonths: number;
  monthlyRent: number;
  securityDeposit: number;
  notes: string;
  hostResponseNote: string;
  bookingCode: string;
  createdAt: number;
  updatedAt: number;
  status: BookingStatus;
  requesterEmail: string;
  requesterName: string;
  requesterPhone: string;
  requesterUid: string;
  ownerEmail: string;
}

export interface ChatMessage {
  id: string;
  propertyId: string;
  finderEmail: string;
  senderEmail: string;
  ownerEmail: string;
  text: string;
  timestamp: number;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  category: string;
  targetPropertyId?: string;
  createdAt: number;
  createdBy: string;
}

export type NotificationCategory = 'Bookings' | 'Messages' | 'New Stays' | 'Updates';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  createdAt: number;
  targetPropertyId?: string;
  targetTab?: MainTab;
  targetChat?: {
    propertyId: string;
    finderEmail: string;
    ownerEmail: string;
  };
  read: boolean;
}

export type SortOrder = 'recommended' | 'rent_asc' | 'rent_desc' | 'newest';

export interface FilterState {
  searchQuery: string;
  selectedCity: string;
  gender: 'All' | 'Boys' | 'Girls';
  maxBudget: number | null; // null = Any
  minBudget: number;
  roomTypes: RoomType[];
  locality: string;
  maxDistanceKm: number | null;
  sortBy: SortOrder;
  onlyVerified: boolean;
  onlyAvailable: boolean;
  onlySaved: boolean;
  amenities: string[];
}

export interface NotificationPrefs {
  bookings: boolean;
  messages: boolean;
  newStays: boolean;
  updates: boolean;
}
