import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { BusCurrentState } from '@/types';
import {
  fetchBusCurrentState,
  subscribeToBusLocation,
  unsubscribeFromBusLocation,
} from '@/services/liveTrackingService';
import { getErrorMessage, isValidCoordinate } from '@/utils/format';
import type { FreshnessStatus } from '@/utils/status';

export type { FreshnessStatus };

const STALE_THRESHOLD_MS = 30_000;
const MAX_CLOCK_SKEW_MS = 60_000; // Tolerate up to 60s ahead if device clock lags server

function computeFreshness(loc: BusCurrentState | null, subStatus: string): FreshnessStatus {
  if (!loc) return 'none';
  if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') return 'reconnecting';

  const recordedTime = new Date(loc.recorded_at).getTime();
  if (Number.isNaN(recordedTime)) return 'stale';

  const diff = Date.now() - recordedTime;
  // Treat small negative diffs (device clock behind server) as live
  if (diff <= STALE_THRESHOLD_MS && diff >= -MAX_CLOCK_SKEW_MS) {
    return 'live';
  }
  return 'stale';
}

export function useBusLiveLocation(busId: string | undefined, routeId: string | undefined) {
  const [location, setLocation] = useState<BusCurrentState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>('CLOSED');
  const [freshnessStatus, setFreshnessStatus] = useState<FreshnessStatus>('none');
  const [retryCount, setRetryCount] = useState<number>(0);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const requestIdRef = useRef(0);

  const fetchData = useCallback(async () => {
    if (!busId || !routeId) return;

    const currentRequestId = ++requestIdRef.current;
    try {
      const state = await fetchBusCurrentState(busId);
      if (currentRequestId !== requestIdRef.current) return;

      if (
        state &&
        state.bus_id === busId &&
        state.route_id === routeId &&
        isValidCoordinate(state.latitude, state.longitude)
      ) {
        setLocation(state);
        setError(null);
      } else {
        setLocation(null);
      }
      setLoading(false);
    } catch (err) {
      if (currentRequestId !== requestIdRef.current) return;
      setError(new Error(getErrorMessage(err, 'Failed to load live location.')));
      setLoading(false);
    }
  }, [busId, routeId]);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    setRetryCount((prev) => prev + 1);
  }, []);

  // Fetch initial state and subscribe to realtime updates (per-effect cancellation flag)
  useEffect(() => {
    if (!busId || !routeId) {
      setLocation(null);
      setLoading(false);
      setError(null);
      setFreshnessStatus('none');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void fetchData();

    channelRef.current = subscribeToBusLocation(
      busId,
      (newState) => {
        if (cancelled) return;
        if (
          newState &&
          newState.bus_id === busId &&
          newState.route_id === routeId &&
          isValidCoordinate(newState.latitude, newState.longitude)
        ) {
          setLocation(newState);
          setError(null);
        }
      },
      (status, err) => {
        if (cancelled) return;
        setSubscriptionStatus(status);
        if (err) {
          console.error(`Subscription error for bus ${busId}:`, err);
        }
      }
    );

    return () => {
      cancelled = true;
      requestIdRef.current += 1; // Invalidate any in-flight fetches
      unsubscribeFromBusLocation(channelRef.current);
      channelRef.current = null;
    };
  }, [busId, routeId, retryCount, fetchData]);

  // Periodically recompute freshness status
  useEffect(() => {
    if (!location) {
      setFreshnessStatus('none');
      return;
    }

    const updateFreshness = () => {
      setFreshnessStatus(computeFreshness(location, subscriptionStatus));
    };

    updateFreshness();
    const interval = setInterval(updateFreshness, 2000);
    return () => clearInterval(interval);
  }, [location, subscriptionStatus]);

  // Refetch when returning to foreground
  useEffect(() => {
    if (!busId || !routeId) return;

    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        void fetchData();
      }
    });

    return () => subscription.remove();
  }, [busId, routeId, fetchData]);

  return {
    location,
    loading,
    error,
    freshnessStatus,
    retry: handleRetry,
    refresh: fetchData,
  };
}
