import { supabase } from '@/lib/supabase';
import type { BusRouteProgress, BusStopPrediction } from '@/types';
import type { RealtimeChannel } from '@supabase/supabase-js';

/**
 * Fetches the current route progress for a specific bus.
 */
export async function fetchBusRouteProgress(busId: string): Promise<BusRouteProgress | null> {
  const { data, error } = await supabase
    .from('bus_route_progress')
    .select('*')
    .eq('bus_id', busId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching bus route progress:', error);
    throw error;
  }
  return data as BusRouteProgress | null;
}

/**
 * Fetches all stop arrival predictions for a specific bus.
 */
export async function fetchBusStopPredictions(busId: string): Promise<BusStopPrediction[]> {
  const { data, error } = await supabase
    .from('bus_stop_predictions')
    .select('*')
    .eq('bus_id', busId);

  if (error) {
    console.error('Error fetching bus stop predictions:', error);
    throw error;
  }
  return (data ?? []) as BusStopPrediction[];
}

/**
 * Subscribes to realtime updates for both bus progress and stop predictions.
 */
export function subscribeToBusProgressAndPredictions(
  busId: string,
  onProgressUpdate: (progress: BusRouteProgress) => void,
  onPredictionsUpdate: () => void,
  onStatusChange: (status: string, error?: Error) => void
): RealtimeChannel {
  return supabase
    .channel(`bus-progress:${busId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'bus_route_progress',
        filter: `bus_id=eq.${busId}`,
      },
      (payload) => {
        if (payload.new && Object.keys(payload.new).length > 0) {
          onProgressUpdate(payload.new as BusRouteProgress);
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'bus_stop_predictions',
        filter: `bus_id=eq.${busId}`,
      },
      () => {
        onPredictionsUpdate();
      }
    )
    .subscribe((status, err) => {
      onStatusChange(status, err || undefined);
    });
}

/**
 * Safely removes a subscription channel.
 */
export function unsubscribeFromBusProgress(channel: RealtimeChannel | null) {
  if (channel) {
    void supabase.removeChannel(channel);
  }
}
