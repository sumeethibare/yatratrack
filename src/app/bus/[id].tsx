import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  Pressable,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors, MaxContentWidth } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { fetchBusDetailsById } from '@/services/catalogService';
import type { BusSchedule, BusSearchItem, BusStopPrediction } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  fetchSavedRouteIds,
  fetchSavedStopIds,
  saveRoute,
  removeRoute,
  saveStop,
  removeStop,
} from '@/services/favoritesService';
import { RouteStopsTimeline } from '@/components/RouteStopsTimeline';
import RouteMap from '@/components/maps/RouteMap';
import { getSchedulesByBus } from '@/services/scheduleService';
import { BusScheduleList } from '@/components/schedules/BusScheduleList';
import { LoadingState, StatusState } from '@/components/StatusState';
import { useBusLiveLocation } from '@/hooks/useBusLiveLocation';
import { useBusProgress } from '@/hooks/useBusProgress';
import {
  formatClockTime,
  formatRelativeAge,
  getCardinalDirection,
  getErrorMessage,
} from '@/utils/format';
import { getFreshnessColors, getProgressBadgeStyle } from '@/utils/status';

const PREDICTION_STALE_MS = 30_000;
const PREDICTION_CLOCK_SKEW_MS = 60_000;

function isPredictionStale(pred: BusStopPrediction | undefined): boolean {
  if (!pred) return false;
  const predictedAt = new Date(pred.predicted_at).getTime();
  if (Number.isNaN(predictedAt)) return true;
  const diff = Date.now() - predictedAt;
  return diff > PREDICTION_STALE_MS || diff < -PREDICTION_CLOCK_SKEW_MS;
}

export default function BusDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, isGuest } = useAuth();
  const busId = Array.isArray(id) ? id[0] : id;

  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const [bus, setBus] = useState<BusSearchItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [savedRouteIds, setSavedRouteIds] = useState<string[]>([]);
  const [savedStopIds, setSavedStopIds] = useState<string[]>([]);
  const [routeActionLoading, setRouteActionLoading] = useState(false);
  const [stopActionLoading, setStopActionLoading] = useState<Record<string, boolean>>({});

  const [schedules, setSchedules] = useState<BusSchedule[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(true);
  const [schedulesError, setSchedulesError] = useState<string | null>(null);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setSelectedStopId(null);
  }, [busId]);

  const {
    location: liveLocation,
    loading: liveLoading,
    error: liveError,
    freshnessStatus,
    retry: retryLive,
    refresh: refreshLive,
  } = useBusLiveLocation(busId, bus?.routeId);

  const {
    progress: routeProgress,
    predictions: stopPredictions,
    loading: progressLoading,
    error: progressError,
    freshnessStatus: progressFreshnessStatus,
    retry: retryProgress,
    refresh: refreshProgress,
  } = useBusProgress(busId, bus?.routeId, bus?.routeStops);

  const loadSchedules = useCallback(async () => {
    if (!busId) {
      setSchedulesLoading(false);
      return;
    }
    try {
      setSchedulesLoading(true);
      setSchedulesError(null);
      const data = await getSchedulesByBus(busId);
      if (mountedRef.current) setSchedules(data);
    } catch (err) {
      if (mountedRef.current) {
        setSchedulesError(getErrorMessage(err, "Couldn't load schedule information."));
      }
    } finally {
      if (mountedRef.current) setSchedulesLoading(false);
    }
  }, [busId]);

  const loadBusDetails = useCallback(
    async (isRefresh = false) => {
      if (!busId) {
        setLoading(false);
        setRefreshing(false);
        return;
      }
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);
        const data = await fetchBusDetailsById(busId);
        if (mountedRef.current) setBus(data);
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err, "Couldn't load bus information."));
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [busId]
  );

  const loadFavorites = useCallback(async () => {
    if (isGuest || !user) {
      setSavedRouteIds([]);
      setSavedStopIds([]);
      return;
    }
    try {
      const [routeIds, stopIds] = await Promise.all([
        fetchSavedRouteIds(),
        fetchSavedStopIds(),
      ]);
      if (mountedRef.current) {
        setSavedRouteIds(routeIds);
        setSavedStopIds(stopIds);
      }
    } catch (err) {
      console.error('Error loading favorites on bus details:', err);
    }
  }, [user, isGuest]);

  useFocusEffect(
    useCallback(() => {
      void loadBusDetails();
      void loadFavorites();
      void loadSchedules();
    }, [loadBusDetails, loadFavorites, loadSchedules])
  );

  const handleRefresh = async () => {
    await Promise.all([
      loadBusDetails(true),
      loadFavorites(),
      loadSchedules(),
      refreshLive(),
      refreshProgress(),
    ]);
  };

  const showSignInPrompt = () => {
    Alert.alert('Sign In Required', 'Please sign in to save your favorite routes and stops.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign In', onPress: () => router.navigate('/profile') },
    ]);
  };

  const handleToggleRoute = async () => {
    if (isGuest || !user) {
      showSignInPrompt();
      return;
    }
    if (!bus || routeActionLoading) return;

    const routeId = bus.routeId;
    const isSaved = savedRouteIds.includes(routeId);
    setSavedRouteIds((prev) =>
      isSaved ? prev.filter((rId) => rId !== routeId) : [...prev, routeId]
    );
    setRouteActionLoading(true);

    try {
      if (isSaved) {
        await removeRoute(routeId);
      } else {
        await saveRoute(routeId);
      }
    } catch (err) {
      if (mountedRef.current) {
        setSavedRouteIds((prev) =>
          isSaved ? [...prev, routeId] : prev.filter((rId) => rId !== routeId)
        );
        Alert.alert('Error', getErrorMessage(err, 'Failed to update favorite route.'));
      }
    } finally {
      if (mountedRef.current) setRouteActionLoading(false);
    }
  };

  const handleToggleStop = async (stopId: string) => {
    if (isGuest || !user) {
      showSignInPrompt();
      return;
    }
    if (stopActionLoading[stopId]) return;

    const isSaved = savedStopIds.includes(stopId);
    setSavedStopIds((prev) =>
      isSaved ? prev.filter((sId) => sId !== stopId) : [...prev, stopId]
    );
    setStopActionLoading((prev) => ({ ...prev, [stopId]: true }));

    try {
      if (isSaved) {
        await removeStop(stopId);
      } else {
        await saveStop(stopId);
      }
    } catch (err) {
      if (mountedRef.current) {
        setSavedStopIds((prev) =>
          isSaved ? [...prev, stopId] : prev.filter((sId) => sId !== stopId)
        );
        Alert.alert('Error', getErrorMessage(err, 'Failed to update favorite stop.'));
      }
    } finally {
      if (mountedRef.current) setStopActionLoading((prev) => ({ ...prev, [stopId]: false }));
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/search');
    }
  };

  if (loading && !refreshing) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <LoadingState message="Loading bus details..." />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <StatusState
          icon="alert-circle"
          iconColor={colors.danger}
          title="Error loading bus details"
          message={error}
          actionLabel="Try again"
          onAction={() => void loadBusDetails()}
        />
      </SafeAreaView>
    );
  }

  if (!bus) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <StatusState
          icon="alert-circle"
          iconColor={colors.danger}
          title="Bus not found"
          message="The selected bus is unavailable."
          actionLabel="Back to search"
          onAction={() => router.replace('/search')}
        />
      </SafeAreaView>
    );
  }

  const isRouteSaved = savedRouteIds.includes(bus.routeId);
  const liveBadge = getFreshnessColors(freshnessStatus, colors);
  const progressBadge = getProgressBadgeStyle(routeProgress, progressFreshnessStatus, colors);
  const isDemoLiveMode = process.env.EXPO_PUBLIC_LIVE_DATA_MODE === 'demo';

  const currentStop = routeProgress?.current_stop_id
    ? bus.routeStops.find((s) => s.id === routeProgress.current_stop_id)
    : null;
  const nextStop = routeProgress?.next_stop_id
    ? bus.routeStops.find((s) => s.id === routeProgress.next_stop_id)
    : null;

  const activeSelectedStopId = selectedStopId || routeProgress?.next_stop_id || null;
  const selectedStop = activeSelectedStopId
    ? bus.routeStops.find((s) => s.id === activeSelectedStopId)
    : null;
  const selectedPrediction = stopPredictions.find((p) => p.stop_id === activeSelectedStopId);

  const getRemainingStopCount = () => {
    if (!routeProgress) return 0;
    if (
      routeProgress.status === 'reached_destination' ||
      routeProgress.status === 'out_of_service'
    ) {
      return 0;
    }
    const currentIndex = routeProgress.current_stop_id
      ? bus.routeStops.findIndex((s) => s.id === routeProgress.current_stop_id)
      : -1;
    const nextIndex = routeProgress.next_stop_id
      ? bus.routeStops.findIndex((s) => s.id === routeProgress.next_stop_id)
      : -1;

    if (currentIndex !== -1) {
      return Math.max(0, bus.routeStops.length - (currentIndex + 1));
    }
    if (nextIndex !== -1) {
      return Math.max(0, bus.routeStops.length - nextIndex);
    }
    return bus.routeStops.length;
  };

  const remainingStopsCount = getRemainingStopCount();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={[styles.headerBar, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={handleBack}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Back to previous screen"
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <ThemedText style={[styles.headerTitle, { color: colors.text }]}>
          Bus details
        </ThemedText>
        <Pressable
          onPress={() => void handleToggleRoute()}
          disabled={routeActionLoading}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={isRouteSaved ? 'Remove route from saved' : 'Save route'}
        >
          {routeActionLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons
              name={isRouteSaved ? 'bookmark' : 'bookmark-outline'}
              size={24}
              color={isRouteSaved ? colors.primary : colors.text}
            />
          )}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* Bus Summary Card */}
        <View
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.infoRow}>
            <View style={[styles.badge, { backgroundColor: colors.primary }]}>
              <ThemedText style={styles.badgeText}>{bus.busNumber}</ThemedText>
            </View>
            <ThemedText style={[styles.routeName, { color: colors.text }]}>
              {bus.routeName}
            </ThemedText>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.directionRow}>
            <ThemedText style={[styles.directionText, { color: colors.text }]} numberOfLines={1}>
              {bus.source}
            </ThemedText>
            <Ionicons
              name="arrow-forward"
              size={15}
              color={colors.primary}
              style={styles.arrowIcon}
            />
            <ThemedText style={[styles.directionText, { color: colors.text }]} numberOfLines={1}>
              {bus.destination}
            </ThemedText>
          </View>

          <Pressable
            onPress={() =>
              router.push({
                pathname: '/route/[id]',
                params: { id: bus.routeId },
              })
            }
            style={({ pressed }) => [
              styles.viewRouteLink,
              { borderColor: colors.border, backgroundColor: colors.background },
              pressed && { opacity: 0.75 },
            ]}
          >
            <Ionicons name="map-outline" size={15} color={colors.primary} />
            <ThemedText style={[styles.viewRouteLinkText, { color: colors.primary }]}>
              View full route &amp; all buses
            </ThemedText>
            <Ionicons name="chevron-forward" size={15} color={colors.primary} />
          </Pressable>
        </View>

        {/* Live Location Tracking Card */}
        <View
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.liveIndicatorRow}>
              <View style={[styles.statusDot, { backgroundColor: liveBadge.dot }]} />
              <ThemedText style={[styles.cardTitle, { color: colors.text }]}>
                Live Tracking
              </ThemedText>
              {isDemoLiveMode && (
                <View
                  style={[
                    styles.demoTag,
                    { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder },
                  ]}
                >
                  <ThemedText style={[styles.demoTagText, { color: colors.warningText }]}>
                    Demo
                  </ThemedText>
                </View>
              )}
            </View>
            <View style={[styles.statusBadge, { backgroundColor: liveBadge.bg }]}>
              <ThemedText style={[styles.statusBadgeText, { color: liveBadge.text }]}>
                {liveBadge.label}
              </ThemedText>
            </View>
          </View>

          {liveLoading && !liveLocation && (
            <View style={styles.liveInfoCenter}>
              <ActivityIndicator size="small" color={colors.primary} />
              <ThemedText
                style={[styles.liveInfoSub, { color: colors.secondaryText, marginTop: 6 }]}
              >
                Connecting to live feed...
              </ThemedText>
            </View>
          )}

          {liveError && !liveLocation && (
            <View style={styles.liveInfoCenter}>
              <ThemedText style={[styles.liveErrorText, { color: colors.danger }]}>
                Failed to connect to live location.
              </ThemedText>
              <Pressable
                onPress={retryLive}
                style={[styles.retryLiveButton, { borderColor: colors.border }]}
              >
                <ThemedText style={[styles.retryLiveText, { color: colors.primary }]}>
                  Retry
                </ThemedText>
              </Pressable>
            </View>
          )}

          {!liveLoading && !liveError && !liveLocation && (
            <View style={styles.liveInfoCenter}>
              <Ionicons name="location-outline" size={24} color={colors.secondaryText} />
              <ThemedText
                style={[styles.liveInfoSub, { color: colors.secondaryText, marginTop: 4 }]}
              >
                No live tracking data available for this bus.
              </ThemedText>
            </View>
          )}

          {liveLocation && (
            <View
              style={[styles.detailsGrid, { backgroundColor: colors.surfaceSubtle }]}
            >
              <View style={styles.detailCol}>
                <ThemedText style={[styles.detailLabel, { color: colors.secondaryText }]}>
                  Speed
                </ThemedText>
                <ThemedText style={[styles.detailValue, { color: colors.text }]}>
                  {liveLocation.speed_kph !== null && liveLocation.speed_kph !== undefined
                    ? `${Math.round(liveLocation.speed_kph)} km/h`
                    : '--'}
                </ThemedText>
              </View>
              <View style={styles.detailCol}>
                <ThemedText style={[styles.detailLabel, { color: colors.secondaryText }]}>
                  Heading
                </ThemedText>
                <ThemedText style={[styles.detailValue, { color: colors.text }]}>
                  {liveLocation.heading_degrees !== null &&
                  liveLocation.heading_degrees !== undefined
                    ? `${Math.round(liveLocation.heading_degrees)}° ${getCardinalDirection(liveLocation.heading_degrees)}`
                    : '--'}
                </ThemedText>
              </View>
              <View style={styles.detailCol}>
                <ThemedText style={[styles.detailLabel, { color: colors.secondaryText }]}>
                  Updated
                </ThemedText>
                <ThemedText style={[styles.detailValue, { color: colors.text }]}>
                  {formatRelativeAge(liveLocation.recorded_at)}
                </ThemedText>
              </View>
            </View>
          )}
        </View>

        {/* Route Progress & ETA Card */}
        <View
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.liveIndicatorRow}>
              <View style={[styles.statusDot, { backgroundColor: progressBadge.dot }]} />
              <ThemedText style={[styles.cardTitle, { color: colors.text }]}>
                Route Progress
              </ThemedText>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: progressBadge.bg }]}>
              <ThemedText style={[styles.statusBadgeText, { color: progressBadge.text }]}>
                {progressBadge.label}
              </ThemedText>
            </View>
          </View>

          {progressLoading && !routeProgress && (
            <View style={styles.liveInfoCenter}>
              <ActivityIndicator size="small" color={colors.primary} />
              <ThemedText
                style={[styles.liveInfoSub, { color: colors.secondaryText, marginTop: 6 }]}
              >
                Connecting to progress updates...
              </ThemedText>
            </View>
          )}

          {progressError && !routeProgress && (
            <View style={styles.liveInfoCenter}>
              <ThemedText style={[styles.liveErrorText, { color: colors.danger }]}>
                Failed to load route progress.
              </ThemedText>
              <Pressable
                onPress={retryProgress}
                style={[styles.retryLiveButton, { borderColor: colors.border }]}
              >
                <ThemedText style={[styles.retryLiveText, { color: colors.primary }]}>
                  Retry
                </ThemedText>
              </Pressable>
            </View>
          )}

          {!progressLoading && !progressError && !routeProgress && (
            <View style={styles.liveInfoCenter}>
              <Ionicons name="trail-sign-outline" size={24} color={colors.secondaryText} />
              <ThemedText
                style={[styles.liveInfoSub, { color: colors.secondaryText, marginTop: 4 }]}
              >
                No progress updates available for this bus.
              </ThemedText>
            </View>
          )}

          {routeProgress && (
            <View>
              <View
                style={[
                  styles.detailsGrid,
                  { backgroundColor: colors.surfaceSubtle, marginBottom: 12 },
                ]}
              >
                <View style={styles.progressCol}>
                  <ThemedText style={[styles.detailLabel, { color: colors.secondaryText }]}>
                    Current
                  </ThemedText>
                  <ThemedText
                    style={[styles.progressValue, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {currentStop ? currentStop.stopName : 'N/A'}
                  </ThemedText>
                </View>
                <View style={styles.progressCol}>
                  <ThemedText style={[styles.detailLabel, { color: colors.secondaryText }]}>
                    Next
                  </ThemedText>
                  <ThemedText
                    style={[styles.progressValue, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {nextStop ? nextStop.stopName : 'N/A'}
                  </ThemedText>
                </View>
                <View style={styles.progressCol}>
                  <ThemedText style={[styles.detailLabel, { color: colors.secondaryText }]}>
                    Left
                  </ThemedText>
                  <ThemedText style={[styles.progressValue, { color: colors.text }]}>
                    {remainingStopsCount} {remainingStopsCount === 1 ? 'stop' : 'stops'}
                  </ThemedText>
                </View>
              </View>

              <View
                style={[
                  styles.etaPanel,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}
              >
                <View style={styles.etaHeader}>
                  <Ionicons name="time-outline" size={16} color={colors.primary} />
                  <ThemedText style={[styles.etaTitle, { color: colors.text }]}>
                    {selectedStop
                      ? `ETA to ${selectedStop.stopName}`
                      : 'Select a stop below for ETA'}
                  </ThemedText>
                </View>
                {selectedStop ? (
                  <View style={styles.etaValueRow}>
                    <ThemedText style={[styles.etaValue, { color: colors.text }]}>
                      {selectedPrediction
                        ? formatClockTime(selectedPrediction.estimated_arrival_at, false)
                        : 'ETA unavailable'}
                    </ThemedText>
                    {selectedPrediction && isPredictionStale(selectedPrediction) && (
                      <View
                        style={[
                          styles.staleBadge,
                          { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder },
                        ]}
                      >
                        <ThemedText style={[styles.staleBadgeText, { color: colors.warningText }]}>
                          Stale
                        </ThemedText>
                      </View>
                    )}
                  </View>
                ) : (
                  <ThemedText style={[styles.etaSubText, { color: colors.secondaryText }]}>
                    Tap any remaining stop in the timeline below to view its predicted arrival time.
                  </ThemedText>
                )}
              </View>
            </View>
          )}
        </View>

        {/* Map Section */}
        <View style={styles.section}>
          <ThemedText style={[styles.sectionTitle, { color: colors.secondaryText }]}>
            Stop locations
          </ThemedText>
          <RouteMap
            stops={bus.routeStops}
            busLocation={liveLocation}
            busNumber={bus.busNumber}
          />
          <View style={styles.mapNoteContainer}>
            <Ionicons
              name="information-circle-outline"
              size={15}
              color={colors.secondaryText}
              style={styles.mapNoteIcon}
            />
            <ThemedText style={[styles.mapNoteText, { color: colors.secondaryText }]}>
              Dashed line connects stops in sequence. Tap the locate button to fit all markers.
            </ThemedText>
          </View>
        </View>

        {/* Timetable Section */}
        <View style={styles.section}>
          <ThemedText style={[styles.sectionTitle, { color: colors.secondaryText }]}>
            Timetable
          </ThemedText>

          {schedulesLoading ? (
            <ActivityIndicator size="small" color={colors.primary} style={styles.loader} />
          ) : schedulesError ? (
            <View
              style={[
                styles.errorRow,
                { borderColor: colors.dangerBorder, backgroundColor: colors.dangerSoft },
              ]}
            >
              <ThemedText style={[styles.errorText, { color: colors.dangerText }]}>
                {schedulesError}
              </ThemedText>
              <Pressable onPress={() => void loadSchedules()} style={styles.retryTextButton}>
                <ThemedText style={[styles.retryText, { color: colors.primary }]}>Retry</ThemedText>
              </Pressable>
            </View>
          ) : (
            <BusScheduleList schedules={schedules} showBusInfo={false} />
          )}
        </View>

        {/* Route Stops Timeline */}
        <View style={styles.section}>
          <ThemedText style={[styles.sectionTitle, { color: colors.secondaryText }]}>
            Route stops ({bus.routeStops.length})
          </ThemedText>

          <RouteStopsTimeline
            stops={bus.routeStops}
            savedStopIds={savedStopIds}
            onToggleSaveStop={handleToggleStop}
            isStopActionLoading={stopActionLoading}
            currentStopId={routeProgress?.current_stop_id}
            nextStopId={routeProgress?.next_stop_id}
            selectedStopId={activeSelectedStopId}
            onPressStop={setSelectedStopId}
            predictions={stopPredictions}
            isPredictionsStale={
              progressFreshnessStatus === 'stale' || progressFreshnessStatus === 'reconnecting'
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    height: 56,
    borderBottomWidth: 1,
  },
  iconButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
  },
  pressed: {
    opacity: 0.7,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 20,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 10,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  routeName: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  divider: {
    height: 1,
    width: '100%',
    marginBottom: 12,
  },
  directionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  directionText: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  arrowIcon: {
    marginHorizontal: 8,
  },
  viewRouteLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  viewRouteLinkText: {
    fontSize: 13,
    fontWeight: '700',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  liveIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  demoTag: {
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  demoTagText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  liveInfoCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  liveInfoSub: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  liveErrorText: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  retryLiveButton: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 8,
  },
  retryLiveText: {
    fontSize: 12,
    fontWeight: '700',
  },
  detailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
  },
  detailCol: {
    flex: 1,
    alignItems: 'center',
  },
  progressCol: {
    flex: 1,
    paddingHorizontal: 4,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  progressValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  etaPanel: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  etaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  etaTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  etaValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  etaValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  etaSubText: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
  staleBadge: {
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  staleBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  mapNoteContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    paddingHorizontal: 4,
  },
  mapNoteIcon: {
    marginRight: 6,
  },
  mapNoteText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  loader: {
    paddingVertical: 20,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderWidth: 1,
    borderRadius: 10,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  retryTextButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  retryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
});
