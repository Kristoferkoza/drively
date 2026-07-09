import type { LatLngExpression } from 'leaflet';

import { schoolCountLabel } from '../../lib/pluralize';
import type { PublicCity } from '../../lib/schemas';
import { POLAND_CENTER } from './mapConfig';

export const hasCityCoordinates = (city: PublicCity) =>
    typeof city.lat === 'number' && typeof city.lng === 'number';

export const getCityPosition = (city: PublicCity): LatLngExpression => [
    city.lat ?? POLAND_CENTER[0],
    city.lng ?? POLAND_CENTER[1],
];

export const getCityMarkerLabel = (city: PublicCity) =>
    `Wybierz miasto ${city.city}, ${schoolCountLabel(city.schoolCount)}`;
