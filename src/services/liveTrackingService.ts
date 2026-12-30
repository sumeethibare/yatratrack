import { supabase } from '@/lib/supabase';
import type { BusCurrentState } from '@/types';
import type { RealtimeChannel } from '@supabase/supabase-js';

/**
 * Fetches the current live tracking state for a specific bus.
 * Returns null if no live tracking data exists.
 */
export async function fetchBusCurrentState(busId: string): Promise<BusCurrentState | null> {
  const { data, error } = await supabase
    .from('bus_current_state')
    .select('*')
    .eq('bus_id', busId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching bus current state:', error);
    throw error;
  }
  return data;
}

/**
 * Subscribes to insert and update events on bus_current_state for a specific bus.
 */
export function subscribeToBusLocation(
  busId: string,
  onUpdate: (state: BusCurrentState) => void,
  onStatusChange: (status: string, error?: Error) => void
): RealtimeChannel {
  return supabase
    .channel(`bus-location:${busId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'bus_current_state',
        filter: `bus_id=eq.${busId}`,
      },
      (payload) => {
        if (payload.new && Object.keys(payload.new).length > 0) {
          onUpdate(payload.new as BusCurrentState);
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'bus_current_state',
        filter: `bus_id=eq.${busId}`,
      },
      (payload) => {
        if (payload.new && Object.keys(payload.new).length > 0) {
          onUpdate(payload.new as BusCurrentState);
        }
      }
    )
    .subscribe((status, err) => {
      onStatusChange(status, err || undefined);
    });
}

/**
 * Safely removes a subscription channel.
 */
export function unsubscribeFromBusLocation(channel: RealtimeChannel | null) {
  if (channel) {
    void supabase.removeChannel(channel);
  }
}
