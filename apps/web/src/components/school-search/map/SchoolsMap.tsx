import { forwardRef } from 'react';

import type { Map as LeafletMap } from 'leaflet';

import type { SearchCity } from '@/components/school-search/schemas';
import { Map, MapTileLayer, MapZoomControl } from '@/components/ui/map';

import { CityMarkersLayer } from './CityMarkersLayer';
import { MapEmptyCoordinatesOverlay } from './MapEmptyCoordinatesOverlay';
import { POLAND_BOUNDS, POLAND_CENTER } from './map-config';
import type { CitySelectHandler } from './types';

interface SchoolsMapProps {
    markerCities: SearchCity[];
    selectedCity: SearchCity | null;
    onSelectCity: CitySelectHandler;
    onActivateCity?: CitySelectHandler;
}

export const SchoolsMap = forwardRef<LeafletMap, SchoolsMapProps>(
    ({ markerCities, selectedCity, onSelectCity, onActivateCity }, ref) => (
        <div className="relative h-95 overflow-hidden rounded-md border sm:h-115 lg:h-140">
            {/*
             * A `background-color` alone is not an LCP candidate (the spec
             * counts images, video posters and text), so on a slow mobile
             * profile the browser kept waiting for the map's own third-party
             * tile image, over 4s just to start the request. The static SVG is
             * the size of the map, so the paint never grows past it.
             */}
            <div className="bg-muted/40 absolute inset-0 animate-pulse bg-[url('/map-placeholder.svg')] bg-cover" />
            <Map
                ref={ref}
                center={POLAND_CENTER}
                zoom={6}
                minZoom={5}
                maxZoom={11}
                maxBounds={POLAND_BOUNDS}
                maxBoundsViscosity={0.8}
                attributionControl
                scrollWheelZoom={false}
                className="relative z-10 size-full min-h-0 rounded-md"
            >
                <MapTileLayer />
                <MapZoomControl />
                <CityMarkersLayer
                    cities={markerCities}
                    selectedCity={selectedCity}
                    onSelectCity={onSelectCity}
                    onActivateCity={onActivateCity}
                />
            </Map>

            {markerCities.length === 0 && <MapEmptyCoordinatesOverlay />}
        </div>
    ),
);

SchoolsMap.displayName = 'SchoolsMap';
