import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';

const CACHE_KEY = '@yatratrack/timetable:v1';
const CACHE_VERSION = 'v1';

const isServer = Platform.OS === 'web' && typeof window === 'undefined';

export interface CachedSchedule {
  id: string;
  routeId: string;
  routeName: string;
  busId: string;
  busNumber: string;
  departureTime: string;
  arrivalTime: string;
  arrivalDayOffset: number;
  serviceDays: number[];
  platform: string | null;
}

export interface TimetableCacheData {
  version: string;
  cachedAt: string;
  schedules: CachedSchedule[];
}

/**
 * Validates parsed cache data to ensure schema conformity and prevent runtime crashes.
 */
export function validateCacheData(data: unknown): data is TimetableCacheData {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  if (candidate.version !== CACHE_VERSION) return false;
  if (typeof candidate.cachedAt !== 'string' || Number.isNaN(Date.parse(candidate.cachedAt))) {
    return false;
  }
  if (!Array.isArray(candidate.schedules)) return false;

  for (const raw of candidate.schedules) {
    if (!raw || typeof raw !== 'object') return false;
    const s = raw as Record<string, unknown>;
    if (typeof s.id !== 'string' || s.id.trim() === '') return false;
    if (typeof s.routeId !== 'string' || s.routeId.trim() === '') return false;
    if (typeof s.routeName !== 'string' || s.routeName.trim() === '') return false;
    if (typeof s.busId !== 'string' || s.busId.trim() === '') return false;
    if (typeof s.busNumber !== 'string' || s.busNumber.trim() === '') return false;
    if (typeof s.departureTime !== 'string' || s.departureTime.trim() === '') return false;
    if (typeof s.arrivalTime !== 'string' || s.arrivalTime.trim() === '') return false;
    if (typeof s.arrivalDayOffset !== 'number' || ![0, 1].includes(s.arrivalDayOffset)) {
      return false;
    }
    if (
      !Array.isArray(s.serviceDays) ||
      !s.serviceDays.every((day) => typeof day === 'number' && day >= 0 && day <= 6)
    ) {
      return false;
    }
    if (s.platform !== null && typeof s.platform !== 'string') return false;
  }

  return true;
}

/**
 * Retrieves the cached timetable from AsyncStorage.
 * Discards corrupted cache data safely.
 */
export async function getCachedTimetable(): Promise<TimetableCacheData | null> {
  if (isServer) return null;

  try {
    const jsonValue = await AsyncStorage.getItem(CACHE_KEY);
    if (!jsonValue) return null;

    const data: unknown = JSON.parse(jsonValue);
    if (validateCacheData(data)) {
      return data;
    }
    console.warn('Invalid or corrupted timetable cache detected. Discarding.');
    await AsyncStorage.removeItem(CACHE_KEY);
    return null;
  } catch (error) {
    console.error('Error reading timetable cache:', error);
    return null;
  }
}

/**
 * Saves a list of schedules into the local cache.
 */
export async function saveCachedTimetable(
  schedules: CachedSchedule[]
): Promise<TimetableCacheData> {
  const cacheData: TimetableCacheData = {
    version: CACHE_VERSION,
    cachedAt: new Date().toISOString(),
    schedules,
  };
  if (!isServer) {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
  }
  return cacheData;
}

/**
 * Queries Supabase for all active schedules on active routes and buses,
 * saves them locally to AsyncStorage, and returns the cached object.
 */
export async function fetchAndCacheTimetable(): Promise<TimetableCacheData> {
  const { data, error } = await supabase
    .from('schedules')
    .select(`
      id,
      route_id,
      bus_id,
      departure_time,
      arrival_time,
      arrival_day_offset,
      service_days,
      platform,
      is_active,
      routes (
        route_name,
        is_active
      ),
      buses (
        bus_number,
        is_active
      )
    `)
    .eq('is_active', true);

  if (error) {
    console.error('Error fetching schedules for caching:', error);
    throw new Error('Could not fetch remote timetable.');
  }

  if (!data) {
    return saveCachedTimetable([]);
  }

  const activeSchedules = data.filter((item) => {
    const routeInfo = item.routes as { route_name: string; is_active: boolean } | null;
    const busInfo = item.buses as { bus_number: string; is_active: boolean } | null;
    return routeInfo?.is_active && busInfo?.is_active;
  });

  const schedules: CachedSchedule[] = activeSchedules.map((item) => {
    const routeInfo = item.routes as { route_name: string } | null;
    const busInfo = item.buses as { bus_number: string } | null;
    return {
      id: item.id,
      routeId: item.route_id,
      routeName: routeInfo?.route_name || 'Unknown Route',
      busId: item.bus_id,
      busNumber: busInfo?.bus_number || 'Unknown Bus',
      departureTime: item.departure_time,
      arrivalTime: item.arrival_time,
      arrivalDayOffset: item.arrival_day_offset ?? 0,
      serviceDays: item.service_days || [],
      platform: item.platform,
    };
  });

  return saveCachedTimetable(schedules);
}
