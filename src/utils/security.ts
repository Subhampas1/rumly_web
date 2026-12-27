const FIRESTORE_IN_QUERY_LIMIT = 10;

export function isSafeHttpUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith('/')) {
    return !value.startsWith('//');
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeText(raw: string, maxLength = 500): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeSearchInput(raw: string, maxLength = 100): string {
  return sanitizeText(raw, maxLength).toLowerCase();
}

export function sanitizePhoneForTel(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, '');
  if (cleaned.length < 7 || cleaned.length > 16) return '';
  return cleaned;
}

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeEmailCandidates(candidates: string[]): string[] {
  const unique = new Set<string>();
  for (const item of candidates) {
    const trimmed = item.trim();
    if (trimmed && trimmed.includes('@') && trimmed.length <= 254) {
      unique.add(trimmed);
    }
    if (unique.size >= FIRESTORE_IN_QUERY_LIMIT) break;
  }
  return Array.from(unique);
}

export function buildSafeGoogleMapsUrl(lat: number, lng: number): string {
  const safeLat = clampNumber(lat, -90, 90, 23.9924);
  const safeLng = clampNumber(lng, -180, 180, 85.3637);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${safeLat},${safeLng}`)}`;
}
