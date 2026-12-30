import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FlatList, Pressable, StyleSheet, View, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors, MaxContentWidth } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { SearchInput } from '@/components/search/SearchInput';
import { LoadingState, StatusState } from '@/components/StatusState';
import { fetchRoutesCatalog, type RouteCatalogItem } from '@/services/catalogService';
import { getErrorMessage, normalizeSearchText } from '@/utils/format';

export default function RoutesScreen() {
  const router = useRouter();
  const [routes, setRoutes] = useState<RouteCatalogItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadRoutes = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await fetchRoutesCatalog();
      if (mountedRef.current) {
        setRoutes(data);
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err, "Couldn't load routes information."));
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadRoutes();
  }, [loadRoutes]);

  const filteredRoutes = useMemo(() => {
    const normalized = normalizeSearchText(query);
    if (!normalized) return routes;

    return routes.filter(
      (route) =>
        normalizeSearchText(route.routeCode).includes(normalized) ||
        normalizeSearchText(route.routeName).includes(normalized) ||
        normalizeSearchText(route.source).includes(normalized) ||
        normalizeSearchText(route.destination).includes(normalized)
    );
  }, [routes, query]);

  if (loading && !refreshing) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Routes
          </ThemedText>
          <ThemedText style={[styles.subtitle, { color: colors.secondaryText }]}>
            Explore available transit routes and stops.
          </ThemedText>
        </View>
        <LoadingState message="Loading routes..." />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Routes
          </ThemedText>
        </View>
        <StatusState
          icon="alert-circle-outline"
          iconColor={colors.danger}
          title="Unable to load routes"
          message={error}
          actionLabel="Try again"
          onAction={() => void loadRoutes()}
        />
      </SafeAreaView>
    );
  }

  if (routes.length === 0) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Routes
          </ThemedText>
          <ThemedText style={[styles.subtitle, { color: colors.secondaryText }]}>
            Explore available transit routes and stops.
          </ThemedText>
        </View>
        <StatusState
          icon="map-outline"
          message="No routes are currently available."
          actionLabel="Refresh"
          onAction={() => void loadRoutes()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.inner}>
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Routes
          </ThemedText>
          <ThemedText style={[styles.subtitle, { color: colors.secondaryText }]}>
            Explore available transit routes and stops.
          </ThemedText>
        </View>

        <SearchInput
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          placeholder="Filter by route code, name, or terminal"
        />

        {filteredRoutes.length === 0 ? (
          <StatusState
            icon="map-outline"
            title="No routes found"
            message={`No routes matched "${query.trim()}".`}
            actionLabel="Clear filter"
            onAction={() => setQuery('')}
          />
        ) : (
          <FlatList
            data={filteredRoutes}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/route/[id]',
                    params: { id: item.id },
                  })
                }
                style={({ pressed }) => [
                  styles.card,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  pressed && styles.pressed,
                ]}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Route ${item.routeCode}: ${item.routeName}, from ${item.source} to ${item.destination}, ${item.stopsCount} stops.`}
                accessibilityHint="Navigates to route details screen"
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.routeCodeBadge, { backgroundColor: colors.primary }]}>
                    <ThemedText style={styles.routeCodeText}>{item.routeCode}</ThemedText>
                  </View>
                  <ThemedText style={[styles.routeName, { color: colors.text }]} numberOfLines={1}>
                    {item.routeName}
                  </ThemedText>
                  {item.busId ? (
                    <View
                      style={[
                        styles.liveTag,
                        { backgroundColor: colors.successSoft, borderColor: colors.successBorder },
                      ]}
                    >
                      <ThemedText style={[styles.liveTagText, { color: colors.successText }]}>
                        Active Bus
                      </ThemedText>
                    </View>
                  ) : null}
                </View>

                <View style={[styles.divider, { backgroundColor: colors.border }]} />

                <View style={styles.routeDetails}>
                  <View style={styles.directionRow}>
                    <ThemedText
                      style={[styles.directionText, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {item.source}
                    </ThemedText>
                    <Ionicons
                      name="arrow-forward"
                      size={14}
                      color={colors.primary}
                      style={styles.arrowIcon}
                    />
                    <ThemedText
                      style={[styles.directionText, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {item.destination}
                    </ThemedText>
                  </View>

                  <View
                    style={[
                      styles.stopsBadge,
                      { backgroundColor: colors.surfaceSubtle },
                    ]}
                  >
                    <Ionicons
                      name="bus-outline"
                      size={13}
                      color={colors.secondaryText}
                      style={styles.stopsIcon}
                    />
                    <ThemedText style={[styles.stopsText, { color: colors.secondaryText }]}>
                      {item.stopsCount} {item.stopsCount === 1 ? 'stop' : 'stops'}
                    </ThemedText>
                  </View>
                </View>
              </Pressable>
            )}
            contentContainerStyle={styles.listContent}
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadRoutes(true)}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
          />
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
    paddingBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 4,
  },
  listContent: {
    paddingTop: 4,
    paddingBottom: 24,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  routeCodeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  routeCodeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  routeName: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  liveTag: {
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  liveTagText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  divider: {
    height: 1,
    width: '100%',
    marginBottom: 12,
  },
  routeDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  directionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  directionText: {
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  arrowIcon: {
    marginHorizontal: 6,
  },
  stopsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  stopsIcon: {
    marginRight: 4,
  },
  stopsText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
