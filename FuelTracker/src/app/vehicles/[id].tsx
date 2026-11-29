import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DetailCard, DetailRow } from '../../components/DetailRow';
import { EmptyState } from '../../components/EmptyState';
import { MessageBanner } from '../../components/MessageBanner';
import { NoticeBanner } from '../../components/NoticeBanner';
import { PrimaryButton } from '../../components/PrimaryButton';
import { colors, spacing } from '../../components/theme';
import { summarizeVehicle } from '../../domain/consumption';
import { FUEL_TYPE_LABELS, Vehicle } from '../../domain/types';
import {
  formatConsumption,
  formatCost,
  formatDate,
  formatOdometer,
  formatRefuelCount,
  formatVolume,
} from '../../domain/units';
import { useFuelData } from '../../state/FuelDataContext';

export default function VehicleSummaryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vehicles, refuels, removeVehicle } = useFuelData();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const vehicle = vehicles.find((item) => item.id === id);
  const vehicleRefuels = useMemo(
    () => refuels.filter((refuel) => refuel.vehicleId === id),
    [refuels, id],
  );
  const summary = useMemo(() => summarizeVehicle(vehicleRefuels), [vehicleRefuels]);

  if (!vehicle) {
    if (deleting) {
      return null;
    }
    return (
      <EmptyState
        title="Nie znaleziono pojazdu"
        message="Ten pojazd nie istnieje lub został usunięty."
        actionTitle="Wróć do listy"
        onAction={() => router.back()}
      />
    );
  }

  async function handleDelete(target: Vehicle) {
    setDeleting(true);
    setDeleteError(null);
    const result = await removeVehicle(target.id);
    if (result.ok) {
      router.back();
      return;
    }
    setDeleting(false);
    setDeleteError(result.message);
  }

  function requestDelete(target: Vehicle) {
    if (vehicleRefuels.length > 0) {
      handleDelete(target);
      return;
    }
    Alert.alert(
      'Usunąć pojazd?',
      `Pojazd „${target.name}” zostanie trwale usunięty. Tej operacji nie można cofnąć.`,
      [
        { text: 'Anuluj', style: 'cancel' },
        { text: 'Usuń', style: 'destructive', onPress: () => handleDelete(target) },
      ],
    );
  }

  const averagePriceCents =
    summary.totalVolumeMl > 0
      ? Math.round((summary.totalCostCents * 1000) / summary.totalVolumeMl)
      : null;

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <NoticeBanner />
        {deleteError ? <MessageBanner message={deleteError} type="error" /> : null}

        <Text style={styles.title} accessibilityRole="header">
          {vehicle.name}
        </Text>
        <Text style={styles.subtitle}>{FUEL_TYPE_LABELS[vehicle.fuelType]}</Text>

        <Text style={styles.sectionTitle} accessibilityRole="header">
          Podsumowanie
        </Text>
        <DetailCard>
          <DetailRow
            label="Średnie spalanie"
            value={
              summary.averageConsumptionHundredths !== null
                ? formatConsumption(summary.averageConsumptionHundredths)
                : 'Brak danych'
            }
            highlight={summary.averageConsumptionHundredths !== null}
          />
          <DetailRow
            label="Ostatnie spalanie"
            value={
              summary.lastConsumptionHundredths !== null
                ? formatConsumption(summary.lastConsumptionHundredths)
                : 'Brak danych'
            }
          />
          <DetailRow label="Dystans objęty obliczeniami" value={formatOdometer(summary.trackedDistanceKm)} />
          <DetailRow label="Liczba tankowań" value={formatRefuelCount(summary.refuelCount)} />
          <DetailRow label="Łącznie paliwa" value={formatVolume(summary.totalVolumeMl)} />
          <DetailRow label="Łączny koszt" value={formatCost(summary.totalCostCents)} />
          {averagePriceCents !== null ? (
            <DetailRow label="Średnia cena za litr" value={`${formatCost(averagePriceCents)}/l`} />
          ) : null}
        </DetailCard>

        <Text style={styles.sectionTitle} accessibilityRole="header">
          Spalanie między tankowaniami do pełna
        </Text>
        {summary.segments.length === 0 ? (
          <MessageBanner
            type="success"
            message="Spalanie zostanie obliczone po co najmniej dwóch tankowaniach do pełna. Paliwo z tankowań częściowych pomiędzy nimi jest doliczane."
          />
        ) : (
          <DetailCard>
            {[...summary.segments].reverse().map((segment) => (
              <DetailRow
                key={segment.toRefuelId}
                label={`${formatDate(segment.startDate)} - ${formatDate(segment.endDate)}\n${formatOdometer(segment.distanceKm)}, ${formatVolume(segment.volumeMl)}`}
                value={formatConsumption(segment.consumptionHundredths)}
              />
            ))}
          </DetailCard>
        )}
      </ScrollView>
      <View style={styles.footer}>
        <View style={styles.footerButton}>
          <PrimaryButton
            title="Usuń"
            variant="outlined"
            loading={deleting}
            onPress={() => requestDelete(vehicle)}
            accessibilityHint="Usuwa pojazd, jeśli nie ma przypisanych tankowań"
          />
        </View>
        <View style={styles.footerButton}>
          <PrimaryButton
            title="Edytuj"
            onPress={() => {
              setDeleteError(null);
              router.push({ pathname: '/vehicles/edit/[id]', params: { id: vehicle.id } });
            }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  footerButton: {
    flex: 1,
  },
});
