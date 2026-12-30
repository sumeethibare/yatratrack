import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface QuickActionCardProps {
  title: string;
  subtitle?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress?: () => void;
  disabled?: boolean;
  soonLabel?: boolean;
}

export function QuickActionCard({
  title,
  subtitle,
  icon,
  onPress,
  disabled = false,
  soonLabel = false,
}: QuickActionCardProps) {
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[colorScheme];

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
        disabled && styles.disabledCard,
        !disabled && pressed && styles.pressed,
      ]}
      accessible={true}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={`${title}${soonLabel ? ', Coming Soon' : ''}`}
    >
      <View style={styles.content}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: disabled ? colors.backgroundElement : colors.primarySoft },
          ]}
        >
          <Ionicons
            name={icon}
            size={24}
            color={disabled ? colors.secondaryText : colors.primary}
          />
        </View>

        <View>
          <ThemedText
            style={[styles.title, { color: disabled ? colors.secondaryText : colors.text }]}
          >
            {title}
          </ThemedText>
          {subtitle ? (
            <ThemedText style={[styles.subtitle, { color: colors.secondaryText }]}>
              {subtitle}
            </ThemedText>
          ) : null}
        </View>

        {soonLabel && (
          <View
            style={[
              styles.soonBadge,
              { backgroundColor: colors.backgroundElement, borderColor: colors.border },
            ]}
          >
            <ThemedText style={[styles.soonText, { color: colors.secondaryText }]}>
              Soon
            </ThemedText>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    margin: 6,
    minHeight: 124,
    justifyContent: 'space-between',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  disabledCard: {
    opacity: 0.65,
    borderStyle: 'dashed',
    elevation: 0,
    shadowOpacity: 0,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  content: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  soonBadge: {
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  soonText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
