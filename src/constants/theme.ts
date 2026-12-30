import '@/global.css';

import { Platform } from 'react-native';

const tintColorLight = '#4F46E5';
const tintColorDark = '#6366F1';

export const Colors = {
  light: {
    primary: tintColorLight,
    primarySoft: '#EEF2FF',
    primaryBorder: '#C7D2FE',
    text: '#111827',
    secondaryText: '#6B7280',
    textSecondary: '#6B7280',
    background: '#FFFFFF',
    backgroundElement: '#F3F4F6',
    backgroundSelected: '#E5E7EB',
    surfaceSubtle: 'rgba(17, 24, 39, 0.03)',
    card: '#F5F7FF',
    tint: tintColorLight,
    icon: '#6B7280',
    tabIconDefault: '#6B7280',
    tabIconSelected: tintColorLight,
    border: '#E5E7EB',
    danger: '#EF4444',
    dangerSoft: '#FEF2F2',
    dangerBorder: '#FCA5A5',
    dangerText: '#991B1B',
    success: '#10B981',
    successSoft: '#ECFDF5',
    successBorder: '#A7F3D0',
    successText: '#047857',
    warning: '#F59E0B',
    warningSoft: '#FFFBEB',
    warningBorder: '#FDE68A',
    warningText: '#B45309',
    info: '#0EA5E9',
    infoSoft: '#F0F9FF',
    infoBorder: '#BAE6FD',
    infoText: '#075985',
  },
  dark: {
    primary: tintColorDark,
    primarySoft: '#1E1B4B',
    primaryBorder: '#3730A3',
    text: '#F9FAFB',
    secondaryText: '#9CA3AF',
    textSecondary: '#9CA3AF',
    background: '#0F172A',
    backgroundElement: '#1E293B',
    backgroundSelected: '#334155',
    surfaceSubtle: 'rgba(255, 255, 255, 0.05)',
    card: '#1E293B',
    tint: tintColorDark,
    icon: '#9CA3AF',
    tabIconDefault: '#9CA3AF',
    tabIconSelected: tintColorDark,
    border: '#334155',
    danger: '#F87171',
    dangerSoft: '#2D1313',
    dangerBorder: '#7F1D1D',
    dangerText: '#FCA5A5',
    success: '#34D399',
    successSoft: '#064E3B',
    successBorder: '#065F46',
    successText: '#A7F3D0',
    warning: '#FBBF24',
    warningSoft: '#2D250C',
    warningBorder: '#78350F',
    warningText: '#FDE68A',
    info: '#38BDF8',
    infoSoft: '#0C2333',
    infoBorder: '#0C4A6E',
    infoText: '#BAE6FD',
  },
} as const;

export type AppColorScheme = 'light' | 'dark';
export type ThemeColors = (typeof Colors)[AppColorScheme];
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 640;
