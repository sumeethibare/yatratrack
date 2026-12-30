import React from 'react';
import { StyleSheet, View, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { RouteStopDetail, BusStopPrediction } from '@/types';
import { formatClockTime } from '@/utils/format';

interface RouteStopsTimelineProps {
  stops: RouteStopDetail[];
  savedStopIds: string[];
  onToggleSaveStop: (stopId: string) => Promise<void>;
  isStopActionLoading: Record<string, boolean>;
  currentStopId?: string | null;
  nextStopId?: string | null;
  selectedStopId?: string | null;
  onPressStop?: (stopId: string) => void;
  predictions?: BusStopPrediction[];
  isPredictionsStale?: boolean;
}

export function RouteStopsTimeline({
  stops,
  savedStopIds,
  onToggleSaveStop,
  isStopActionLoading,
  currentStopId,
  nextStopId,
  selectedStopId,
  onPressStop,
  predictions,
  isPredictionsStale,
}: RouteStopsTimelineProps) {
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const currentIndex = currentStopId ? stops.findIndex((s) => s.id === currentStopId) : -1;
  const nextIndex = nextStopId ? stops.findIndex((s) => s.id === nextStopId) : -1;
  const hasProgress = currentIndex !== -1 || nextIndex !== -1;

  return (
    <View style={styles.stopsList}>
      {stops.map((stop, index) => {
        const isFirst = index === 0;
        const isLast = index === stops.length - 1;
        const isSaved = savedStopIds.includes(stop.id);
        const isLoading = Boolean(isStopActionLoading[stop.id]);

        let stopState: 'completed' | 'current' | 'remaining' = 'remaining';
        if (currentIndex !== -1) {
          if (index < currentIndex) {
            stopState = 'completed';
          } else if (index === currentIndex) {
            stopState = 'current';
          }
        } else if (nextIndex !== -1 && index < nextIndex) {
          stopState = 'completed';
        }

        const isRemaining = stopState === 'remaining';
        const isSelected = selectedStopId === stop.id;
        const isNext = stop.id === nextStopId && stopState === 'remaining';

        const prediction = predictions?.find((p) => p.stop_id === stop.id);
        let etaDisplay = '';
        if (isRemaining && hasProgress) {
          if (prediction) {
            const timeStr = formatClockTime(prediction.estimated_arrival_at, false);
            etaDisplay = isPredictionsStale ? `ETA: ${timeStr} (Stale)` : `ETA: ${timeStr}`;
          } else {
            etaDisplay = 'ETA unavailable';
          }
        }

        let pinBg: string = colors.primary;
        let pinBorder: string = colors.primarySoft;
        let lineBg: string = colors.primary;

        if (stopState === 'completed') {
          pinBg = colors.secondaryText;
          pinBorder = colors.backgroundElement;
          lineBg = colors.border;
        } else if (stopState === 'current') {
          pinBg = colors.success;
          pinBorder = colors.successSoft;
          lineBg = colors.primary;
        }

        const bookmarkLabel = isSaved
          ? `Remove stop ${stop.stopName} from saved`
          : `Save stop ${stop.stopName}`;

        return (
          <Pressable
            key={stop.id}
            disabled={!isRemaining || !onPressStop}
            onPress={() => onPressStop?.(stop.id)}
            style={({ pressed }) => [
              styles.stopRow,
              isSelected && {
                backgroundColor: colors.primarySoft,
                borderRadius: 12,
                paddingHorizontal: 8,
                marginHorizontal: -8,
              },
              pressed && { opacity: 0.8 },
            ]}
          >
            <View style={styles.timelineColumn}>
              <View
                style={[
                  styles.circleMarker,
                  { backgroundColor: pinBg, borderColor: pinBorder },
                ]}
              >
                {stopState === 'completed' ? (
                  <Ionicons name="checkmark" size={11} color="#FFFFFF" />
                ) : (
                  <ThemedText style={styles.markerNumber}>{index + 1}</ThemedText>
                )}
              </View>
              {!isLast && <View style={[styles.timelineLine, { backgroundColor: lineBg }]} />}
            </View>

            <View style={styles.stopDetails}>
              <View style={styles.stopTextRow}>
                <ThemedText
                  style={[
                    styles.stopName,
                    { color: stopState === 'completed' ? colors.secondaryText : colors.text },
                    isSelected && { color: colors.primary },
                  ]}
                >
                  {stop.stopName}
                </ThemedText>
                {stop.stopCode ? (
                  <ThemedText style={[styles.stopCode, { color: colors.secondaryText }]}>
                    ({stop.stopCode})
                  </ThemedText>
                ) : null}
              </View>

              <View style={styles.tagsRow}>
                {isFirst && (
                  <View
                    style={[
                      styles.stopTag,
                      { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                    ]}
                  >
                    <ThemedText style={[styles.stopTagText, { color: colors.primary }]}>
                      Origin
                    </ThemedText>
                  </View>
                )}

                {isLast && (
                  <View
                    style={[
                      styles.stopTag,
                      { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder },
                    ]}
                  >
                    <ThemedText style={[styles.stopTagText, { color: colors.dangerText }]}>
                      Destination
                    </ThemedText>
                  </View>
                )}

                {stopState === 'current' && (
                  <View
                    style={[
                      styles.stopTag,
                      { backgroundColor: colors.successSoft, borderColor: colors.successBorder },
                    ]}
                  >
                    <ThemedText style={[styles.stopTagText, { color: colors.successText }]}>
                      Bus is here
                    </ThemedText>
                  </View>
                )}

                {isNext && (
                  <View
                    style={[
                      styles.stopTag,
                      { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder },
                    ]}
                  >
                    <ThemedText style={[styles.stopTagText, { color: colors.infoText }]}>
                      Next Stop
                    </ThemedText>
                  </View>
                )}

                {etaDisplay !== '' && (
                  <View
                    style={[
                      styles.stopTag,
                      {
                        backgroundColor: isSelected
                          ? colors.primarySoft
                          : colors.backgroundElement,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <ThemedText
                      style={[
                        styles.stopTagText,
                        { color: isSelected ? colors.primary : colors.secondaryText },
                      ]}
                    >
                      {etaDisplay}
                    </ThemedText>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.actionColumn}>
              <Pressable
                onPress={() => onToggleSaveStop(stop.id)}
                disabled={isLoading}
                style={({ pressed }) => [
                  styles.bookmarkButton,
                  pressed && styles.bookmarkButtonPressed,
                  isLoading && styles.bookmarkButtonDisabled,
                ]}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={bookmarkLabel}
                accessibilityHint="Toggles saving this stop to your favorites"
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Ionicons
                    name={isSaved ? 'bookmark' : 'bookmark-outline'}
                    size={22}
                    color={isSaved ? colors.primary : colors.secondaryText}
                  />
                )}
              </Pressable>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stopsList: {
    paddingLeft: 4,
  },
  stopRow: {
    flexDirection: 'row',
    minHeight: 64,
    alignItems: 'stretch',
    paddingVertical: 4,
  },
  timelineColumn: {
    width: 24,
    alignItems: 'center',
    position: 'relative',
  },
  circleMarker: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
    marginTop: 3,
  },
  markerNumber: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  timelineLine: {
    width: 2,
    position: 'absolute',
    top: 25,
    bottom: -4,
    zIndex: 1,
  },
  stopDetails: {
    flex: 1,
    paddingLeft: 14,
    paddingTop: 2,
    justifyContent: 'flex-start',
  },
  stopTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  stopName: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  stopCode: {
    fontSize: 13,
    marginLeft: 6,
    fontWeight: '500',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
    marginBottom: 6,
  },
  stopTag: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  stopTagText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  actionColumn: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 1,
  },
  bookmarkButton: {
    padding: 8,
    borderRadius: 8,
  },
  bookmarkButtonPressed: {
    opacity: 0.7,
  },
  bookmarkButtonDisabled: {
    opacity: 0.5,
  },
});
