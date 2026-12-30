import React, { useState, useCallback } from 'react';
import { ScrollView, StyleSheet, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors, MaxContentWidth } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { HomeHeader } from '@/components/home/HomeHeader';
import { HomeSearchCard } from '@/components/home/HomeSearchCard';
import { QuickActionCard } from '@/components/home/QuickActionCard';
import { useAuth } from '@/context/AuthContext';
import { fetchSavedCounts } from '@/services/favoritesService';

export default function HomeScreen() {
  const router = useRouter();
  const { user, isGuest } = useAuth();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  const [alertsCount, setAlertsCount] = useState(0);
  const [savedCounts, setSavedCounts] = useState({ routesCount: 0, stopsCount: 0 });

  useFocusEffect(
    useCallback(() => {
      if (isGuest || !user) {
        setSavedCounts({ routesCount: 0, stopsCount: 0 });
        return;
      }

      let isMounted = true;
      fetchSavedCounts()
        .then((counts) => {
          if (isMounted) setSavedCounts(counts);
        })
        .catch(() => {});

      return () => {
        isMounted = false;
      };
    }, [user, isGuest])
  );

  const totalSaved = savedCounts.routesCount + savedCounts.stopsCount;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <HomeHeader onAlertsCountChange={setAlertsCount} />

        {/* Active Alerts Banner */}
        {alertsCount > 0 && (
          <Pressable
            onPress={() => router.push('/alerts')}
            style={({ pressed }) => [
              styles.alertBanner,
              { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder },
              pressed && styles.buttonPressed,
            ]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`${alertsCount} active service alerts. Tap to view.`}
          >
            <Ionicons name="warning-outline" size={18} color={colors.warningText} />
            <ThemedText style={[styles.alertBannerText, { color: colors.warningText }]}>
              {alertsCount} active service {alertsCount === 1 ? 'alert' : 'alerts'}
            </ThemedText>
            <Ionicons name="chevron-forward" size={16} color={colors.warningText} />
          </Pressable>
        )}

        {/* Journey Hero Section */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <ThemedText style={[styles.heroHeading, { color: colors.text }]}>
            Where is your bus?
          </ThemedText>
          <ThemedText style={[styles.heroSubtext, { color: colors.secondaryText }]}>
            Search by bus number, route, or stop to track live locations and schedules.
          </ThemedText>
        </View>

        <HomeSearchCard onPress={() => router.push('/search')} />

        {/* Quick Access Grid */}
        <View style={styles.sectionContainer}>
          <ThemedText style={[styles.sectionHeading, { color: colors.text }]}>
            Quick access
          </ThemedText>

          <View style={styles.gridContainer}>
            <View style={styles.row}>
              <QuickActionCard
                title="Track a Bus"
                subtitle="Live GPS & ETAs"
                icon="bus"
                onPress={() => router.push('/search')}
              />
              <QuickActionCard
                title="Explore Routes"
                subtitle="Stops & maps"
                icon="map"
                onPress={() => router.push('/routes')}
              />
            </View>
            <View style={styles.row}>
              <QuickActionCard
                title="Offline Timetable"
                subtitle="Cached schedules"
                icon="time"
                onPress={() => router.push('/timetable')}
              />
              <QuickActionCard
                title="Service Alerts"
                subtitle={alertsCount > 0 ? `${alertsCount} active` : 'All clear'}
                icon="notifications"
                onPress={() => router.push('/alerts')}
              />
            </View>
          </View>
        </View>

        {/* Saved Journeys Summary Card */}
        <View style={[styles.savedCard, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <View style={styles.savedTextContent}>
            <View style={styles.savedHeaderRow}>
              <ThemedText style={[styles.savedTitle, { color: colors.text }]}>
                Saved journeys
              </ThemedText>
              {user && !isGuest && totalSaved > 0 ? (
                <View style={[styles.countPill, { backgroundColor: colors.primarySoft }]}>
                  <ThemedText style={[styles.countPillText, { color: colors.primary }]}>
                    {savedCounts.routesCount} {savedCounts.routesCount === 1 ? 'route' : 'routes'} •{' '}
                    {savedCounts.stopsCount} {savedCounts.stopsCount === 1 ? 'stop' : 'stops'}
                  </ThemedText>
                </View>
              ) : null}
            </View>
            <ThemedText style={[styles.savedDescription, { color: colors.secondaryText }]}>
              {user && !isGuest && totalSaved > 0
                ? 'Jump straight to your bookmarked routes and stops.'
                : 'Save your regular routes and stops for faster access.'}
            </ThemedText>
          </View>

          <Pressable
            onPress={() => router.push('/saved')}
            style={({ pressed }) => [
              styles.savedButton,
              { backgroundColor: colors.primary },
              pressed && styles.buttonPressed,
            ]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="View saved journeys"
          >
            <ThemedText style={styles.savedButtonText}>View saved</ThemedText>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 28,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  alertBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  heroCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  heroHeading: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  heroSubtext: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  sectionContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  gridContainer: {
    marginHorizontal: -6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  savedCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  savedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
    marginBottom: 6,
  },
  savedTextContent: {
    marginBottom: 16,
    width: '100%',
  },
  savedTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  savedDescription: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  savedButton: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.85,
  },
});
