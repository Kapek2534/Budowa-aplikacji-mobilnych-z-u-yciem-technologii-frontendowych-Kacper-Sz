import { Refuel } from './types';

export interface ConsumptionSegment {
  fromRefuelId: string;
  toRefuelId: string;
  startDate: string;
  endDate: string;
  distanceKm: number;
  volumeMl: number;
  consumptionHundredths: number;
}

export interface VehicleSummary {
  refuelCount: number;
  totalVolumeMl: number;
  totalCostCents: number;
  trackedDistanceKm: number;
  averageConsumptionHundredths: number | null;
  lastConsumptionHundredths: number | null;
  segments: ConsumptionSegment[];
}

export function compareChronologically(a: Refuel, b: Refuel): number {
  if (a.date !== b.date) {
    return a.date < b.date ? -1 : 1;
  }
  return a.odometerKm - b.odometerKm;
}

export function consumptionHundredths(volumeMl: number, distanceKm: number): number {
  return Math.round((volumeMl * 10) / distanceKm);
}

export function calculateConsumptionSegments(refuels: Refuel[]): ConsumptionSegment[] {
  const ordered = [...refuels].sort(compareChronologically);
  const segments: ConsumptionSegment[] = [];
  let lastFullTank: Refuel | null = null;
  let volumeSinceLastFullTank = 0;

  for (const refuel of ordered) {
    if (lastFullTank) {
      volumeSinceLastFullTank += refuel.volumeMl;
    }
    if (!refuel.isFullTank) {
      continue;
    }
    if (lastFullTank) {
      const distanceKm = refuel.odometerKm - lastFullTank.odometerKm;
      if (distanceKm > 0) {
        segments.push({
          fromRefuelId: lastFullTank.id,
          toRefuelId: refuel.id,
          startDate: lastFullTank.date,
          endDate: refuel.date,
          distanceKm,
          volumeMl: volumeSinceLastFullTank,
          consumptionHundredths: consumptionHundredths(volumeSinceLastFullTank, distanceKm),
        });
      }
    }
    lastFullTank = refuel;
    volumeSinceLastFullTank = 0;
  }

  return segments;
}

export function summarizeVehicle(refuels: Refuel[]): VehicleSummary {
  const segments = calculateConsumptionSegments(refuels);
  const trackedDistanceKm = segments.reduce((sum, segment) => sum + segment.distanceKm, 0);
  const trackedVolumeMl = segments.reduce((sum, segment) => sum + segment.volumeMl, 0);

  return {
    refuelCount: refuels.length,
    totalVolumeMl: refuels.reduce((sum, refuel) => sum + refuel.volumeMl, 0),
    totalCostCents: refuels.reduce((sum, refuel) => sum + refuel.costCents, 0),
    trackedDistanceKm,
    averageConsumptionHundredths:
      trackedDistanceKm > 0 ? consumptionHundredths(trackedVolumeMl, trackedDistanceKm) : null,
    lastConsumptionHundredths:
      segments.length > 0 ? segments[segments.length - 1].consumptionHundredths : null,
    segments,
  };
}
