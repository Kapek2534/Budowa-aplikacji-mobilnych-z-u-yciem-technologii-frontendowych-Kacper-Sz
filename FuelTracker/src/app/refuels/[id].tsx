import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DetailCard, DetailRow } from '../../components/DetailRow';
import { EmptyState } from '../../components/EmptyState';
import { MessageBanner } from '../../components/MessageBanner';
import { NoticeBanner } from '../../components/NoticeBanner';
import { PrimaryButton } from '../../components/PrimaryButton';
import { colors, spacing } from '../../components/theme';
import { calculateConsumptionSegments } from '../../domain/consumption';
import { FUEL_TYPE_LABELS, Refuel } from '../../domain/types';
import {
  formatConsumption,
  formatCost,
  formatDate,
  formatOdometer,
  formatVolume,
} from '../../domain/units';
import { useFuelData } from '../../state/FuelDataContext';

function consumptionLabel(refuel: Refuel, consumptionHundredths: number | undefined): string {
  if (!refuel.isFullTank) {
    return 'Nie dotyczy (tankowanie częściowe)';
  }
  if (consumptionHundredths === undefined) {
    return 'Brak - potrzebne wcześniejsze tankowanie do pełna';
  }
  return formatConsumption(consumptionHundredths);
}

export default function RefuelDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refuels, vehicles, removeRefuel } = useFuelData();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const refuel = refuels.find((item) => item.id === id);

  const segment = useMemo(() => {
    if (!refuel) {
      return undefined;
    }
    const vehicleRefuels = refuels.filter((item) => item.vehicleId === refuel.vehicleId);
    return calculateConsumptionSegments(vehicleRefuels).find(
      (item) => item.toRefuelId === refuel.id,
    );
  }, [refuels, refuel]);

  if (!refuel) {
    if (deleting) {
      return null;
    }
    return (
      <EmptyState
        title="Nie znaleziono tankowania"
        message="Ten rekord nie istnieje lub został usunięty."
        actionTitle="Wróć do listy"
        onAction={() => router.back()}
      />
    );
  }

  const vehicle = vehicles.find((item) => item.id === refuel.vehicleId);
  const pricePerLiterCents = Math.round((refuel.costCents * 1000) / refuel.volumeMl);

  async function handleDelete(target: Refuel) {
    setDeleting(true);
    setDeleteError(null);
    const result = await removeRefuel(target.id);
    if (result.ok) {
      router.back();
      return;
    }
    setDeleting(false);
    setDeleteError(result.message);
  }

  function confirmDelete(target: Refuel) {
    Alert.alert(
      'Usunąć tankowanie?',
      `Tankowanie z ${formatDate(target.date)} (${formatVolume(target.volumeMl)}, ${formatCost(target.costCents)}) zostanie trwale usunięte. Tej operacji nie można cofnąć.`,
      [
        { text: 'Anuluj', style: 'cancel' },
        { text: 'Usuń', style: 'destructive', onPress: () => handleDelete(target) },
      ],
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <NoticeBanner />
        {deleteError ? <MessageBanner message={deleteError} type="error" /> : null}
        <DetailCard>
          <DetailRow
            label="Pojazd"
            value={vehicle ? `${vehicle.name} (${FUEL_TYPE_LABELS[vehicle.fuelType]})` : 'Nieznany pojazd'}
          />
          <DetailRow label="Data" value={formatDate(refuel.date)} />
          <DetailRow label="Stan licznika" value={formatOdometer(refuel.odometerKm)} />
          <DetailRow label="Litry" value={formatVolume(refuel.volumeMl)} />
          <DetailRow label="Koszt" value={formatCost(refuel.costCents)} />
          <DetailRow label="Cena za litr" value={`${formatCost(pricePerLiterCents)}/l`} />
          <DetailRow label="Do pełna" value={refuel.isFullTank ? 'Tak' : 'Nie'} />
          <DetailRow
            label="Spalanie od poprzedniego tankowania do pełna"
            value={consumptionLabel(refuel, segment?.consumptionHundredths)}
            highlight={segment !== undefined}
            stacked
          />
          {segment ? (
            <DetailRow
              label="Odcinek objęty obliczeniem"
              stacked
              value={`${formatDate(segment.startDate)} - ${formatDate(segment.endDate)}, ${formatOdometer(segment.distanceKm)}, ${formatVolume(segment.volumeMl)}`}
            />
          ) : null}
        </DetailCard>
      </ScrollView>
      <View style={styles.footer}>
        <View style={styles.footerButton}>
          <PrimaryButton
            title="Usuń"
            variant="outlined"
            loading={deleting}
            onPress={() => confirmDelete(refuel)}
            accessibilityHint="Prosi o potwierdzenie i usuwa tankowanie"
          />
        </View>
        <View style={styles.footerButton}>
          <PrimaryButton
            title="Edytuj"
            onPress={() => {
              setDeleteError(null);
              router.push({ pathname: '/refuels/edit/[id]', params: { id: refuel.id } });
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
