import type { LatLngExpression } from 'leaflet';

import type { SearchCity } from '@/components/school-search/schemas';

import { schoolCountLabel } from '../labels';
import { POLAND_CENTER } from './map-config';

export const hasCityCoordinates = (city: SearchCity) =>
    typeof city.lat === 'number' && typeof city.lng === 'number';

export const getCityPosition = (city: SearchCity): LatLngExpression => [
    city.lat ?? POLAND_CENTER[0],
    city.lng ?? POLAND_CENTER[1],
];

export const getCityMarkerLabel = (city: SearchCity) =>
    `Wybierz miasto ${city.city}, ${schoolCountLabel(city.schoolCount)}`;
