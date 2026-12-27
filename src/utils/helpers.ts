import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase/config';
import type { Listing, RoomType } from '../types/roomee';
import { isSafeHttpUrl } from './security';

export interface JharkhandDistrict {
  name: string;
  lat: number;
  lng: number;
  subtitle: string;
  aliases?: string[];
}

export const JHARKHAND_DISTRICTS: JharkhandDistrict[] = [
  {
    name: 'Bokaro',
    lat: 23.6693,
    lng: 86.1511,
    subtitle: 'Bokaro Steel City · Chas',
    aliases: ['bokaro steel city', 'chas', 'bs city', 'phuskro', 'bermo'],
  },
  {
    name: 'Chatra',
    lat: 24.206,
    lng: 84.8724,
    subtitle: 'Jharkhand',
    aliases: ['itkhori', 'simaria', 'hunterganj'],
  },
  {
    name: 'Deoghar',
    lat: 24.4828,
    lng: 86.7019,
    subtitle: 'Deoghar · Jasidih · Madhupur',
    aliases: ['jasidih', 'madhupur', 'baidyanath'],
  },
  {
    name: 'Dhanbad',
    lat: 23.7957,
    lng: 86.4304,
    subtitle: 'Hirapur · Saraidhela · Jharia',
    aliases: ['hirapur', 'saraidhela', 'jharia', 'katras', 'sindri', 'govindpur'],
  },
  {
    name: 'Dumka',
    lat: 24.2676,
    lng: 87.2496,
    subtitle: 'Jharkhand',
    aliases: ['basukinath', 'jarmundi'],
  },
  {
    name: 'East Singhbhum',
    lat: 22.8046,
    lng: 86.2029,
    subtitle: 'Jamshedpur · Sakchi · Bistupur',
    aliases: ['jamshedpur', 'tatanagar', 'sakchi', 'bistupur', 'mango', 'telco', 'ghatshila'],
  },
  {
    name: 'Garhwa',
    lat: 24.1604,
    lng: 83.8065,
    subtitle: 'Garhwa · Nagar Untari',
    aliases: ['nagar untari', 'bhawanathpur', 'majhiaon'],
  },
  {
    name: 'Giridih',
    lat: 24.1872,
    lng: 86.3082,
    subtitle: 'Giridih · Pachamba · Bagodar',
    aliases: ['pachamba', 'bagodar', 'suriya', 'dumri', 'jamua'],
  },
  {
    name: 'Godda',
    lat: 24.8286,
    lng: 87.2135,
    subtitle: 'Jharkhand',
    aliases: ['mahagama', 'pathargama'],
  },
  {
    name: 'Gumla',
    lat: 23.0439,
    lng: 84.5389,
    subtitle: 'Jharkhand',
    aliases: ['sisai', 'ghaghra', 'basia'],
  },
  {
    name: 'Hazaribagh',
    lat: 23.9924,
    lng: 85.3637,
    subtitle: 'Matwari · Korrah · Babu Gaon',
    aliases: ['hazratbagh', 'matwari', 'korrah', 'babu gaon', 'barhi', 'ichak', 'hirabag'],
  },
  {
    name: 'Jamtara',
    lat: 23.9628,
    lng: 86.8038,
    subtitle: 'Jamtara · Mihijam',
    aliases: ['mihijam', 'nala', 'narayanpur'],
  },
  {
    name: 'Khunti',
    lat: 23.0715,
    lng: 85.2784,
    subtitle: 'Jharkhand',
    aliases: ['torpa', 'murhu', 'karra'],
  },
  {
    name: 'Koderma',
    lat: 24.4673,
    lng: 85.5936,
    subtitle: 'Jhumri Telaiya · Koderma',
    aliases: ['jhumri telaiya', 'telaiya', 'domchanch', 'jainagar'],
  },
  {
    name: 'Latehar',
    lat: 23.7441,
    lng: 84.4998,
    subtitle: 'Latehar · Chandwa',
    aliases: ['chandwa', 'barwadih', 'netarhat'],
  },
  {
    name: 'Lohardaga',
    lat: 23.4337,
    lng: 84.682,
    subtitle: 'Jharkhand',
    aliases: ['kuru', 'senaha'],
  },
  {
    name: 'Pakur',
    lat: 24.6335,
    lng: 87.8489,
    subtitle: 'Jharkhand',
    aliases: ['maheshpur', 'pakuria'],
  },
  {
    name: 'Palamu',
    lat: 24.0419,
    lng: 84.0715,
    subtitle: 'Medininagar · Daltonganj',
    aliases: ['medininagar', 'daltonganj', 'bishrampur', 'hussainabad', 'japla'],
  },
  {
    name: 'Ramgarh',
    lat: 23.6305,
    lng: 85.5126,
    subtitle: 'Ramgarh Cantt · Patratu',
    aliases: ['ramgarh cantt', 'patratu', 'rajrappa', 'gola', 'barkakana'],
  },
  {
    name: 'Ranchi',
    lat: 23.3441,
    lng: 85.3096,
    subtitle: 'Lalpur · Morabadi · Bariatu',
    aliases: ['lalpur', 'morabadi', 'bariatu', 'kanke', 'doranda', 'harmu', 'hatia', 'namkum', 'kokar'],
  },
  {
    name: 'Sahibganj',
    lat: 25.2425,
    lng: 87.6416,
    subtitle: 'Sahibganj · Rajmahal',
    aliases: ['rajmahal', 'barharwa', 'pakur road'],
  },
  {
    name: 'Seraikela Kharsawan',
    lat: 22.7005,
    lng: 85.9301,
    subtitle: 'Adityapur · Gamharia · Seraikela',
    aliases: ['seraikela', 'kharsawan', 'adityapur', 'gamharia', 'chandil'],
  },
  {
    name: 'Simdega',
    lat: 22.6156,
    lng: 84.5023,
    subtitle: 'Jharkhand',
    aliases: ['kolebira', 'thethaitangar'],
  },
  {
    name: 'West Singhbhum',
    lat: 22.5562,
    lng: 85.8041,
    subtitle: 'Chaibasa · Chakradharpur',
    aliases: ['chaibasa', 'chakradharpur', 'noamundi', 'manoharpur'],
  },
];

export const CITY_LOCALITY_SUGGESTIONS = JHARKHAND_DISTRICTS;

export const AMENITIES_OPTIONS = [
  'Wi-Fi',
  'AC',
  'Attached Bath',
  'Study Table',
  '24x7 Water',
  'Power Backup',
  'Food / Mess',
  'Laundry',
  'CCTV Security',
  'Parking',
  'Balcony',
  'RO Water',
  'Geyser',
  'Furnished',
];

export const ROOM_TYPES: RoomType[] = ['Single Bed', 'Double Bed', '1BHK', '2BHK', '3BHK'];

export function isFlatType(roomType: string): boolean {
  const lower = roomType.toLowerCase();
  return (
    roomType === '1BHK' ||
    roomType === '2BHK' ||
    roomType === '3BHK' ||
    lower.includes('flat')
  );
}

export function isFullListing(listing: Pick<Listing, 'roomsAvailable' | 'availableInDays'>): boolean {
  return (listing.roomsAvailable ?? 0) <= 0 && (listing.availableInDays ?? 0) <= 0;
}

export function parseImageUrls(listing: Pick<Listing, 'imageUrl' | 'imageUrls'>): string[] {
  const urls: string[] = [];
  if (listing.imageUrls) {
    listing.imageUrls
      .split(',')
      .map((u) => u.trim())
      .filter((u) => isSafeHttpUrl(u))
      .forEach((u) => {
        if (!urls.includes(u)) urls.push(u);
      });
  }
  if (listing.imageUrl && isSafeHttpUrl(listing.imageUrl)) {
    const trimmed = listing.imageUrl.trim();
    if (!urls.includes(trimmed)) {
      urls.unshift(trimmed);
    }
  }
  return urls;
}

export function parseAmenities(amenitiesStr: string): string[] {
  if (!amenitiesStr) return [];
  return amenitiesStr
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  if (!lat1 || !lng1 || !lat2 || !lng2) return 999;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function listingMatchesCity(
  listing: Pick<Listing, 'locality' | 'title' | 'description' | 'lat' | 'lng'>,
  cityName: string
): boolean {
  const normalized = cityName.trim().toLowerCase();
  if (!normalized || normalized === 'all locations' || normalized === 'current location') {
    return true;
  }
  const hay = `${listing.locality} ${listing.title} ${listing.description}`.toLowerCase();
  const cityEntry = JHARKHAND_DISTRICTS.find((c) => c.name.toLowerCase() === normalized);
  const textMatch = hay.includes(normalized);
  const aliasMatch = cityEntry?.aliases?.some((a) => hay.includes(a)) ?? false;
  const nearHub =
    cityEntry && listing.lat && listing.lng
      ? haversineKm(cityEntry.lat, cityEntry.lng, listing.lat, listing.lng) <= 45
      : false;
  return textMatch || aliasMatch || nearHub;
}

export function countListingsByCity(
  listings: Array<Pick<Listing, 'locality' | 'title' | 'description' | 'lat' | 'lng'>>
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const city of JHARKHAND_DISTRICTS) {
    counts[city.name] = 0;
  }

  for (const item of listings) {
    const locLower = (item.locality || '').toLowerCase();
    const hay = `${item.locality} ${item.title} ${item.description}`.toLowerCase();

    // Prefer direct match in locality first, then title/description, then nearest within 45km
    let matched = JHARKHAND_DISTRICTS.find(
      (c) =>
        locLower.includes(c.name.toLowerCase()) ||
        (c.aliases?.some((a) => locLower.includes(a)) ?? false)
    );

    if (!matched) {
      matched = JHARKHAND_DISTRICTS.find(
        (c) =>
          hay.includes(c.name.toLowerCase()) ||
          (c.aliases?.some((a) => hay.includes(a)) ?? false)
      );
    }

    if (!matched && item.lat && item.lng) {
      let bestDist = 45;
      for (const c of JHARKHAND_DISTRICTS) {
        const d = haversineKm(c.lat, c.lng, item.lat, item.lng);
        if (d <= bestDist) {
          bestDist = d;
          matched = c;
        }
      }
    }

    if (matched) {
      counts[matched.name] = (counts[matched.name] || 0) + 1;
    }
  }

  return counts;
}

export function generateBookingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'RM-';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function formatRelativeTime(ms: number): string {
  if (!ms) return 'Just now';
  const diff = Date.now() - ms;
  if (diff < 60_000) return 'Just now';
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export interface CompressedImageResult {
  blob: Blob;
  contentType: 'image/webp' | 'image/jpeg';
  extension: 'webp' | 'jpg';
}

function encodeCanvasBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/webp' | 'image/jpeg',
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function compressImageToWebpBlob(
  file: File,
  maxDim = 1440,
  quality = 0.8
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = async () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      try {
        const webpBlob = await encodeCanvasBlob(canvas, 'image/webp', quality);
        if (webpBlob && webpBlob.type === 'image/webp') {
          resolve({ blob: webpBlob, contentType: 'image/webp', extension: 'webp' });
          return;
        }
        const jpegBlob = await encodeCanvasBlob(canvas, 'image/jpeg', 0.82);
        if (jpegBlob) {
          resolve({ blob: jpegBlob, contentType: 'image/jpeg', extension: 'jpg' });
        } else {
          reject(new Error('Image compression failed'));
        }
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Image compression failed'));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to read image file'));
    };
    img.src = url;
  });
}

export async function compressImageToJpegBlob(file: File, maxDim = 1440, quality = 0.82): Promise<Blob> {
  const result = await compressImageToWebpBlob(file, maxDim, quality);
  return result.blob;
}

export async function uploadListingPhotos(
  files: File[],
  ownerEmail: string,
  onProgress?: (done: number, total: number) => void
): Promise<string[]> {
  const limited = files
    .filter((f) => f.type.startsWith('image/'))
    .slice(0, 5);
  if (limited.length === 0) return [];

  const safeEmail = (ownerEmail || 'host').toLowerCase().replace(/[^a-z0-9._-]/g, '_');
  const batchStamp = Date.now();
  let completed = 0;

  return Promise.all(
    limited.map(async (file, i) => {
      const { blob, contentType, extension } = await compressImageToWebpBlob(file);
      const storagePath = `listings/${safeEmail}/${batchStamp}_${i}.${extension}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, blob, {
        contentType,
        cacheControl: 'public,max-age=31536000,immutable',
      });
      const downloadUrl = await getDownloadURL(storageRef);
      completed += 1;
      onProgress?.(completed, limited.length);
      return downloadUrl;
    })
  );
}
