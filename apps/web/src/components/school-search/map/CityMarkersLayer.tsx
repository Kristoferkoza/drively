import type { SearchCity } from '@/components/school-search/schemas';
import {
    MapMarker,
    MapMarkerClusterGroup,
    MapTooltip,
} from '@/components/ui/map';

import { CityMarkerIcon } from './CityMarkerIcon';
import { ClusterIcon } from './ClusterIcon';
import { getCityMarkerLabel, getCityPosition } from './city-map-utils';
import type { CitySelectHandler } from './types';

interface CityMarkersLayerProps {
    cities: SearchCity[];
    selectedCity: SearchCity | null;
    onSelectCity: CitySelectHandler;
    /** Optional dblclick handler, e.g. navigate to a dedicated city page. */
    onActivateCity?: CitySelectHandler;
}

export const CityMarkersLayer = ({
    cities,
    selectedCity,
    onSelectCity,
    onActivateCity,
}: CityMarkersLayerProps) => (
    <MapMarkerClusterGroup
        showCoverageOnHover={false}
        icon={(markerCount) => <ClusterIcon markerCount={markerCount} />}
    >
        {cities.map((city) => {
            const selected = selectedCity?.citySlug === city.citySlug;
            const markerLabel = getCityMarkerLabel(city);

            return (
                <MapMarker
                    key={city.citySlug}
                    position={getCityPosition(city)}
                    icon={<CityMarkerIcon city={city} selected={selected} />}
                    iconAnchor={selected ? [20, 20] : [16, 16]}
                    title={markerLabel}
                    alt={markerLabel}
                    keyboard
                    eventHandlers={{
                        click: () => onSelectCity(city),
                        ...(onActivateCity
                            ? { dblclick: () => onActivateCity(city) }
                            : {}),
                    }}
                >
                    <MapTooltip>
                        {city.city} · {city.schoolCount} szk.
                    </MapTooltip>
                </MapMarker>
            );
        })}
    </MapMarkerClusterGroup>
);
