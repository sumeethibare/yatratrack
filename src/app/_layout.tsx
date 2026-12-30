import { useEffect } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider, Stack, SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { Colors } from '@/constants/theme';
import { isSupabaseConfigured } from '@/lib/supabase';
import { StatusState } from '@/components/StatusState';

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = {
  anchor: '(tabs)',
};

function RootNavigator() {
  const { user, initializing, isGuest } = useAuth();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  useEffect(() => {
    if (!initializing) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [initializing]);

  if (!isSupabaseConfigured) {
    return (
      <View style={[styles.fullScreen, { backgroundColor: colors.background }]}>
        <StatusState
          icon="settings-outline"
          iconColor={colors.warning}
          title="Configuration Missing"
          message="Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env file, then restart the app."
        />
      </View>
    );
  }

  if (initializing) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const isAuthenticated = Boolean(user || isGuest);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!isAuthenticated} redirectTo="/(tabs)">
        <Stack.Screen name="auth" options={{ animation: 'fade' }} />
      </Stack.Protected>

      <Stack.Protected guard={isAuthenticated} redirectTo="/auth">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="bus/[id]" />
        <Stack.Screen name="route/[id]" />
        <Stack.Screen name="timetable" />
        <Stack.Screen name="alerts" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <AuthProvider>
      <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
        <RootNavigator />
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </ThemeProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
