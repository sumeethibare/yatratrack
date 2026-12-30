export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  if (typeof error === 'string' && error.trim().length > 0) {
    return error;
  }
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim().length > 0) {
      return message;
    }
  }
  return fallback;
}

export function normalizeSearchText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    (lat !== 0 || lng !== 0)
  );
}

/**
 * Formats an ISO timestamp string into a localized clock time (e.g. "08:30:12 AM").
 */
export function formatClockTime(isoString: string, includeSeconds = true): string {
  if (!isoString) return 'Unknown';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Unknown';

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    ...(includeSeconds ? { second: '2-digit' } : {}),
  });
}

/**
 * Formats an ISO timestamp string into a short readable date + time.
 */
export function formatDateTime(isoString: string | null): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Formats a PostgreSQL 'time' string (e.g. '08:00:00') into '8:00 AM'.
 */
export function formatScheduleTime(timeStr: string): string {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;

  const parsedHours = parseInt(parts[0], 10);
  if (Number.isNaN(parsedHours)) return timeStr;

  const minutes = parts[1];
  const ampm = parsedHours >= 12 ? 'PM' : 'AM';
  const hours = parsedHours % 12 || 12;

  return `${hours}:${minutes} ${ampm}`;
}

/**
 * Formats service day numbers (0 = Sun .. 6 = Sat) into a concise label.
 */
export function formatServiceDays(days: number[]): string {
  if (!days || days.length === 0) return 'No operating days';
  const uniqueSorted = Array.from(new Set(days)).sort((a, b) => a - b);

  if (uniqueSorted.length === 7) return 'Daily';
  if (uniqueSorted.length === 5 && uniqueSorted.every((d, i) => d === i + 1)) return 'Mon – Fri';
  if (uniqueSorted.length === 2 && uniqueSorted[0] === 0 && uniqueSorted[1] === 6) return 'Weekends';

  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return uniqueSorted.map((d) => names[d] ?? '').filter(Boolean).join(', ');
}

export function getCardinalDirection(heading: number | null | undefined): string {
  if (heading === null || heading === undefined || !Number.isFinite(heading)) {
    return 'Unknown';
  }
  const normalized = ((heading % 360) + 360) % 360;
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(normalized / 45) % 8;
  return directions[index];
}

export function formatRelativeAge(isoString: string | null | undefined): string {
  if (!isoString) return 'Unknown';
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return 'Unknown';

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}
