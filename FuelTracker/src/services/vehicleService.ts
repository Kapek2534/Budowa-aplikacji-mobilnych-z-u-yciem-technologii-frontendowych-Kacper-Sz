import { randomUUID } from 'expo-crypto';

import type { RefuelRepository } from '../data/refuelRepository';
import type { VehicleRepository } from '../data/vehicleRepository';
import { DeleteResult, Result, Vehicle, VehicleInput } from '../domain/types';
import { formatRefuelCount } from '../domain/units';
import { validateVehicle } from '../domain/validation';

export interface VehicleServiceDeps {
  vehicles: VehicleRepository;
  refuels: RefuelRepository;
}

export const VEHICLE_NOT_FOUND_MESSAGE = 'Ten pojazd nie istnieje lub został usunięty.';

export async function createVehicle(
  vehicles: VehicleRepository,
  input: VehicleInput,
): Promise<Result<Vehicle, VehicleInput>> {
  const validation = validateVehicle(input);
  if (!validation.ok) {
    return validation;
  }

  const vehicle: Vehicle = {
    id: randomUUID(),
    ...validation.value,
    createdAt: new Date().toISOString(),
  };
  await vehicles.insert(vehicle);
  return { ok: true, value: vehicle };
}

export async function updateVehicle(
  vehicles: VehicleRepository,
  id: string,
  input: VehicleInput,
): Promise<Result<Vehicle, VehicleInput>> {
  const validation = validateVehicle(input);
  if (!validation.ok) {
    return validation;
  }

  const existing = await vehicles.findById(id);
  if (!existing) {
    return { ok: false, errors: {}, message: VEHICLE_NOT_FOUND_MESSAGE };
  }

  const vehicle: Vehicle = { ...existing, ...validation.value };
  const updated = await vehicles.update(vehicle);
  if (!updated) {
    return { ok: false, errors: {}, message: VEHICLE_NOT_FOUND_MESSAGE };
  }
  return { ok: true, value: vehicle };
}

function isForeignKeyError(error: unknown): boolean {
  return error instanceof Error && error.message.includes('FOREIGN KEY constraint failed');
}

export async function deleteVehicle(
  { vehicles, refuels }: VehicleServiceDeps,
  id: string,
): Promise<DeleteResult> {
  const vehicle = await vehicles.findById(id);
  if (!vehicle) {
    return { ok: false, message: VEHICLE_NOT_FOUND_MESSAGE };
  }

  const refuelCount = await refuels.countByVehicle(id);
  const blockedMessage = (count: number) =>
    `Nie można usunąć pojazdu „${vehicle.name}”, ponieważ ma ${formatRefuelCount(count)}. Najpierw usuń jego tankowania.`;
  if (refuelCount > 0) {
    return { ok: false, message: blockedMessage(refuelCount) };
  }

  try {
    await vehicles.delete(id);
  } catch (error) {
    if (isForeignKeyError(error)) {
      return { ok: false, message: blockedMessage(await refuels.countByVehicle(id)) };
    }
    throw error;
  }
  return { ok: true };
}
