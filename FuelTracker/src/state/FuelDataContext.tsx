import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { createRefuelRepository } from '../data/refuelRepository';
import { createVehicleRepository } from '../data/vehicleRepository';
import {
  DeleteResult,
  Refuel,
  RefuelInput,
  Result,
  ValidationErrors,
  Vehicle,
  VehicleInput,
} from '../domain/types';
import { createRefuel, deleteRefuel, updateRefuel } from '../services/refuelService';
import { createVehicle, deleteVehicle, updateVehicle } from '../services/vehicleService';

export type SaveResult<TInput> =
  | { ok: true; id: string }
  | { ok: false; errors: ValidationErrors<TInput>; message?: string };

type LoadStatus = 'loading' | 'ready' | 'error';

interface FuelDataContextValue {
  vehicles: Vehicle[];
  refuels: Refuel[];
  status: LoadStatus;
  notice: string | null;
  clearNotice: () => void;
  reload: () => Promise<void>;
  addVehicle: (input: VehicleInput) => Promise<SaveResult<VehicleInput>>;
  editVehicle: (id: string, input: VehicleInput) => Promise<SaveResult<VehicleInput>>;
  removeVehicle: (id: string) => Promise<DeleteResult>;
  addRefuel: (input: RefuelInput) => Promise<SaveResult<RefuelInput>>;
  editRefuel: (id: string, input: RefuelInput) => Promise<SaveResult<RefuelInput>>;
  removeRefuel: (id: string) => Promise<DeleteResult>;
}

const FuelDataContext = createContext<FuelDataContextValue | null>(null);

const SAVE_ERROR_MESSAGE = 'Nie udało się zapisać danych. Spróbuj ponownie.';
const DELETE_ERROR_MESSAGE = 'Nie udało się usunąć danych. Spróbuj ponownie.';

export function FuelDataProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const repositories = useMemo(
    () => ({
      vehicles: createVehicleRepository(db),
      refuels: createRefuelRepository(db),
    }),
    [db],
  );

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [refuels, setRefuels] = useState<Refuel[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [loadedVehicles, loadedRefuels] = await Promise.all([
        repositories.vehicles.findAll(),
        repositories.refuels.findAll(),
      ]);
      setVehicles(loadedVehicles);
      setRefuels(loadedRefuels);
      setStatus('ready');
    } catch (error) {
      console.error('Failed to load data', error);
      setStatus('error');
    }
  }, [repositories]);

  useEffect(() => {
    reload();
  }, [reload]);

  const runSave = useCallback(
    async <TValue extends { id: string }, TInput>(
      operation: () => Promise<Result<TValue, TInput>>,
      successNotice: (value: TValue) => string,
    ): Promise<SaveResult<TInput>> => {
      try {
        const result = await operation();
        if (!result.ok) {
          return result;
        }
        await reload();
        setNotice(successNotice(result.value));
        return { ok: true, id: result.value.id };
      } catch (error) {
        console.error('Failed to save data', error);
        return { ok: false, errors: {}, message: SAVE_ERROR_MESSAGE };
      }
    },
    [reload],
  );

  const runDelete = useCallback(
    async (operation: () => Promise<DeleteResult>, successNotice: string): Promise<DeleteResult> => {
      try {
        const result = await operation();
        if (!result.ok) {
          return result;
        }
        await reload();
        setNotice(successNotice);
        return result;
      } catch (error) {
        console.error('Failed to delete data', error);
        return { ok: false, message: DELETE_ERROR_MESSAGE };
      }
    },
    [reload],
  );

  const addVehicle = useCallback(
    (input: VehicleInput) =>
      runSave(
        () => createVehicle(repositories.vehicles, input),
        (vehicle) => `Dodano pojazd „${vehicle.name}”.`,
      ),
    [repositories, runSave],
  );

  const editVehicle = useCallback(
    (id: string, input: VehicleInput) =>
      runSave(
        () => updateVehicle(repositories.vehicles, id, input),
        (vehicle) => `Zapisano zmiany pojazdu „${vehicle.name}”.`,
      ),
    [repositories, runSave],
  );

  const removeVehicle = useCallback(
    (id: string) => runDelete(() => deleteVehicle(repositories, id), 'Usunięto pojazd.'),
    [repositories, runDelete],
  );

  const addRefuel = useCallback(
    (input: RefuelInput) =>
      runSave(() => createRefuel(repositories, input), () => 'Zapisano tankowanie.'),
    [repositories, runSave],
  );

  const editRefuel = useCallback(
    (id: string, input: RefuelInput) =>
      runSave(() => updateRefuel(repositories, id, input), () => 'Zapisano zmiany tankowania.'),
    [repositories, runSave],
  );

  const removeRefuel = useCallback(
    (id: string) => runDelete(() => deleteRefuel(repositories.refuels, id), 'Usunięto tankowanie.'),
    [repositories, runDelete],
  );

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo(
    () => ({
      vehicles,
      refuels,
      status,
      notice,
      clearNotice,
      reload,
      addVehicle,
      editVehicle,
      removeVehicle,
      addRefuel,
      editRefuel,
      removeRefuel,
    }),
    [
      vehicles,
      refuels,
      status,
      notice,
      clearNotice,
      reload,
      addVehicle,
      editVehicle,
      removeVehicle,
      addRefuel,
      editRefuel,
      removeRefuel,
    ],
  );

  return <FuelDataContext.Provider value={value}>{children}</FuelDataContext.Provider>;
}

export function useFuelData(): FuelDataContextValue {
  const context = useContext(FuelDataContext);
  if (!context) {
    throw new Error('useFuelData must be used inside FuelDataProvider');
  }
  return context;
}
