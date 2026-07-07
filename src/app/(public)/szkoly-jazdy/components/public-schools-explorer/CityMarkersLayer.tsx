import {
    MapMarker,
    MapMarkerClusterGroup,
    MapTooltip,
} from '@/components/ui/map';

import { publicRoutes } from '@/lib/routes';

import type { PublicCity } from '../../lib/schemas';
import { CityMarkerIcon } from './CityMarkerIcon';
import { ClusterIcon } from './ClusterIcon';
import { getCityMarkerLabel, getCityPosition } from './cityMapUtils';
import type { CitySelectHandler } from './types';

interface CityMarkersLayerProps {
    cities: PublicCity[];
    selectedCity: PublicCity | null;
    onSelectCity: CitySelectHandler;
}

export const CityMarkersLayer = ({
    cities,
    selectedCity,
    onSelectCity,
}: CityMarkersLayerProps) => (
    <MapMarkerClusterGroup
        showCoverageOnHover={false}
        icon={(markerCount) => <ClusterIcon markerCount={markerCount} />}
    >
        {cities.map((city) => {
            const selected = selectedCity?.citySlug === city.citySlug;
            const cityPath = publicRoutes.city.format({
                citySlug: city.citySlug,
            });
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
                        dblclick: () => {
                            window.location.href = cityPath;
                        },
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
