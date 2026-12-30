import React, { useState, useCallback, useRef, useEffect } from 'react';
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
import { fetchRouteDetailsById, type RouteDetails } from '@/services/catalogService';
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
import { getSchedulesByRoute } from '@/services/scheduleService';
import { BusScheduleList } from '@/components/schedules/BusScheduleList';
import { LoadingState, StatusState } from '@/components/StatusState';
import type { BusSchedule } from '@/types';
import { getErrorMessage } from '@/utils/format';

export default function RouteDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, isGuest } = useAuth();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const routeId = Array.isArray(id) ? id[0] : id;

  const [route, setRoute] = useState<RouteDetails | null>(null);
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

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadSchedules = useCallback(async () => {
    if (!routeId) {
      setSchedulesLoading(false);
      return;
    }
    try {
      setSchedulesLoading(true);
      setSchedulesError(null);
      const data = await getSchedulesByRoute(routeId);
      if (mountedRef.current) setSchedules(data);
    } catch (err) {
      if (mountedRef.current) {
        setSchedulesError(getErrorMessage(err, "Couldn't load schedule information."));
      }
    } finally {
      if (mountedRef.current) setSchedulesLoading(false);
    }
  }, [routeId]);

  const loadRouteDetails = useCallback(
    async (isRefresh = false) => {
      if (!routeId) {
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
        const data = await fetchRouteDetailsById(routeId);
        if (mountedRef.current) setRoute(data);
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err, "Couldn't load route information."));
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [routeId]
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
      console.error('Error loading favorites on route details:', err);
    }
  }, [user, isGuest]);

  useFocusEffect(
    useCallback(() => {
      void loadRouteDetails();
      void loadFavorites();
      void loadSchedules();
    }, [loadRouteDetails, loadFavorites, loadSchedules])
  );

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
    if (!routeId || routeActionLoading) return;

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
      router.replace('/routes');
    }
  };

  const handleRefresh = async () => {
    await Promise.all([loadRouteDetails(true), loadFavorites(), loadSchedules()]);
  };

  const isRouteSaved = routeId ? savedRouteIds.includes(routeId) : false;

  if (loading && !refreshing) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <LoadingState message="Loading route details..." />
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
          title="Error loading route details"
          message={error}
          actionLabel="Try again"
          onAction={() => void loadRouteDetails()}
        />
      </SafeAreaView>
    );
  }

  if (!route) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <StatusState
          icon="alert-circle"
          iconColor={colors.danger}
          title="Route not found"
          message="The selected route is unavailable."
          actionLabel="Back to routes"
          onAction={() => router.replace('/routes')}
        />
      </SafeAreaView>
    );
  }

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
          Route details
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
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.infoRow}>
            <View style={[styles.badge, { backgroundColor: colors.primary }]}>
              <ThemedText style={styles.badgeText}>{route.routeCode}</ThemedText>
            </View>
            <ThemedText style={[styles.routeName, { color: colors.text }]}>
              {route.routeName}
            </ThemedText>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.directionRow}>
            <ThemedText style={[styles.directionText, { color: colors.text }]} numberOfLines={1}>
              {route.source}
            </ThemedText>
            <Ionicons
              name="arrow-forward"
              size={16}
              color={colors.primary}
              style={styles.arrowIcon}
            />
            <ThemedText style={[styles.directionText, { color: colors.text }]} numberOfLines={1}>
              {route.destination}
            </ThemedText>
          </View>

          {route.assignedBusId && (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/bus/[id]',
                  params: { id: route.assignedBusId! },
                })
              }
              style={({ pressed }) => [
                styles.trackBusButton,
                { backgroundColor: colors.primary },
                pressed && { opacity: 0.85 },
              ]}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Track live bus ${route.assignedBusNumber ?? ''}`}
            >
              <Ionicons name="radio-outline" size={16} color="#FFFFFF" />
              <ThemedText style={styles.trackBusButtonText}>
                Track live bus{route.assignedBusNumber ? ` (${route.assignedBusNumber})` : ''}
              </ThemedText>
            </Pressable>
          )}
        </View>

        <View style={styles.section}>
          <ThemedText style={[styles.sectionTitle, { color: colors.secondaryText }]}>
            Stop locations
          </ThemedText>
          <RouteMap stops={route.routeStops} />
          <View style={styles.mapNoteContainer}>
            <Ionicons
              name="information-circle-outline"
              size={15}
              color={colors.secondaryText}
              style={styles.mapNoteIcon}
            />
            <ThemedText style={[styles.mapNoteText, { color: colors.secondaryText }]}>
              Dashed line connects stops in sequence.
            </ThemedText>
          </View>
        </View>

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
            <BusScheduleList schedules={schedules} showBusInfo={true} />
          )}
        </View>

        <View style={styles.section}>
          <ThemedText style={[styles.sectionTitle, { color: colors.secondaryText }]}>
            Route stops ({route.routeStops.length})
          </ThemedText>

          <RouteStopsTimeline
            stops={route.routeStops}
            savedStopIds={savedStopIds}
            onToggleSaveStop={handleToggleStop}
            isStopActionLoading={stopActionLoading}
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
  infoCard: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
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
  trackBusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    paddingVertical: 11,
    borderRadius: 10,
  },
  trackBusButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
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
