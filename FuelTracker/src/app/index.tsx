import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { NoticeBanner } from '../components/NoticeBanner';
import { PrimaryButton } from '../components/PrimaryButton';
import { RefuelFilters } from '../components/RefuelFilters';
import { RefuelListItem } from '../components/RefuelListItem';
import { colors, MIN_TOUCH_SIZE, spacing } from '../components/theme';
import { DEFAULT_REFUEL_QUERY, queryRefuels, RefuelQuery } from '../domain/refuelQuery';
import { useFuelData } from '../state/FuelDataContext';

export default function RefuelListScreen() {
  const router = useRouter();
  const { vehicles, refuels, status, reload } = useFuelData();
  const [query, setQuery] = useState<RefuelQuery>(DEFAULT_REFUEL_QUERY);

  const vehicleNames = useMemo(
    () => new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.name])),
    [vehicles],
  );
  const visibleRefuels = useMemo(
    () => queryRefuels(refuels, vehicles, query),
    [refuels, vehicles, query],
  );

  const header = (
    <Stack.Screen
      options={{
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pojazdy"
            accessibilityHint="Otwiera listę pojazdów i podsumowanie spalania"
            onPress={() => router.push('/vehicles')}
            style={styles.headerButton}
          >
            <Text style={styles.headerButtonText}>Pojazdy</Text>
          </Pressable>
        ),
      }}
    />
  );

  if (status !== 'ready') {
    return (
      <>
        {header}
        <LoadingState status={status} onRetry={reload} />
      </>
    );
  }

  if (vehicles.length === 0) {
    return (
      <SafeAreaView style={styles.screen} edges={['bottom']}>
        {header}
        <EmptyState
          title="Witaj w FuelTracker"
          message="Aby zapisywać tankowania, najpierw dodaj swój pojazd."
          actionTitle="Dodaj pojazd"
          onAction={() => router.push('/vehicles/new')}
        />
      </SafeAreaView>
    );
  }

  const listEmpty =
    refuels.length === 0 ? (
      <EmptyState
        title="Brak tankowań"
        message="Nie masz jeszcze żadnych zapisanych tankowań. Dodaj pierwsze, aby zacząć śledzić spalanie."
      />
    ) : (
      <EmptyState
        title="Brak wyników"
        message="Żadne tankowanie nie pasuje do wyszukiwania lub wybranych filtrów."
        actionTitle="Wyczyść filtry"
        onAction={() => setQuery(DEFAULT_REFUEL_QUERY)}
      />
    );

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      {header}
      <FlatList
        data={visibleRefuels}
        keyExtractor={(refuel) => refuel.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, visibleRefuels.length === 0 && styles.listEmpty]}
        ListHeaderComponent={
          <>
            <NoticeBanner />
            {refuels.length > 0 ? (
              <RefuelFilters
                query={query}
                vehicles={vehicles}
                resultCount={visibleRefuels.length}
                onChange={setQuery}
              />
            ) : null}
          </>
        }
        ListEmptyComponent={listEmpty}
        renderItem={({ item }) => (
          <RefuelListItem
            refuel={item}
            vehicleName={vehicleNames.get(item.vehicleId) ?? 'Nieznany pojazd'}
            onPress={() => router.push({ pathname: '/refuels/[id]', params: { id: item.id } })}
          />
        )}
      />
      <View style={styles.footer}>
        <PrimaryButton title="Dodaj tankowanie" onPress={() => router.push('/refuels/new')} />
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
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerButton: {
    minHeight: MIN_TOUCH_SIZE,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  headerButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});
