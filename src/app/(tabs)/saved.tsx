import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors, MaxContentWidth } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/context/AuthContext';
import { LoadingState, StatusState } from '@/components/StatusState';
import {
  fetchSavedRoutesWithDetails,
  fetchSavedStopsWithDetails,
  type SavedRouteItem,
  type SavedStopItem,
  removeRoute,
  removeStop,
} from '@/services/favoritesService';
import { getErrorMessage } from '@/utils/format';

export default function SavedScreen() {
  const router = useRouter();
  const { user, isGuest } = useAuth();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const [savedRoutes, setSavedRoutes] = useState<SavedRouteItem[]>([]);
  const [savedStops, setSavedStops] = useState<SavedStopItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingRouteIds, setDeletingRouteIds] = useState<Record<string, boolean>>({});
  const [deletingStopIds, setDeletingStopIds] = useState<Record<string, boolean>>({});
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadSavedData = useCallback(
    async (isRefresh = false) => {
      if (isGuest || !user) {
        setSavedRoutes([]);
        setSavedStops([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const [routes, stops] = await Promise.all([
          fetchSavedRoutesWithDetails(),
          fetchSavedStopsWithDetails(),
        ]);
        if (mountedRef.current) {
          setSavedRoutes(routes);
          setSavedStops(stops);
        }
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err, "Couldn't load saved items."));
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [user, isGuest]
  );

  useFocusEffect(
    useCallback(() => {
      void loadSavedData();
    }, [loadSavedData])
  );

  const handleRemoveRoute = async (routeId: string) => {
    if (deletingRouteIds[routeId]) return;

    const previousRoutes = savedRoutes;
    setSavedRoutes((prev) => prev.filter((r) => r.id !== routeId));
    setDeletingRouteIds((prev) => ({ ...prev, [routeId]: true }));

    try {
      await removeRoute(routeId);
    } catch (err) {
      if (mountedRef.current) {
        setSavedRoutes(previousRoutes);
        Alert.alert('Error', getErrorMessage(err, 'Failed to remove route.'));
      }
    } finally {
      if (mountedRef.current) {
        setDeletingRouteIds((prev) => ({ ...prev, [routeId]: false }));
      }
    }
  };

  const handleRemoveStop = async (stopId: string) => {
    if (deletingStopIds[stopId]) return;

    const previousStops = savedStops;
    setSavedStops((prev) => prev.filter((s) => s.id !== stopId));
    setDeletingStopIds((prev) => ({ ...prev, [stopId]: true }));

    try {
      await removeStop(stopId);
    } catch (err) {
      if (mountedRef.current) {
        setSavedStops(previousStops);
        Alert.alert('Error', getErrorMessage(err, 'Failed to remove stop.'));
      }
    } finally {
      if (mountedRef.current) {
        setDeletingStopIds((prev) => ({ ...prev, [stopId]: false }));
      }
    }
  };

  if (isGuest || !user) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Saved
          </ThemedText>
        </View>
        <StatusState
          icon="bookmark-outline"
          title="Sign in to view favorites"
          message="Sign in to save your favourite routes and stops across sessions."
          actionLabel="Go to Profile"
          onAction={() => router.navigate('/profile')}
        />
      </SafeAreaView>
    );
  }

  if (loading && !refreshing && savedRoutes.length === 0 && savedStops.length === 0) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Saved
          </ThemedText>
        </View>
        <LoadingState message="Loading saved favorites..." />
      </SafeAreaView>
    );
  }

  if (error && savedRoutes.length === 0 && savedStops.length === 0) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Saved
          </ThemedText>
        </View>
        <StatusState
          icon="alert-circle"
          iconColor={colors.danger}
          title="Failed to load saved items"
          message={error}
          actionLabel="Try again"
          onAction={() => void loadSavedData()}
        />
      </SafeAreaView>
    );
  }

  const isBothEmpty = savedRoutes.length === 0 && savedStops.length === 0;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.inner}>
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Saved
          </ThemedText>
        </View>

        {isBothEmpty ? (
          <StatusState
            icon="bookmark-outline"
            title="Nothing saved yet"
            message="Bookmark routes and stops from any route or bus screen to access them quickly here."
            actionLabel="Explore Routes"
            onAction={() => router.navigate('/routes')}
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadSavedData(true)}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
          >
            {/* Saved Routes */}
            <View style={styles.sectionContainer}>
              <ThemedText style={[styles.sectionTitle, { color: colors.secondaryText }]}>
                Saved Routes ({savedRoutes.length})
              </ThemedText>

              {savedRoutes.length === 0 ? (
                <View
                  style={[
                    styles.emptyCard,
                    { borderColor: colors.border, backgroundColor: colors.card },
                  ]}
                >
                  <ThemedText style={[styles.emptyCardText, { color: colors.secondaryText }]}>
                    No saved routes yet.
                  </ThemedText>
                </View>
              ) : (
                savedRoutes.map((route) => {
                  const isDeleting = Boolean(deletingRouteIds[route.id]);
                  return (
                    <View
                      key={route.id}
                      style={[
                        styles.itemCard,
                        { backgroundColor: colors.card, borderColor: colors.border },
                      ]}
                    >
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: '/route/[id]',
                            params: { id: route.id },
                          })
                        }
                        style={styles.cardPressArea}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Saved Route: ${route.routeName}, from ${route.source} to ${route.destination}`}
                        accessibilityHint="Navigates to route details"
                      >
                        <View style={styles.cardInfo}>
                          <View style={styles.cardHeaderRow}>
                            <View
                              style={[styles.routeBadge, { backgroundColor: colors.primary }]}
                            >
                              <ThemedText style={styles.routeBadgeText}>
                                {route.routeCode}
                              </ThemedText>
                            </View>
                            <ThemedText
                              style={[styles.cardTitle, { color: colors.text }]}
                              numberOfLines={1}
                            >
                              {route.routeName}
                            </ThemedText>
                          </View>
                          <View style={styles.directionRow}>
                            <ThemedText
                              style={[styles.directionText, { color: colors.secondaryText }]}
                              numberOfLines={1}
                            >
                              {route.source} → {route.destination}
                            </ThemedText>
                          </View>
                        </View>
                      </Pressable>

                      <Pressable
                        onPress={() => void handleRemoveRoute(route.id)}
                        disabled={isDeleting}
                        style={({ pressed }) => [
                          styles.deleteButton,
                          pressed && styles.deleteButtonPressed,
                        ]}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove route ${route.routeName} from saved`}
                      >
                        {isDeleting ? (
                          <ActivityIndicator size="small" color={colors.danger} />
                        ) : (
                          <Ionicons name="trash-outline" size={20} color={colors.danger} />
                        )}
                      </Pressable>
                    </View>
                  );
                })
              )}
            </View>

            {/* Saved Stops */}
            <View style={[styles.sectionContainer, { marginTop: 24 }]}>
              <ThemedText style={[styles.sectionTitle, { color: colors.secondaryText }]}>
                Saved Stops ({savedStops.length})
              </ThemedText>

              {savedStops.length === 0 ? (
                <View
                  style={[
                    styles.emptyCard,
                    { borderColor: colors.border, backgroundColor: colors.card },
                  ]}
                >
                  <ThemedText style={[styles.emptyCardText, { color: colors.secondaryText }]}>
                    No saved stops yet.
                  </ThemedText>
                </View>
              ) : (
                savedStops.map((stop) => {
                  const isDeleting = Boolean(deletingStopIds[stop.id]);
                  return (
                    <View
                      key={stop.id}
                      style={[
                        styles.itemCard,
                        { backgroundColor: colors.card, borderColor: colors.border },
                      ]}
                    >
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: '/search',
                            params: { q: stop.stopName },
                          })
                        }
                        style={styles.cardPressArea}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Search buses passing through ${stop.stopName}`}
                      >
                        <View
                          style={[
                            styles.stopIconWrapper,
                            { backgroundColor: colors.primarySoft },
                          ]}
                        >
                          <Ionicons name="bus-outline" size={20} color={colors.primary} />
                        </View>
                        <View style={[styles.cardInfo, { marginLeft: 12 }]}>
                          <ThemedText
                            style={[styles.cardTitle, { color: colors.text }]}
                            numberOfLines={1}
                          >
                            {stop.stopName}
                          </ThemedText>
                          <ThemedText
                            style={[styles.directionText, { color: colors.secondaryText }]}
                          >
                            {stop.stopCode ? `Code: ${stop.stopCode} • ` : ''}Tap to find buses
                          </ThemedText>
                        </View>
                      </Pressable>

                      <Pressable
                        onPress={() => void handleRemoveStop(stop.id)}
                        disabled={isDeleting}
                        style={({ pressed }) => [
                          styles.deleteButton,
                          pressed && styles.deleteButtonPressed,
                        ]}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove stop ${stop.stopName} from saved`}
                      >
                        {isDeleting ? (
                          <ActivityIndicator size="small" color={colors.danger} />
                        ) : (
                          <Ionicons name="trash-outline" size={20} color={colors.danger} />
                        )}
                      </Pressable>
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inner: {
    flex: 1,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  sectionContainer: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  emptyCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  emptyCardText: {
    fontSize: 14,
    fontWeight: '500',
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  cardPressArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 8,
  },
  routeBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  directionRow: {
    marginTop: 5,
  },
  directionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  stopIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    padding: 10,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonPressed: {
    opacity: 0.7,
  },
});
