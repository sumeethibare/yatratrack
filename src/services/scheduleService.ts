import { supabase } from '@/lib/supabase';
import type { BusSchedule } from '@/types';

export async function getSchedulesByRoute(routeId: string): Promise<BusSchedule[]> {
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
      buses (
        bus_number,
        display_name
      )
    `)
    .eq('route_id', routeId)
    .eq('is_active', true)
    .order('departure_time', { ascending: true });

  if (error) {
    console.error('Error fetching schedules by route:', error);
    throw new Error("Couldn't load schedule information.");
  }

  if (!data) return [];

  return data.map((item) => {
    const busInfo = item.buses as { bus_number: string; display_name: string | null } | null;
    return {
      id: item.id,
      routeId: item.route_id,
      busId: item.bus_id,
      busNumber: busInfo?.bus_number,
      busDisplayName: busInfo?.display_name,
      departureTime: item.departure_time,
      arrivalTime: item.arrival_time,
      arrivalDayOffset: item.arrival_day_offset ?? 0,
      serviceDays: item.service_days || [],
      platform: item.platform,
      isActive: item.is_active,
    };
  });
}

export async function getSchedulesByBus(busId: string): Promise<BusSchedule[]> {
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
      is_active
    `)
    .eq('bus_id', busId)
    .eq('is_active', true)
    .order('departure_time', { ascending: true });

  if (error) {
    console.error('Error fetching schedules by bus:', error);
    throw new Error("Couldn't load schedule information.");
  }

  if (!data) return [];

  return data.map((item) => ({
    id: item.id,
    routeId: item.route_id,
    busId: item.bus_id,
    departureTime: item.departure_time,
    arrivalTime: item.arrival_time,
    arrivalDayOffset: item.arrival_day_offset ?? 0,
    serviceDays: item.service_days || [],
    platform: item.platform,
    isActive: item.is_active,
  }));
}
