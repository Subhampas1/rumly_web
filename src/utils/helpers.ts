import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase/config';
import type { Listing, RoomType } from '../types/roomee';

export const CITY_LOCALITY_SUGGESTIONS: Array<{
  name: string;
  lat: number;
  lng: number;
  subtitle: string;
}> = [
  { name: 'Hazratbagh', lat: 23.9924, lng: 85.3637, subtitle: 'Popular Student Hub' },
  { name: 'Hazaribagh', lat: 23.9924, lng: 85.3637, subtitle: 'Town Center & College Road' },
  { name: 'Matwari', lat: 23.9961, lng: 85.3712, subtitle: 'Coaching & Hostel Zone' },
  { name: 'Korrah', lat: 24.0012, lng: 85.3794, subtitle: 'Quiet Residential Area' },
  { name: 'Babu Gaon', lat: 23.9875, lng: 85.3584, subtitle: 'Near St. Columba’s' },
  { name: 'Ranchi', lat: 23.3441, lng: 85.3096, subtitle: 'Lalpur · Morabadi · Bariatu' },
  { name: 'Delhi', lat: 28.6139, lng: 77.209, subtitle: 'North Campus · Laxmi Nagar · Saket' },
  { name: 'Kota', lat: 25.2138, lng: 75.8648, subtitle: 'Vigyan Nagar · Talwandi · Coral Park' },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, subtitle: 'Koramangala · BTM · HSR Layout' },
  { name: 'Pune', lat: 18.5204, lng: 73.8567, subtitle: 'Kothrud · Viman Nagar · Wakad' },
  { name: 'Patna', lat: 25.5941, lng: 85.1376, subtitle: 'Boring Road · Kankarbagh' },
  { name: 'Noida', lat: 28.5355, lng: 77.391, subtitle: 'Sector 62 · Sector 18' },
];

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
      .filter((u) => u.startsWith('http://') || u.startsWith('https://') || u.startsWith('/'))
      .forEach((u) => {
        if (!urls.includes(u)) urls.push(u);
      });
  }
  if (listing.imageUrl && (listing.imageUrl.startsWith('http://') || listing.imageUrl.startsWith('https://') || listing.imageUrl.startsWith('/'))) {
    if (!urls.includes(listing.imageUrl)) {
      urls.unshift(listing.imageUrl);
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

export async function compressImageToJpegBlob(file: File, maxDim = 1440, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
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
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('JPEG compression failed'));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to read image file'));
    };
    img.src = url;
  });
}

export async function uploadListingPhotos(
  files: File[],
  ownerEmail: string,
  onProgress?: (done: number, total: number) => void
): Promise<string[]> {
  const limited = files.slice(0, 5);
  const safeEmail = (ownerEmail || 'host').toLowerCase().replace(/[^a-z0-9@._-]/g, '_');
  const uploaded: string[] = [];
  for (let i = 0; i < limited.length; i++) {
    const blob = await compressImageToJpegBlob(limited[i]);
    const path = `listings/${safeEmail}/${Date.now()}_${i}.jpg`;
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
    const downloadUrl = await getDownloadURL(storageRef);
    uploaded.push(downloadUrl);
    onProgress?.(i + 1, limited.length);
  }
  return uploaded;
}
