import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface HomeSearchCardProps {
  onPress: () => void;
}

export function HomeSearchCard({ onPress }: HomeSearchCardProps) {
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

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
      accessibilityLabel="Search bus, route, stop or destination"
      accessibilityHint="Navigates to the search page"
    >
      <View style={styles.content}>
        <Ionicons name="search" size={20} color={colors.primary} style={styles.icon} />
        <ThemedText style={[styles.placeholder, { color: colors.secondaryText }]}>
          Search bus, route, stop or destination
        </ThemedText>
        <Ionicons name="chevron-forward" size={18} color={colors.secondaryText} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginHorizontal: 20,
    marginBottom: 20,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  pressed: {
    opacity: 0.85,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 12,
  },
  placeholder: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
});
