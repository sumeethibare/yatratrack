import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { BusSchedule } from '@/types';
import { formatScheduleTime, formatServiceDays } from '@/utils/format';

export { formatScheduleTime as formatTime, formatServiceDays };

interface BusScheduleListProps {
  schedules: BusSchedule[];
  showBusInfo?: boolean;
}

export function BusScheduleList({ schedules, showBusInfo = false }: BusScheduleListProps) {
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  if (!schedules || schedules.length === 0) {
    return (
      <View
        style={[
          styles.emptyContainer,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Ionicons
          name="time-outline"
          size={22}
          color={colors.secondaryText}
          style={styles.emptyIcon}
        />
        <ThemedText style={[styles.emptyText, { color: colors.secondaryText }]}>
          No active schedules found.
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.listContainer}>
      {schedules.map((schedule) => {
        const depFormatted = formatScheduleTime(schedule.departureTime);
        const arrFormatted = formatScheduleTime(schedule.arrivalTime);
        const serviceDaysText = formatServiceDays(schedule.serviceDays);

        return (
          <View
            key={schedule.id}
            style={[
              styles.scheduleCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.timeRow}>
              <View style={styles.timeBlock}>
                <ThemedText style={[styles.timeLabel, { color: colors.secondaryText }]}>
                  DEPARTS
                </ThemedText>
                <ThemedText style={[styles.timeText, { color: colors.text }]}>
                  {depFormatted}
                </ThemedText>
              </View>

              <Ionicons
                name="arrow-forward"
                size={18}
                color={colors.primary}
                style={styles.arrowIcon}
              />

              <View style={styles.timeBlock}>
                <ThemedText style={[styles.timeLabel, { color: colors.secondaryText }]}>
                  ARRIVES
                </ThemedText>
                <View style={styles.arrivalContainer}>
                  <ThemedText style={[styles.timeText, { color: colors.text }]}>
                    {arrFormatted}
                  </ThemedText>
                  {schedule.arrivalDayOffset === 1 && (
                    <View
                      style={[
                        styles.offsetBadge,
                        { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder },
                      ]}
                    >
                      <ThemedText style={[styles.offsetBadgeText, { color: colors.warningText }]}>
                        +1 Day
                      </ThemedText>
                    </View>
                  )}
                </View>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.detailsRow}>
              <View style={styles.detailItem}>
                <Ionicons
                  name="business-outline"
                  size={14}
                  color={colors.secondaryText}
                  style={styles.detailIcon}
                />
                <ThemedText style={[styles.detailText, { color: colors.secondaryText }]}>
                  Platform: {schedule.platform || 'TBD'}
                </ThemedText>
              </View>

              <View style={styles.detailItem}>
                <Ionicons
                  name="calendar-outline"
                  size={14}
                  color={colors.secondaryText}
                  style={styles.detailIcon}
                />
                <ThemedText style={[styles.detailText, { color: colors.secondaryText }]}>
                  {serviceDaysText}
                </ThemedText>
              </View>
            </View>

            {showBusInfo && schedule.busNumber && (
              <View style={styles.busInfoRow}>
                <View style={[styles.busBadge, { backgroundColor: colors.backgroundElement }]}>
                  <Ionicons
                    name="bus-outline"
                    size={12}
                    color={colors.text}
                    style={styles.busBadgeIcon}
                  />
                  <ThemedText style={[styles.busBadgeText, { color: colors.text }]}>
                    {schedule.busNumber}
                    {schedule.busDisplayName ? ` (${schedule.busDisplayName})` : ''}
                  </ThemedText>
                </View>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  listContainer: {
    gap: 12,
  },
  scheduleCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeBlock: {
    flex: 1,
  },
  timeLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  timeText: {
    fontSize: 16,
    fontWeight: '700',
  },
  arrowIcon: {
    marginHorizontal: 12,
  },
  arrivalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  offsetBadge: {
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  offsetBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIcon: {
    marginRight: 4,
  },
  detailText: {
    fontSize: 12,
    fontWeight: '500',
  },
  busInfoRow: {
    marginTop: 10,
    flexDirection: 'row',
  },
  busBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  busBadgeIcon: {
    marginRight: 4,
  },
  busBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyContainer: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    marginRight: 8,
  },
  emptyText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
