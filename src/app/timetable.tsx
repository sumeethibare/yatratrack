import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  Pressable,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors, MaxContentWidth } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  getCachedTimetable,
  fetchAndCacheTimetable,
  type CachedSchedule,
} from '@/services/timetableCache';
import { BusScheduleList } from '@/components/schedules/BusScheduleList';
import { SearchInput } from '@/components/search/SearchInput';
import { LoadingState, StatusState } from '@/components/StatusState';
import type { BusSchedule } from '@/types';
import { formatDateTime, normalizeSearchText } from '@/utils/format';

export default function OfflineTimetableScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const [schedules, setSchedules] = useState<CachedSchedule[]>([]);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [filterQuery, setFilterQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'updating' | 'synced' | 'cached' | 'error'>('updating');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    let localCache = null;
    try {
      localCache = await getCachedTimetable();
      if (localCache && mountedRef.current) {
        setSchedules(localCache.schedules);
        setCachedAt(localCache.cachedAt);
        setStatus('cached');
      }
    } catch (cacheErr) {
      console.error('Failed to load local timetable cache:', cacheErr);
    }

    try {
      if (!isManualRefresh && localCache && mountedRef.current) {
        setStatus('updating');
      }
      const remoteData = await fetchAndCacheTimetable();
      if (mountedRef.current) {
        setSchedules(remoteData.schedules);
        setCachedAt(remoteData.cachedAt);
        setStatus('synced');
      }
    } catch (remoteErr) {
      console.warn('Failed to fetch remote timetable, using cache if available:', remoteErr);
      if (mountedRef.current) {
        if (localCache) {
          setStatus('cached');
        } else {
          setStatus('error');
          setError('No internet connection and no cached schedule data found.');
        }
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const groupedRoutes = useMemo(() => {
    const normalized = normalizeSearchText(filterQuery);
    const groups: Record<string, { routeName: string; routeId: string; list: CachedSchedule[] }> =
      {};

    for (const item of schedules) {
      if (
        normalized &&
        !normalizeSearchText(item.routeName).includes(normalized) &&
        !normalizeSearchText(item.busNumber).includes(normalized)
      ) {
        continue;
      }

      if (!groups[item.routeId]) {
        groups[item.routeId] = { routeName: item.routeName, routeId: item.routeId, list: [] };
      }
      groups[item.routeId].list.push(item);
    }

    for (const group of Object.values(groups)) {
      group.list.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
    }

    return Object.values(groups).sort((a, b) => a.routeName.localeCompare(b.routeName));
  }, [schedules, filterQuery]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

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
          accessibilityLabel="Back to home"
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <ThemedText style={[styles.headerTitle, { color: colors.text }]}>
          Offline timetable
        </ThemedText>
        <Pressable
          onPress={() => void loadData(true)}
          disabled={loading || refreshing}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Refresh timetable"
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="refresh" size={22} color={colors.text} />
          )}
        </Pressable>
      </View>

      {status === 'synced' && cachedAt && (
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: colors.successSoft, borderColor: colors.successBorder },
          ]}
        >
          <Ionicons name="checkmark-circle" size={16} color={colors.successText} />
          <ThemedText style={[styles.statusText, { color: colors.successText }]}>
            Online • Synced {formatDateTime(cachedAt)}
          </ThemedText>
        </View>
      )}

      {status === 'cached' && cachedAt && (
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder },
          ]}
        >
          <Ionicons name="cloud-offline-outline" size={16} color={colors.warningText} />
          <ThemedText style={[styles.statusText, { color: colors.warningText }]}>
            Offline cache • Saved {formatDateTime(cachedAt)}
          </ThemedText>
        </View>
      )}

      {status === 'updating' && (
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder },
          ]}
        >
          <ActivityIndicator size="small" color={colors.infoText} />
          <ThemedText style={[styles.statusText, { color: colors.infoText }]}>
            Updating timetable from server...
          </ThemedText>
        </View>
      )}

      {loading && !refreshing && schedules.length === 0 ? (
        <LoadingState message="Loading timetable..." />
      ) : status === 'error' && schedules.length === 0 ? (
        <StatusState
          icon="alert-circle"
          iconColor={colors.danger}
          title="Unable to load timetable"
          message={error || 'Please check your connection and try again.'}
          actionLabel="Retry"
          onAction={() => void loadData(false)}
        />
      ) : schedules.length === 0 ? (
        <StatusState
          icon="time-outline"
          title="Timetable is empty"
          message="No schedules are currently available."
        />
      ) : (
        <View style={styles.inner}>
          <SearchInput
            value={filterQuery}
            onChangeText={setFilterQuery}
            onClear={() => setFilterQuery('')}
            placeholder="Filter timetable by route or bus number"
          />

          {groupedRoutes.length === 0 ? (
            <StatusState
              icon="search-outline"
              message={`No schedules matched "${filterQuery.trim()}".`}
              actionLabel="Clear filter"
              onAction={() => setFilterQuery('')}
            />
          ) : (
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardDismissMode="on-drag"
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void loadData(true)}
                  colors={[colors.primary]}
                  tintColor={colors.primary}
                />
              }
            >
              {groupedRoutes.map((group) => {
                const listSchedules: BusSchedule[] = group.list.map((s) => ({
                  id: s.id,
                  routeId: s.routeId,
                  busId: s.busId,
                  busNumber: s.busNumber,
                  departureTime: s.departureTime,
                  arrivalTime: s.arrivalTime,
                  arrivalDayOffset: s.arrivalDayOffset,
                  serviceDays: s.serviceDays,
                  platform: s.platform,
                  isActive: true,
                }));

                return (
                  <View key={group.routeId} style={styles.routeSection}>
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: '/route/[id]',
                          params: { id: group.routeId },
                        })
                      }
                      style={[styles.routeHeader, { borderBottomColor: colors.border }]}
                    >
                      <Ionicons
                        name="git-compare-outline"
                        size={18}
                        color={colors.primary}
                        style={styles.routeIcon}
                      />
                      <ThemedText style={[styles.routeTitle, { color: colors.text }]}>
                        {group.routeName}
                      </ThemedText>
                      <Ionicons name="chevron-forward" size={16} color={colors.secondaryText} />
                    </Pressable>
                    <BusScheduleList schedules={listSchedules} showBusInfo={true} />
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}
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
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scrollContent: {
    paddingTop: 8,
    paddingBottom: 28,
  },
  routeSection: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  routeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  routeIcon: {
    marginRight: 8,
  },
  routeTitle: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
});
