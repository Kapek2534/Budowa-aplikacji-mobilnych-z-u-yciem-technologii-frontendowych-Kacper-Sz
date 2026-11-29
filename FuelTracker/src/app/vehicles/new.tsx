import { useRouter } from 'expo-router';

import { VehicleForm } from '../../components/VehicleForm';
import { useFuelData } from '../../state/FuelDataContext';

export default function NewVehicleScreen() {
  const router = useRouter();
  const { addVehicle } = useFuelData();

  return (
    <VehicleForm
      initialValues={{ name: '', fuelType: '' }}
      onSubmit={addVehicle}
      onSaved={() => router.back()}
    />
  );
}
