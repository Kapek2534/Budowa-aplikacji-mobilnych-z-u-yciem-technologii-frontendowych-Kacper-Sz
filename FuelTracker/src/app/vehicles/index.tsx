import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '../../components/EmptyState';
import { NoticeBanner } from '../../components/NoticeBanner';
import { PrimaryButton } from '../../components/PrimaryButton';
import { colors, MIN_TOUCH_SIZE, spacing } from '../../components/theme';
import { summarizeVehicle } from '../../domain/consumption';
import { FUEL_TYPE_LABELS } from '../../domain/types';
import { formatConsumption, formatRefuelCount } from '../../domain/units';
import { useFuelData } from '../../state/FuelDataContext';

export default function VehicleListScreen() {
  const router = useRouter();
  const { vehicles, refuels } = useFuelData();

  const summaries = useMemo(
    () =>
      new Map(
        vehicles.map((vehicle) => [
          vehicle.id,
          summarizeVehicle(refuels.filter((refuel) => refuel.vehicleId === vehicle.id)),
        ]),
      ),
    [vehicles, refuels],
  );

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <FlatList
        data={vehicles}
        keyExtractor={(vehicle) => vehicle.id}
        contentContainerStyle={[styles.list, vehicles.length === 0 && styles.listEmpty]}
        ListHeaderComponent={<NoticeBanner />}
        ListEmptyComponent={
          <EmptyState title="Brak pojazdów" message="Dodaj pierwszy pojazd, aby zapisywać tankowania." />
        }
        renderItem={({ item }) => {
          const summary = summaries.get(item.id);
          const refuelCount = formatRefuelCount(summary?.refuelCount ?? 0);
          const consumption =
            summary?.averageConsumptionHundredths != null
              ? `śr. ${formatConsumption(summary.averageConsumptionHundredths)}`
              : 'spalanie: brak danych';
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${FUEL_TYPE_LABELS[item.fuelType]}, ${refuelCount}, ${consumption}`}
              accessibilityHint="Otwiera podsumowanie pojazdu"
              onPress={() => router.push({ pathname: '/vehicles/[id]', params: { id: item.id } })}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            >
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.details}>
                {FUEL_TYPE_LABELS[item.fuelType]} · {refuelCount}
              </Text>
              <Text style={styles.consumption}>{consumption}</Text>
            </Pressable>
          );
        }}
      />
      <View style={styles.footer}>
        <PrimaryButton title="Dodaj pojazd" onPress={() => router.push('/vehicles/new')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    padding: spacing.md,
  },
  listEmpty: {
    flexGrow: 1,
  },
  item: {
    minHeight: MIN_TOUCH_SIZE,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  pressed: {
    opacity: 0.7,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  details: {
    fontSize: 14,
    color: colors.textMuted,
  },
  consumption: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
