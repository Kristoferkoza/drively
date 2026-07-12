'use client';

import { useEffect, useMemo, useRef } from 'react';

import type { Map as LeafletMap } from 'leaflet';
import { MapPinOff } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { SchoolsMap } from '@/app/(public)/szkoly-jazdy/components/public-schools-explorer/SchoolsMap';
import {
    getCityPosition,
    hasCityCoordinates,
} from '@/app/(public)/szkoly-jazdy/components/public-schools-explorer/cityMapUtils';
import { SELECTED_CITY_ZOOM } from '@/app/(public)/szkoly-jazdy/components/public-schools-explorer/mapConfig';
import type { PublicCity } from '@/app/(public)/szkoly-jazdy/lib/schemas';

interface CityMapPickerProps {
    cities: PublicCity[];
    selectedCityName: string;
    onSelectCity: (cityName: string) => void;
    onClear: () => void;
}

export const CityMapPicker = ({
    cities,
    selectedCityName,
    onSelectCity,
    onClear,
}: CityMapPickerProps) => {
    const mapRef = useRef<LeafletMap | null>(null);
    const markerCities = useMemo(
        () => cities.filter(hasCityCoordinates),
        [cities],
    );
    const selectedCity = useMemo(
        () => cities.find((city) => city.city === selectedCityName) ?? null,
        [cities, selectedCityName],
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

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">Wybierz miasto na mapie</p>

                {selectedCity && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onClear}
                    >
                        <MapPinOff className="size-4" aria-hidden="true" />
                        Wyczyść miasto
                    </Button>
                )}
            </div>

            <SchoolsMap
                ref={mapRef}
                markerCities={markerCities}
                selectedCity={selectedCity}
                onSelectCity={(city) => onSelectCity(city.city)}
            />
        </div>
    );
};
