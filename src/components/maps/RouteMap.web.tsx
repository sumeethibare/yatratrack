import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { RouteStopDetail, BusCurrentState } from '@/types';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { ThemedText } from '@/components/themed-text';
import { isValidCoordinate } from '@/utils/format';

interface RouteMapProps {
  stops: RouteStopDetail[];
  busLocation?: BusCurrentState | null;
  busNumber?: string;
}

export default function RouteMap({ stops, busLocation, busNumber }: RouteMapProps) {
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const validStops = (stops || []).filter((stop) =>
    isValidCoordinate(stop.latitude, stop.longitude)
  );

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Ionicons name="map-outline" size={32} color={colors.primary} style={styles.icon} />
      <ThemedText style={[styles.title, { color: colors.text }]}>
        Interactive map is available on Android &amp; iOS
      </ThemedText>
      <ThemedText style={[styles.subtitle, { color: colors.secondaryText }]}>
        {validStops.length} mapped {validStops.length === 1 ? 'stop' : 'stops'}
        {busLocation
          ? ` • ${busNumber ? `Bus ${busNumber}` : 'Bus'} at ${busLocation.latitude.toFixed(4)}, ${busLocation.longitude.toFixed(4)}`
          : ''}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 180,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginVertical: 10,
  },
  icon: {
    marginBottom: 10,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
});
