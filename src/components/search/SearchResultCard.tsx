import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { BusSearchItem } from '@/types';

interface SearchResultCardProps {
  bus: BusSearchItem;
  onPress: () => void;
  matchedStop?: string | null;
}

export function SearchResultCard({ bus, onPress, matchedStop }: SearchResultCardProps) {
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const accessibilityText = `Bus number ${bus.busNumber}, route name ${bus.routeName}, from ${bus.source} to ${bus.destination}, ${bus.stops.length} stops.`;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
        pressed && styles.pressed,
      ]}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityText}
      accessibilityHint="Navigates to bus details screen"
    >
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: colors.primary }]}>
          <ThemedText style={styles.badgeText}>{bus.busNumber}</ThemedText>
        </View>

        <ThemedText style={[styles.routeName, { color: colors.text }]} numberOfLines={1}>
          {bus.routeName}
        </ThemedText>

        <View
          style={[
            styles.stopsCountTag,
            { backgroundColor: colors.backgroundElement, borderColor: colors.border },
          ]}
        >
          <ThemedText style={[styles.stopsCountText, { color: colors.secondaryText }]}>
            {bus.stops.length} {bus.stops.length === 1 ? 'stop' : 'stops'}
          </ThemedText>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.pathContainer}>
        <View style={styles.stopRow}>
          <Ionicons
            name="radio-button-on"
            size={15}
            color={colors.primary}
            style={styles.stopIcon}
          />
          <ThemedText style={[styles.stopText, { color: colors.text }]} numberOfLines={1}>
            {bus.source}
          </ThemedText>
        </View>

        <View style={[styles.verticalLine, { borderColor: colors.border }]} />

        <View style={styles.stopRow}>
          <Ionicons name="location" size={15} color={colors.danger} style={styles.stopIcon} />
          <ThemedText style={[styles.stopText, { color: colors.text }]} numberOfLines={1}>
            {bus.destination}
          </ThemedText>
        </View>
      </View>

      {matchedStop ? (
        <View
          style={[
            styles.matchedStopRow,
            { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
          ]}
        >
          <Ionicons name="git-commit-outline" size={13} color={colors.primary} />
          <ThemedText
            style={[styles.matchedStopText, { color: colors.primary }]}
            numberOfLines={1}
          >
            Via stop: {matchedStop}
          </ThemedText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  routeName: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  stopsCountTag: {
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  stopsCountText: {
    fontSize: 10,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    width: '100%',
    marginBottom: 12,
  },
  pathContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    paddingLeft: 2,
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  stopIcon: {
    marginRight: 10,
  },
  stopText: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  verticalLine: {
    height: 12,
    borderLeftWidth: 1.5,
    marginLeft: 6.5,
    marginVertical: 2,
  },
  matchedStopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  matchedStopText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
