import { useEffect, useMemo, useRef } from 'react';

import type { Map as LeafletMap } from 'leaflet';

import { publicRoutes } from '@/lib/routes';

import type { PublicCity } from '../../lib/schemas';
import { SchoolsMap } from './SchoolsMap';
import { SelectedCityPanel } from './SelectedCityPanel';
import { getCityPosition, hasCityCoordinates } from './cityMapUtils';
import { SELECTED_CITY_ZOOM } from './mapConfig';
import type { CitySelectHandler } from './types';

interface SchoolsMapViewProps {
    cities: PublicCity[];
    selectedCity: PublicCity | null;
    onSelectCity: CitySelectHandler;
}

export const SchoolsMapView = ({
    cities,
    selectedCity,
    onSelectCity,
}: SchoolsMapViewProps) => {
    const mapRef = useRef<LeafletMap | null>(null);
    const markerCities = useMemo(
        () => cities.filter(hasCityCoordinates),
        [cities],
    );

    useEffect(() => {
        if (!selectedCity || !hasCityCoordinates(selectedCity)) return;
        const map = mapRef.current;
        if (!map) return;
        map.flyTo(
            getCityPosition(selectedCity),
            Math.max(map.getZoom(), SELECTED_CITY_ZOOM),
            { duration: 0.7 },
        );
    }, [selectedCity]);

    const handleActivateCity: CitySelectHandler = (city) => {
        window.location.href = publicRoutes.city.format({
            citySlug: city.citySlug,
        });
    };

    return (
        <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <SchoolsMap
                    ref={mapRef}
                    markerCities={markerCities}
                    selectedCity={selectedCity}
                    onSelectCity={onSelectCity}
                    onActivateCity={handleActivateCity}
                />

                <SelectedCityPanel
                    city={selectedCity}
                    markerCitiesCount={markerCities.length}
                />
            </div>
        </div>
    );
};
