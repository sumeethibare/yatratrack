import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { FlatList, StyleSheet, View, RefreshControl } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { Colors, MaxContentWidth } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { SearchInput } from '@/components/search/SearchInput';
import { SearchResultCard } from '@/components/search/SearchResultCard';
import { LoadingState, StatusState } from '@/components/StatusState';
import { fetchBusesCatalog } from '@/services/catalogService';
import type { BusSearchItem } from '@/types';
import { getErrorMessage, normalizeSearchText } from '@/utils/format';

interface MatchedBusResult {
  bus: BusSearchItem;
  matchedStop: string | null;
}

export default function SearchScreen() {
  const router = useRouter();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const initialQuery = Array.isArray(q) ? q[0] ?? '' : q ?? '';

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [buses, setBuses] = useState<BusSearchItem[]>([]);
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

  // Sync incoming search query param (e.g. when tapping a saved stop)
  useEffect(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery);
    }
  }, [initialQuery]);

  const loadBuses = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await fetchBusesCatalog();
      if (mountedRef.current) {
        setBuses(data);
      }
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
  }, []);

  useEffect(() => {
    void loadBuses();
  }, [loadBuses]);

  const normalizedQuery = normalizeSearchText(searchQuery);
  const isQueryEmpty = normalizedQuery.length === 0;

  const filteredResults = useMemo<MatchedBusResult[]>(() => {
    if (!normalizedQuery) {
      return buses.map((bus) => ({ bus, matchedStop: null }));
    }

    const matches: MatchedBusResult[] = [];
    for (const bus of buses) {
      const primaryMatch =
        normalizeSearchText(bus.busNumber).includes(normalizedQuery) ||
        normalizeSearchText(bus.routeName).includes(normalizedQuery) ||
        normalizeSearchText(bus.source).includes(normalizedQuery) ||
        normalizeSearchText(bus.destination).includes(normalizedQuery);

      if (primaryMatch) {
        matches.push({ bus, matchedStop: null });
        continue;
      }

      const stopMatch = bus.stops.find((stop) =>
        normalizeSearchText(stop).includes(normalizedQuery)
      );
      if (stopMatch) {
        matches.push({ bus, matchedStop: stopMatch });
      }
    }

    return matches;
  }, [normalizedQuery, buses]);

  if (loading && !refreshing) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Search
          </ThemedText>
          <ThemedText style={[styles.subtitle, { color: colors.secondaryText }]}>
            Find a bus, route, or stop for your journey.
          </ThemedText>
        </View>
        <LoadingState message="Loading buses..." />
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
            Search
          </ThemedText>
        </View>
        <StatusState
          icon="alert-circle-outline"
          iconColor={colors.danger}
          title="Unable to load buses"
          message={error}
          actionLabel="Try again"
          onAction={() => void loadBuses()}
        />
      </SafeAreaView>
    );
  }

  if (buses.length === 0) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={{ color: colors.text }}>
            Search
          </ThemedText>
          <ThemedText style={[styles.subtitle, { color: colors.secondaryText }]}>
            Find a bus, route, or stop for your journey.
          </ThemedText>
        </View>
        <StatusState
          icon="bus-outline"
          message="No buses or routes are currently available."
          actionLabel="Refresh"
          onAction={() => void loadBuses()}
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
            Search
          </ThemedText>
          <ThemedText style={[styles.subtitle, { color: colors.secondaryText }]}>
            Find a bus, route, or stop for your journey.
          </ThemedText>
        </View>

        <SearchInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClear={() => setSearchQuery('')}
        />

        {filteredResults.length === 0 ? (
          <StatusState
            icon="search-outline"
            title="No matches found"
            message={`No buses or stops matched "${searchQuery.trim()}".`}
            actionLabel="Clear search"
            onAction={() => setSearchQuery('')}
          />
        ) : (
          <View style={styles.resultsContainer}>
            <ThemedText style={[styles.resultsCount, { color: colors.secondaryText }]}>
              {isQueryEmpty
                ? `All active buses (${filteredResults.length})`
                : `${filteredResults.length} ${filteredResults.length === 1 ? 'result' : 'results'} found`}
            </ThemedText>

            <FlatList
              data={filteredResults}
              keyExtractor={(item) => item.bus.id}
              renderItem={({ item }) => (
                <SearchResultCard
                  bus={item.bus}
                  matchedStop={item.matchedStop}
                  onPress={() =>
                    router.push({
                      pathname: '/bus/[id]',
                      params: { id: item.bus.id },
                    })
                  }
                />
              )}
              contentContainerStyle={styles.listContent}
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void loadBuses(true)}
                  colors={[colors.primary]}
                  tintColor={colors.primary}
                />
              }
            />
          </View>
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
  resultsContainer: {
    flex: 1,
  },
  resultsCount: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginHorizontal: 20,
    marginBottom: 10,
    marginTop: 2,
  },
  listContent: {
    paddingBottom: 24,
  },
});
