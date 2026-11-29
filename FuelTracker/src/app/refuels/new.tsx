import { useRouter } from 'expo-router';

import { EmptyState } from '../../components/EmptyState';
import { RefuelForm } from '../../components/RefuelForm';
import { todayIsoDate } from '../../domain/units';
import { useFuelData } from '../../state/FuelDataContext';

export default function NewRefuelScreen() {
  const router = useRouter();
  const { vehicles, addRefuel } = useFuelData();

  if (vehicles.length === 0) {
    return (
      <EmptyState
        title="Brak pojazdów"
        message="Tankowanie musi być przypisane do pojazdu. Dodaj pojazd, aby kontynuować."
        actionTitle="Dodaj pojazd"
        onAction={() => router.push('/vehicles/new')}
      />
    );
  }

  return (
    <RefuelForm
      vehicles={vehicles}
      initialValues={{
        vehicleId: vehicles.length === 1 ? vehicles[0].id : '',
        date: todayIsoDate(),
        odometerKm: '',
        liters: '',
        cost: '',
        isFullTank: true,
      }}
      onSubmit={addRefuel}
      onSaved={() => router.back()}
    />
  );
}
