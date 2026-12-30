import React from 'react';
import { StyleSheet, View, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface StatusStateProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconColor?: string;
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function StatusState({
  icon,
  iconColor,
  title,
  message,
  actionLabel,
  onAction,
}: StatusStateProps) {
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  return (
    <View style={styles.container}>
      <Ionicons
        name={icon}
        size={60}
        color={iconColor ?? colors.secondaryText}
        style={styles.icon}
      />
      {title ? (
        <ThemedText style={[styles.title, { color: colors.text }]}>{title}</ThemedText>
      ) : null}
      <ThemedText style={[styles.message, { color: colors.secondaryText }]}>
        {message}
      </ThemedText>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: colors.primary },
            pressed && styles.buttonPressed,
          ]}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <ThemedText style={styles.buttonText}>{actionLabel}</ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      <ThemedText style={[styles.loadingMessage, { color: colors.secondaryText }]}>
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 36,
    paddingVertical: 24,
  },
  icon: {
    opacity: 0.75,
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    textAlign: 'center',
  },
  loadingMessage: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 12,
  },
  button: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
