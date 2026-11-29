import { useLocalSearchParams, useRouter } from 'expo-router';

import { EmptyState } from '../../../components/EmptyState';
import { VehicleForm } from '../../../components/VehicleForm';
import { toVehicleInput } from '../../../domain/validation';
import { useFuelData } from '../../../state/FuelDataContext';

export default function EditVehicleScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vehicles, editVehicle } = useFuelData();

  const vehicle = vehicles.find((item) => item.id === id);
  if (!vehicle) {
    return (
      <EmptyState
        title="Nie znaleziono pojazdu"
        message="Tego pojazdu nie można edytować, ponieważ nie istnieje lub został usunięty."
        actionTitle="Wróć"
        onAction={() => router.back()}
      />
    );
  }

  return (
    <VehicleForm
      initialValues={toVehicleInput(vehicle)}
      onSubmit={(input) => editVehicle(vehicle.id, input)}
      onSaved={() => router.back()}
    />
  );
}
