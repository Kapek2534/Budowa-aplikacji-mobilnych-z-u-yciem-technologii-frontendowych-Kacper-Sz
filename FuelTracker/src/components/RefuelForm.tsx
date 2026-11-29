import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RefuelInput, ValidationErrors, Vehicle } from '../domain/types';
import { SaveResult } from '../state/FuelDataContext';
import { FormField } from './FormField';
import { MessageBanner } from './MessageBanner';
import { OptionGroup } from './OptionGroup';
import { PrimaryButton } from './PrimaryButton';
import { colors, MIN_TOUCH_SIZE, spacing } from './theme';

interface RefuelFormProps {
  vehicles: Vehicle[];
  initialValues: RefuelInput;
  onSubmit: (input: RefuelInput) => Promise<SaveResult<RefuelInput>>;
  onSaved: () => void;
}

export function RefuelForm({ vehicles, initialValues, onSubmit, onSaved }: RefuelFormProps) {
  const [form, setForm] = useState<RefuelInput>(initialValues);
  const [errors, setErrors] = useState<ValidationErrors<RefuelInput>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (form.vehicleId === '' && vehicles.length === 1) {
      setForm((current) => ({ ...current, vehicleId: vehicles[0].id }));
    }
  }, [vehicles, form.vehicleId]);

  function update<K extends keyof RefuelInput>(field: K, value: RefuelInput[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSaveError(null);
  }

  async function handleSave() {
    if (saving) {
      return;
    }
    setSaving(true);
    setSaveError(null);
    const result = await onSubmit(form);
    setSaving(false);
    if (result.ok) {
      onSaved();
      return;
    }
    setErrors(result.errors);
    setSaveError(result.message ?? 'Popraw zaznaczone pola.');
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {saveError ? <MessageBanner message={saveError} type="error" /> : null}

          <OptionGroup
            label="Pojazd"
            options={vehicles.map((vehicle) => ({ value: vehicle.id, label: vehicle.name }))}
            selected={form.vehicleId}
            onSelect={(value) => update('vehicleId', value)}
            error={errors.vehicleId}
          />
          <FormField
            label="Data (RRRR-MM-DD)"
            value={form.date}
            onChangeText={(text) => update('date', text)}
            placeholder="RRRR-MM-DD"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            error={errors.date}
          />
          <FormField
            label="Stan licznika (km)"
            value={form.odometerKm}
            onChangeText={(text) => update('odometerKm', text)}
            placeholder="np. 120500"
            keyboardType="number-pad"
            maxLength={7}
            error={errors.odometerKm}
          />
          <FormField
            label="Litry"
            value={form.liters}
            onChangeText={(text) => update('liters', text)}
            placeholder="np. 45,32"
            keyboardType="decimal-pad"
            error={errors.liters}
          />
          <FormField
            label="Koszt (zł)"
            value={form.cost}
            onChangeText={(text) => update('cost', text)}
            placeholder="np. 289,99"
            keyboardType="decimal-pad"
            error={errors.cost}
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Tankowanie do pełna</Text>
            <Switch
              accessibilityLabel="Tankowanie do pełna"
              value={form.isFullTank}
              onValueChange={(value) => update('isFullTank', value)}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <PrimaryButton title="Zapisz" onPress={handleSave} loading={saving} />
        </View>
      </KeyboardAvoidingView>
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
  switchRow: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: {
    fontSize: 16,
    color: colors.text,
    flexShrink: 1,
  },
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
