import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  DEFAULT_REFUEL_QUERY,
  FullTankFilter,
  RefuelQuery,
  RefuelSortField,
  SortDirection,
} from '../domain/refuelQuery';
import { Vehicle } from '../domain/types';
import { FormField } from './FormField';
import { OptionGroup } from './OptionGroup';
import { colors, MIN_TOUCH_SIZE, spacing } from './theme';

const ALL_VEHICLES = 'all';

interface RefuelFiltersProps {
  query: RefuelQuery;
  vehicles: Vehicle[];
  resultCount: number;
  onChange: (query: RefuelQuery) => void;
}

function activeFilterCount(query: RefuelQuery): number {
  return (
    (query.vehicleId !== null ? 1 : 0) +
    (query.fullTank !== 'all' ? 1 : 0) +
    (query.sortField !== DEFAULT_REFUEL_QUERY.sortField ||
    query.sortDirection !== DEFAULT_REFUEL_QUERY.sortDirection
      ? 1
      : 0)
  );
}

export function RefuelFilters({ query, vehicles, resultCount, onChange }: RefuelFiltersProps) {
  const [expanded, setExpanded] = useState(false);
  const activeCount = activeFilterCount(query);

  function update(changes: Partial<RefuelQuery>) {
    onChange({ ...query, ...changes });
  }

  return (
    <View style={styles.container}>
      <FormField
        label="Szukaj po nazwie pojazdu"
        value={query.search}
        onChangeText={(search) => update({ search })}
        placeholder="np. Skoda"
        returnKeyType="search"
        autoCorrect={false}
      />
      <View style={styles.toolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Filtry i sortowanie, aktywne: ${activeCount}`}
          accessibilityState={{ expanded }}
          onPress={() => setExpanded((current) => !current)}
          style={styles.toggle}
        >
          <Text style={styles.toggleText}>
            {expanded ? 'Ukryj filtry' : 'Filtry i sortowanie'}
            {activeCount > 0 ? ` (${activeCount})` : ''}
          </Text>
        </Pressable>
        <Text style={styles.count} accessibilityLiveRegion="polite">
          Wyniki: {resultCount}
        </Text>
      </View>

      {expanded ? (
        <View style={styles.panel}>
          <OptionGroup
            label="Pojazd"
            options={[
              { value: ALL_VEHICLES, label: 'Wszystkie' },
              ...vehicles.map((vehicle) => ({ value: vehicle.id, label: vehicle.name })),
            ]}
            selected={query.vehicleId ?? ALL_VEHICLES}
            onSelect={(value) => update({ vehicleId: value === ALL_VEHICLES ? null : value })}
          />
          <OptionGroup
            label="Rodzaj tankowania"
            options={[
              { value: 'all', label: 'Wszystkie' },
              { value: 'full', label: 'Do pełna' },
              { value: 'partial', label: 'Częściowe' },
            ]}
            selected={query.fullTank}
            onSelect={(value) => update({ fullTank: value as FullTankFilter })}
          />
          <OptionGroup
            label="Sortuj według"
            options={[
              { value: 'date', label: 'Data' },
              { value: 'vehicle', label: 'Nazwa pojazdu' },
            ]}
            selected={query.sortField}
            onSelect={(value) => update({ sortField: value as RefuelSortField })}
          />
          <OptionGroup
            label="Kierunek"
            options={[
              { value: 'desc', label: query.sortField === 'date' ? 'Od najnowszych' : 'Z-A' },
              { value: 'asc', label: query.sortField === 'date' ? 'Od najstarszych' : 'A-Z' },
            ]}
            selected={query.sortDirection}
            onSelect={(value) => update({ sortDirection: value as SortDirection })}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Wyczyść filtry"
            onPress={() => onChange(DEFAULT_REFUEL_QUERY)}
            style={styles.toggle}
          >
            <Text style={styles.toggleText}>Wyczyść filtry</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.sm,
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggle: {
    minHeight: MIN_TOUCH_SIZE,
    justifyContent: 'center',
  },
  toggleText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  count: {
    fontSize: 14,
    color: colors.textMuted,
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
});
