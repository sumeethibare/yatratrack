import type { ThemeColors } from '@/constants/theme';
import type { BusRouteProgress } from '@/types';

export type FreshnessStatus = 'live' | 'stale' | 'none' | 'reconnecting';

export function getFreshnessColors(status: FreshnessStatus, colors: ThemeColors) {
  switch (status) {
    case 'live':
      return {
        dot: colors.success,
        bg: colors.successSoft,
        border: colors.successBorder,
        text: colors.successText,
        label: 'Live',
      };
    case 'stale':
      return {
        dot: colors.warning,
        bg: colors.warningSoft,
        border: colors.warningBorder,
        text: colors.warningText,
        label: 'Stale',
      };
    case 'reconnecting':
      return {
        dot: colors.danger,
        bg: colors.dangerSoft,
        border: colors.dangerBorder,
        text: colors.dangerText,
        label: 'Reconnecting',
      };
    default:
      return {
        dot: colors.secondaryText,
        bg: colors.backgroundElement,
        border: colors.border,
        text: colors.secondaryText,
        label: 'No Live Data',
      };
  }
}

export function getProgressBadgeStyle(
  progress: BusRouteProgress | null,
  freshness: FreshnessStatus,
  colors: ThemeColors
) {
  if (!progress) {
    return {
      dot: colors.secondaryText,
      bg: colors.backgroundElement,
      text: colors.secondaryText,
      label: 'No Progress',
    };
  }

  if (freshness === 'reconnecting') {
    return {
      dot: colors.danger,
      bg: colors.dangerSoft,
      text: colors.dangerText,
      label: 'Reconnecting',
    };
  }

  let baseLabel = 'Unknown';
  let bg: string = colors.backgroundElement;
  let text: string = colors.secondaryText;
  let dot: string = colors.secondaryText;

  switch (progress.status) {
    case 'on_time':
      baseLabel = 'On Time';
      bg = colors.successSoft;
      text = colors.successText;
      dot = colors.success;
      break;
    case 'delayed':
      baseLabel = progress.delay_minutes > 0 ? `Delayed (${progress.delay_minutes}m)` : 'Delayed';
      bg = colors.warningSoft;
      text = colors.warningText;
      dot = colors.warning;
      break;
    case 'reached_destination':
      baseLabel = 'Reached Dest.';
      bg = colors.backgroundElement;
      text = colors.text;
      dot = colors.secondaryText;
      break;
    case 'out_of_service':
      baseLabel = 'Out of Service';
      bg = colors.dangerSoft;
      text = colors.dangerText;
      dot = colors.danger;
      break;
  }

  if (freshness === 'stale') {
    return {
      dot: colors.warning,
      bg: colors.warningSoft,
      text: colors.warningText,
      label: `${baseLabel} (Stale)`,
    };
  }

  return { dot, bg, text, label: baseLabel };
}
