import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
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

  const mapRef = useRef<MapView | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [layoutReady, setLayoutReady] = useState(false);

  const validStops = useMemo(
    () => (stops || []).filter((stop) => isValidCoordinate(stop.latitude, stop.longitude)),
    [stops]
  );

  const validBusLocation = useMemo(() => {
    if (!busLocation) return null;
    return isValidCoordinate(busLocation.latitude, busLocation.longitude) ? busLocation : null;
  }, [busLocation]);

  const stopCoordinates = useMemo(
    () => validStops.map((s) => ({ latitude: s.latitude, longitude: s.longitude })),
    [validStops]
  );

  const initialRegion = useMemo(() => {
    if (validStops.length === 0) {
      return {
        latitude: 12.9716,
        longitude: 77.5946,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };
    }

    if (validStops.length === 1) {
      return {
        latitude: validStops[0].latitude,
        longitude: validStops[0].longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      };
    }

    let minLat = validStops[0].latitude;
    let maxLat = validStops[0].latitude;
    let minLng = validStops[0].longitude;
    let maxLng = validStops[0].longitude;

    for (const s of validStops) {
      if (s.latitude < minLat) minLat = s.latitude;
      if (s.latitude > maxLat) maxLat = s.latitude;
      if (s.longitude < minLng) minLng = s.longitude;
      if (s.longitude > maxLng) maxLng = s.longitude;
    }

    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max((maxLat - minLat) * 1.5, 0.02),
      longitudeDelta: Math.max((maxLng - minLng) * 1.5, 0.02),
    };
  }, [validStops]);

  const fitAllMarkers = useCallback(() => {
    if (!mapRef.current || validStops.length === 0) return;

    const coords = [...stopCoordinates];
    if (validBusLocation) {
      coords.push({
        latitude: validBusLocation.latitude,
        longitude: validBusLocation.longitude,
      });
    }

    if (coords.length === 1) {
      mapRef.current.animateToRegion(
        {
          latitude: coords[0].latitude,
          longitude: coords[0].longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        },
        450
      );
      return;
    }

    mapRef.current.fitToCoordinates(coords, {
      edgePadding: { top: 56, right: 56, bottom: 56, left: 56 },
      animated: true,
    });
  }, [validStops.length, stopCoordinates, validBusLocation]);

  useEffect(() => {
    if (mapReady && layoutReady && validStops.length > 0) {
      fitAllMarkers();
    }
  }, [mapReady, layoutReady, validStops.length, stopCoordinates, fitAllMarkers]);

  if (validStops.length === 0) {
    return (
      <View
        style={[
          styles.emptyContainer,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Ionicons
          name="map-outline"
          size={40}
          color={colors.secondaryText}
          style={styles.emptyIcon}
        />
        <ThemedText style={[styles.emptyText, { color: colors.secondaryText }]}>
          No stop locations available to display on the map.
        </ThemedText>
      </View>
    );
  }

  return (
    <View
      style={[styles.mapContainer, { borderColor: colors.border }]}
      onLayout={() => setLayoutReady(true)}
    >
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_GOOGLE}
        initialRegion={initialRegion}
        onMapReady={() => setMapReady(true)}
        zoomEnabled={true}
        scrollEnabled={true}
        pitchEnabled={true}
        rotateEnabled={true}
      >
        {stopCoordinates.length >= 2 && (
          <Polyline
            coordinates={stopCoordinates}
            strokeColor={colors.primary}
            strokeWidth={3}
            lineDashPattern={[6, 4]}
          />
        )}

        {validStops.map((stop) => {
          const originalIndex = stops.findIndex((s) => s.id === stop.id);
          const stopNumber = originalIndex + 1;
          const isOrigin = originalIndex === 0;
          const isDestination = originalIndex === stops.length - 1;

          const pinBg = isOrigin ? colors.primary : isDestination ? '#EF4444' : '#6B7280';
          const pinBorder = isOrigin ? '#EEF2FF' : isDestination ? '#FEF2F2' : '#F3F4F6';

          return (
            <Marker
              key={stop.id}
              coordinate={{ latitude: stop.latitude, longitude: stop.longitude }}
              title={stop.stopName}
              description={stop.stopCode ? `Code: ${stop.stopCode}` : undefined}
              accessible={true}
              accessibilityLabel={`Stop ${stopNumber}: ${stop.stopName}${isOrigin ? ', Origin' : ''}${isDestination ? ', Destination' : ''}`}
            >
              <View style={styles.pinContainer}>
                <View style={[styles.pinBubble, { backgroundColor: pinBg, borderColor: pinBorder }]}>
                  <Text style={styles.pinText}>{stopNumber}</Text>
                </View>
                <View style={[styles.pinArrow, { borderTopColor: pinBg }]} />
              </View>
            </Marker>
          );
        })}

        {validBusLocation && (
          <Marker
            coordinate={{
              latitude: validBusLocation.latitude,
              longitude: validBusLocation.longitude,
            }}
            title={busNumber ? `Bus ${busNumber}` : 'Bus Location'}
            description={
              validBusLocation.speed_kph !== null && validBusLocation.speed_kph !== undefined
                ? `Speed: ${Math.round(validBusLocation.speed_kph)} km/h`
                : undefined
            }
            accessible={true}
            accessibilityLabel={busNumber ? `Bus ${busNumber}` : 'Bus Location'}
            zIndex={10}
          >
            <View style={styles.busMarkerContainer}>
              <View style={styles.busMarkerBubble}>
                <Ionicons name="bus" size={16} color="#FFFFFF" />
              </View>
              <View style={styles.busMarkerArrow} />
            </View>
          </Marker>
        )}
      </MapView>

      <Pressable
        onPress={fitAllMarkers}
        style={({ pressed }) => [
          styles.recenterButton,
          { backgroundColor: colors.background, borderColor: colors.border },
          pressed && { opacity: 0.8 },
        ]}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Recenter map to fit all stops"
      >
        <Ionicons name="locate-outline" size={18} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    height: 260,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    marginVertical: 10,
    position: 'relative',
  },
  recenterButton: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  emptyContainer: {
    height: 180,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    marginVertical: 10,
  },
  emptyIcon: {
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 20,
  },
  pinContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinBubble: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
  },
  pinText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  pinArrow: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    alignSelf: 'center',
    marginTop: -1,
  },
  busMarkerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  busMarkerBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10B981',
    borderColor: '#FFFFFF',
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  busMarkerArrow: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#10B981',
    alignSelf: 'center',
    marginTop: -1,
  },
});
