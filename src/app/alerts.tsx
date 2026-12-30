import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  Pressable,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors, MaxContentWidth } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { LoadingState, StatusState } from '@/components/StatusState';
import { fetchActiveAlerts } from '@/services/alertsService';
import type { ServiceAlert } from '@/types';
import { formatDateTime, getErrorMessage } from '@/utils/format';

type SeverityFilter = 'all' | ServiceAlert['severity'];

const SEVERITY_ORDER: Record<ServiceAlert['severity'], number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const FILTERS: { key: SeverityFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'critical', label: 'Critical' },
  { key: 'warning', label: 'Warning' },
  { key: 'info', label: 'Info' },
];

export default function AlertsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const [alerts, setAlerts] = useState<ServiceAlert[]>([]);
  const [filter, setFilter] = useState<SeverityFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadAlerts = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await fetchActiveAlerts();
      const sorted = [...data].sort((a, b) => {
        const orderDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
        if (orderDiff !== 0) return orderDiff;
        return new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime();
      });

      if (mountedRef.current) {
        setAlerts(sorted);
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err, "Couldn't load service alerts."));
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const filteredAlerts = useMemo(() => {
    if (filter === 'all') return alerts;
    return alerts.filter((a) => a.severity === filter);
  }, [alerts, filter]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const getSeverityStyle = (severity: ServiceAlert['severity']) => {
    switch (severity) {
      case 'critical':
        return {
          bg: colors.dangerSoft,
          border: colors.dangerBorder,
          text: colors.dangerText,
          badgeBg: colors.danger,
          badgeText: '#FFFFFF',
          icon: 'alert-circle' as const,
          iconColor: colors.danger,
        };
      case 'warning':
        return {
          bg: colors.warningSoft,
          border: colors.warningBorder,
          text: colors.warningText,
          badgeBg: colors.warning,
          badgeText: colorScheme === 'dark' ? '#111827' : '#FFFFFF',
          icon: 'warning' as const,
          iconColor: colors.warning,
        };
      default:
        return {
          bg: colors.infoSoft,
          border: colors.infoBorder,
          text: colors.infoText,
          badgeBg: colors.info,
          badgeText: colorScheme === 'dark' ? '#0F172A' : '#FFFFFF',
          icon: 'information-circle' as const,
          iconColor: colors.info,
        };
    }
  };

  const renderAlertItem = ({ item }: { item: ServiceAlert }) => {
    const sevStyle = getSeverityStyle(item.severity);

    return (
      <View
        style={[
          styles.alertCard,
          { backgroundColor: sevStyle.bg, borderColor: sevStyle.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <Ionicons
              name={sevStyle.icon}
              size={20}
              color={sevStyle.iconColor}
              style={styles.alertIcon}
            />
            <ThemedText style={[styles.alertTitle, { color: sevStyle.text }]}>
              {item.title}
            </ThemedText>
          </View>
          <View style={[styles.severityBadge, { backgroundColor: sevStyle.badgeBg }]}>
            <ThemedText style={[styles.severityBadgeText, { color: sevStyle.badgeText }]}>
              {item.severity}
            </ThemedText>
          </View>
        </View>

        <ThemedText style={[styles.alertMessage, { color: colors.text }]}>
          {item.message}
        </ThemedText>

        <View style={[styles.cardFooter, { borderTopColor: sevStyle.border }]}>
          <View style={styles.timeContainer}>
            <Ionicons
              name="time-outline"
              size={14}
              color={colors.secondaryText}
              style={styles.footerIcon}
            />
            <ThemedText style={[styles.alertTime, { color: colors.secondaryText }]}>
              Active since {formatDateTime(item.starts_at) || 'Unknown'}
            </ThemedText>
          </View>

          {(item.routes || item.buses) && (
            <View style={styles.pillContainer}>
              {item.routes && (
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/route/[id]',
                      params: { id: item.routes!.id },
                    })
                  }
                  style={({ pressed }) => [
                    styles.pill,
                    { backgroundColor: colors.background, borderColor: colors.border },
                    pressed && { opacity: 0.75 },
                  ]}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`View route ${item.routes.route_code}`}
                >
                  <Ionicons
                    name="git-branch-outline"
                    size={12}
                    color={colors.primary}
                    style={styles.pillIcon}
                  />
                  <ThemedText style={[styles.pillText, { color: colors.text }]}>
                    Route {item.routes.route_code}
                  </ThemedText>
                </Pressable>
              )}
              {item.buses && (
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/bus/[id]',
                      params: { id: item.buses!.id },
                    })
                  }
                  style={({ pressed }) => [
                    styles.pill,
                    { backgroundColor: colors.background, borderColor: colors.border },
                    pressed && { opacity: 0.75 },
                  ]}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Track bus ${item.buses.bus_number}`}
                >
                  <Ionicons
                    name="bus-outline"
                    size={12}
                    color={colors.primary}
                    style={styles.pillIcon}
                  />
                  <ThemedText style={[styles.pillText, { color: colors.text }]}>
                    Bus {item.buses.bus_number}
                  </ThemedText>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </View>
    );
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
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <ThemedText style={[styles.headerTitle, { color: colors.text }]}>
          Service alerts
        </ThemedText>
        <Pressable
          onPress={() => void loadAlerts(true)}
          disabled={loading || refreshing}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Refresh alerts"
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="refresh" size={22} color={colors.text} />
          )}
        </Pressable>
      </View>

      {alerts.length > 0 && (
        <View style={styles.filterRow}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <ThemedText
                  style={[
                    styles.filterChipText,
                    { color: active ? '#FFFFFF' : colors.secondaryText },
                  ]}
                >
                  {f.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.contentBody}>
        {loading && !refreshing ? (
          <LoadingState message="Loading service alerts..." />
        ) : error ? (
          <StatusState
            icon="alert-circle-outline"
            iconColor={colors.danger}
            title="Unable to load alerts"
            message={error}
            actionLabel="Retry"
            onAction={() => void loadAlerts()}
          />
        ) : alerts.length === 0 ? (
          <StatusState
            icon="checkmark-circle-outline"
            iconColor={colors.success}
            title="All clear"
            message="There are no active service alerts right now."
          />
        ) : filteredAlerts.length === 0 ? (
          <StatusState
            icon="filter-outline"
            message={`No ${filter} alerts right now.`}
            actionLabel="Show all"
            onAction={() => setFilter('all')}
          />
        ) : (
          <FlatList
            data={filteredAlerts}
            keyExtractor={(item) => item.id}
            renderItem={renderAlertItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadAlerts(true)}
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
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    paddingHorizontal: 8,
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
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  contentBody: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  alertCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 8,
  },
  alertIcon: {
    marginRight: 8,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  severityBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  alertMessage: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    rowGap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerIcon: {
    marginRight: 4,
  },
  alertTime: {
    fontSize: 12,
    fontWeight: '500',
  },
  pillContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillIcon: {
    marginRight: 4,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
