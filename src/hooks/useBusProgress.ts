import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { BusRouteProgress, BusStopPrediction, RouteStopDetail } from '@/types';
import {
  fetchBusRouteProgress,
  fetchBusStopPredictions,
  subscribeToBusProgressAndPredictions,
  unsubscribeFromBusProgress,
} from '@/services/progressService';
import { getErrorMessage } from '@/utils/format';
import type { FreshnessStatus } from '@/utils/status';

export type ProgressFreshnessStatus = FreshnessStatus;

const STALE_THRESHOLD_MS = 30_000;
const MAX_CLOCK_SKEW_MS = 60_000;

function computeFreshness(
  prog: BusRouteProgress | null,
  subStatus: string
): ProgressFreshnessStatus {
  if (!prog) return 'none';
  if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') return 'reconnecting';

  const updatedAt = new Date(prog.updated_at).getTime();
  if (Number.isNaN(updatedAt)) return 'stale';

  const diff = Date.now() - updatedAt;
  if (diff <= STALE_THRESHOLD_MS && diff >= -MAX_CLOCK_SKEW_MS) {
    return 'live';
  }
  return 'stale';
}

export function useBusProgress(
  busId: string | undefined,
  routeId: string | undefined,
  routeStops: RouteStopDetail[] | undefined
) {
  const [progress, setProgress] = useState<BusRouteProgress | null>(null);
  const [predictions, setPredictions] = useState<BusStopPrediction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>('CLOSED');
  const [freshnessStatus, setFreshnessStatus] = useState<ProgressFreshnessStatus>('none');
  const [retryCount, setRetryCount] = useState<number>(0);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const requestIdRef = useRef(0);

  // Stabilize stop IDs via a primitive signature so parent refetches producing a new
  // routeStops array reference don't tear down and rebuild the realtime subscription.
  const stopIdsKey = useMemo(
    () => (routeStops ? routeStops.map((s) => s.id).join(',') : ''),
    [routeStops]
  );

  const stopIdSet = useMemo(() => {
    if (!stopIdsKey) return null;
    return new Set(stopIdsKey.split(','));
  }, [stopIdsKey]);

  const stopIdSetRef = useRef<Set<string> | null>(stopIdSet);
  useEffect(() => {
    stopIdSetRef.current = stopIdSet;
  }, [stopIdSet]);

  const validateProgress = useCallback(
    (prog: BusRouteProgress | null): BusRouteProgress | null => {
      if (!prog) return null;

      if (prog.route_id !== routeId) {
        console.warn(`Progress route_id mismatch: expected ${routeId}, got ${prog.route_id}`);
        return null;
      }

      const validStops = stopIdSetRef.current;
      if (validStops && validStops.size > 0) {
        if (prog.current_stop_id && !validStops.has(prog.current_stop_id)) {
          console.warn(`Progress current_stop_id ${prog.current_stop_id} not in route stops`);
          return null;
        }
        if (prog.next_stop_id && !validStops.has(prog.next_stop_id)) {
          console.warn(`Progress next_stop_id ${prog.next_stop_id} not in route stops`);
          return null;
        }
      }

      return prog;
    },
    [routeId]
  );

  const filterPredictions = useCallback((predData: BusStopPrediction[]) => {
    const validStops = stopIdSetRef.current;
    if (!validStops || validStops.size === 0) return predData;
    return predData.filter((p) => validStops.has(p.stop_id));
  }, []);

  const fetchData = useCallback(async () => {
    if (!busId || !routeId) return;

    const currentRequestId = ++requestIdRef.current;
    try {
      const [progData, predData] = await Promise.all([
        fetchBusRouteProgress(busId),
        fetchBusStopPredictions(busId),
      ]);

      if (currentRequestId !== requestIdRef.current) return;

      setProgress(validateProgress(progData));
      setPredictions(filterPredictions(predData));
      setError(null);
      setLoading(false);
    } catch (err) {
      if (currentRequestId !== requestIdRef.current) return;
      setError(new Error(getErrorMessage(err, 'Failed to load route progress.')));
      setLoading(false);
    }
  }, [busId, routeId, validateProgress, filterPredictions]);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    setRetryCount((prev) => prev + 1);
  }, []);

  // Fetch initial state & subscribe to realtime updates
  useEffect(() => {
    if (!busId || !routeId) {
      setProgress(null);
      setPredictions([]);
      setLoading(false);
      setError(null);
      setFreshnessStatus('none');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void fetchData();

    channelRef.current = subscribeToBusProgressAndPredictions(
      busId,
      (newProgress) => {
        if (cancelled) return;
        const validated = validateProgress(newProgress);
        if (validated) {
          setProgress(validated);
        }
      },
      () => {
        if (cancelled) return;
        fetchBusStopPredictions(busId)
          .then((predData) => {
            if (!cancelled) {
              setPredictions(filterPredictions(predData));
            }
          })
          .catch((e) => console.error('Error updating predictions from realtime channel:', e));
      },
      (status, err) => {
        if (cancelled) return;
        setSubscriptionStatus(status);
        if (err) {
          console.error(`Progress subscription error for bus ${busId}:`, err);
        }
      }
    );

    return () => {
      cancelled = true;
      requestIdRef.current += 1;
      unsubscribeFromBusProgress(channelRef.current);
      channelRef.current = null;
    };
  }, [busId, routeId, retryCount, fetchData, validateProgress, filterPredictions]);

  // Periodically recompute freshness status
  useEffect(() => {
    if (!progress) {
      setFreshnessStatus('none');
      return;
    }

    const updateFreshness = () => {
      setFreshnessStatus(computeFreshness(progress, subscriptionStatus));
    };

    updateFreshness();
    const interval = setInterval(updateFreshness, 2000);
    return () => clearInterval(interval);
  }, [progress, subscriptionStatus]);

  // Refetch on app foreground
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
    progress,
    predictions,
    loading,
    error,
    freshnessStatus,
    retry: handleRetry,
    refresh: fetchData,
  };
}
