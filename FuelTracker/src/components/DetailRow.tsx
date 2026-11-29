import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from './theme';

interface DetailRowProps {
  label: string;
  value: string;
  highlight?: boolean;
  stacked?: boolean;
}

export function DetailRow({ label, value, highlight = false, stacked = false }: DetailRowProps) {
  return (
    <View
      style={[styles.row, stacked && styles.rowStacked]}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, stacked && styles.valueStacked, highlight && styles.highlight]}>
        {value}
      </Text>
    </View>
  );
}

export function DetailCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  rowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  label: {
    fontSize: 15,
    color: colors.textMuted,
    flexShrink: 1,
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
    textAlign: 'right',
  },
  valueStacked: {
    textAlign: 'left',
  },
  highlight: {
    color: colors.primary,
  },
});
