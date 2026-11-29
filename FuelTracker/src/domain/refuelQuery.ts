import { compareChronologically } from './consumption';
import { Refuel, Vehicle } from './types';

export type FullTankFilter = 'all' | 'full' | 'partial';
export type RefuelSortField = 'date' | 'vehicle';
export type SortDirection = 'asc' | 'desc';

export interface RefuelQuery {
  search: string;
  vehicleId: string | null;
  fullTank: FullTankFilter;
  sortField: RefuelSortField;
  sortDirection: SortDirection;
}

export const DEFAULT_REFUEL_QUERY: RefuelQuery = {
  search: '',
  vehicleId: null,
  fullTank: 'all',
  sortField: 'date',
  sortDirection: 'desc',
};

export function isDefaultQuery(query: RefuelQuery): boolean {
  return query.search.trim() === '' && query.vehicleId === null && query.fullTank === 'all';
}

export function queryRefuels(refuels: Refuel[], vehicles: Vehicle[], query: RefuelQuery): Refuel[] {
  const vehicleNames = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.name]));
  const search = query.search.trim().toLocaleLowerCase('pl');
  const direction = query.sortDirection === 'asc' ? 1 : -1;

  return refuels
    .filter((refuel) => query.vehicleId === null || refuel.vehicleId === query.vehicleId)
    .filter(
      (refuel) =>
        query.fullTank === 'all' || refuel.isFullTank === (query.fullTank === 'full'),
    )
    .filter(
      (refuel) =>
        search === '' ||
        (vehicleNames.get(refuel.vehicleId) ?? '').toLocaleLowerCase('pl').includes(search),
    )
    .sort((a, b) => {
      if (query.sortField === 'vehicle') {
        const byName = (vehicleNames.get(a.vehicleId) ?? '').localeCompare(
          vehicleNames.get(b.vehicleId) ?? '',
          'pl',
        );
        if (byName !== 0) {
          return byName * direction;
        }
        return -compareChronologically(a, b);
      }
      return compareChronologically(a, b) * direction;
    });
}
