import { useLocalSearchParams, useRouter } from 'expo-router';

import { EmptyState } from '../../../components/EmptyState';
import { RefuelForm } from '../../../components/RefuelForm';
import { toRefuelInput } from '../../../domain/validation';
import { useFuelData } from '../../../state/FuelDataContext';

export default function EditRefuelScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vehicles, refuels, editRefuel } = useFuelData();

  const refuel = refuels.find((item) => item.id === id);
  if (!refuel) {
    return (
      <EmptyState
        title="Nie znaleziono tankowania"
        message="Tego rekordu nie można edytować, ponieważ nie istnieje lub został usunięty."
        actionTitle="Wróć"
        onAction={() => router.back()}
      />
    );
  }

  return (
    <RefuelForm
      vehicles={vehicles}
      initialValues={toRefuelInput(refuel)}
      onSubmit={(input) => editRefuel(refuel.id, input)}
      onSaved={() => router.back()}
    />
  );
}
