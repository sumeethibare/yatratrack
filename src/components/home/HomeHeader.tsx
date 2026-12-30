import React, { useState, useCallback } from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { fetchActiveAlertsCount } from '@/services/alertsService';

interface HomeHeaderProps {
  onAlertsCountChange?: (count: number) => void;
}

export function HomeHeader({ onAlertsCountChange }: HomeHeaderProps) {
  const router = useRouter();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];
  const [activeCount, setActiveCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      async function getAlertsCount() {
        try {
          const count = await fetchActiveAlertsCount();
          if (isMounted) {
            setActiveCount(count);
            onAlertsCountChange?.(count);
          }
        } catch (err) {
          console.error('Failed to load active alerts count for header:', err);
        }
      }
      void getAlertsCount();
      return () => {
        isMounted = false;
      };
    }, [onAlertsCountChange])
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerTextContainer}>
        <ThemedText style={[styles.title, { color: colors.primary }]}>
          YatraTrack
        </ThemedText>
        <ThemedText style={[styles.subtitle, { color: colors.secondaryText }]}>
          Passenger Bus Tracking
        </ThemedText>
      </View>

      <Pressable
        onPress={() => router.push('/alerts')}
        style={({ pressed }) => [
          styles.bellButton,
          { borderColor: colors.border, backgroundColor: colors.card },
          pressed && styles.pressed,
        ]}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="View service alerts"
        accessibilityHint={`Shows active transit and service alerts. Current active count is ${activeCount}`}
      >
        <Ionicons name="notifications-outline" size={22} color={colors.text} />
        {activeCount > 0 && (
          <View style={[styles.badge, { borderColor: colors.background }]}>
            <ThemedText style={styles.badgeText}>
              {activeCount > 99 ? '99+' : activeCount}
            </ThemedText>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  bellButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginLeft: 12,
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: '#EF4444',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  pressed: {
    opacity: 0.75,
  },
});
