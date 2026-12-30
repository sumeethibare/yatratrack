import { supabase } from '@/lib/supabase';
import type { ServiceAlert } from '@/types';

/**
 * Fetch all active service alerts from Supabase.
 * RLS policies on the database ensure only active alerts within their start/ends period are visible.
 */
export async function fetchActiveAlerts(): Promise<ServiceAlert[]> {
  const { data, error } = await supabase
    .from('service_alerts')
    .select(`
      id,
      route_id,
      bus_id,
      alert_type,
      severity,
      title,
      message,
      starts_at,
      ends_at,
      is_active,
      created_at,
      routes (
        id,
        route_name,
        route_code
      ),
      buses (
        id,
        bus_number,
        display_name
      )
    `);

  if (error) {
    console.error('Error fetching active service alerts:', error);
    throw new Error(error.message || "Couldn't load service alerts.");
  }

  return (data || []) as unknown as ServiceAlert[];
}

/**
 * Fetch the count of active service alerts using a lightweight HEAD query.
 */
export async function fetchActiveAlertsCount(): Promise<number> {
  const { count, error } = await supabase
    .from('service_alerts')
    .select('*', { count: 'exact', head: true });

  if (error) {
    console.error('Error fetching active alerts count:', error);
    return 0;
  }

  return count || 0;
}
