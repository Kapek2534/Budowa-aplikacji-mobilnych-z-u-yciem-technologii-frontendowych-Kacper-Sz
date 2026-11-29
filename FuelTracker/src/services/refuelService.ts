import { randomUUID } from 'expo-crypto';

import type { RefuelRepository } from '../data/refuelRepository';
import type { VehicleRepository } from '../data/vehicleRepository';
import { DeleteResult, Refuel, RefuelInput, Result } from '../domain/types';
import { todayIsoDate } from '../domain/units';
import { checkOdometerOrder, RefuelDraft, validateRefuel } from '../domain/validation';

export interface RefuelServiceDeps {
  vehicles: VehicleRepository;
  refuels: RefuelRepository;
}

export const REFUEL_NOT_FOUND_MESSAGE = 'To tankowanie nie istnieje lub zostało usunięte.';

async function validateRefuelWithRules(
  { vehicles, refuels }: RefuelServiceDeps,
  input: RefuelInput,
  today: string,
  editedRefuelId: string | null,
): Promise<Result<RefuelDraft, RefuelInput>> {
  const validation = validateRefuel(input, today);
  if (!validation.ok) {
    return validation;
  }
  const draft = validation.value;

  const vehicle = await vehicles.findById(draft.vehicleId);
  if (!vehicle) {
    return { ok: false, errors: { vehicleId: 'Wybrany pojazd nie istnieje.' } };
  }

  const otherRefuels = (await refuels.findByVehicle(draft.vehicleId)).filter(
    (refuel) => refuel.id !== editedRefuelId,
  );
  const odometerError = checkOdometerOrder(draft, otherRefuels);
  if (odometerError) {
    return { ok: false, errors: { odometerKm: odometerError } };
  }

  return { ok: true, value: draft };
}

export async function createRefuel(
  deps: RefuelServiceDeps,
  input: RefuelInput,
  today: string = todayIsoDate(),
): Promise<Result<Refuel, RefuelInput>> {
  const validation = await validateRefuelWithRules(deps, input, today, null);
  if (!validation.ok) {
    return validation;
  }

  const refuel: Refuel = {
    id: randomUUID(),
    ...validation.value,
    createdAt: new Date().toISOString(),
  };
  await deps.refuels.insert(refuel);
  return { ok: true, value: refuel };
}

export async function updateRefuel(
  deps: RefuelServiceDeps,
  id: string,
  input: RefuelInput,
  today: string = todayIsoDate(),
): Promise<Result<Refuel, RefuelInput>> {
  const existing = await deps.refuels.findById(id);
  if (!existing) {
    return { ok: false, errors: {}, message: REFUEL_NOT_FOUND_MESSAGE };
  }

  const validation = await validateRefuelWithRules(deps, input, today, id);
  if (!validation.ok) {
    return validation;
  }

  const refuel: Refuel = { ...existing, ...validation.value };
  const updated = await deps.refuels.update(refuel);
  if (!updated) {
    return { ok: false, errors: {}, message: REFUEL_NOT_FOUND_MESSAGE };
  }
  return { ok: true, value: refuel };
}

export async function deleteRefuel(refuels: RefuelRepository, id: string): Promise<DeleteResult> {
  const deleted = await refuels.delete(id);
  if (!deleted) {
    return { ok: false, message: REFUEL_NOT_FOUND_MESSAGE };
  }
  return { ok: true };
}
