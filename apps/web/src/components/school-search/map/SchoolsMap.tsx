import { forwardRef } from 'react';

import type { Map as LeafletMap } from 'leaflet';

import type { SearchCity } from '@/components/school-search/schemas';
import { Map, MapTileLayer, MapZoomControl } from '@/components/ui/map';

import { CityMarkersLayer } from './CityMarkersLayer';
import { MapEmptyCoordinatesOverlay } from './MapEmptyCoordinatesOverlay';
import { POLAND_BOUNDS, POLAND_CENTER } from './mapConfig';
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
             * A `background-color` alone is not an LCP candidate (the spec only
             * counts images, video posters and text), so on the slow mobile
             * profile the browser's Largest Contentful Paint kept waiting for
             * the map's own third-party tile image instead of this box,
             * measured at over 4s just to start the request (QA-PERF-003). The
             * static SVG makes this the same size as the map it stands in for,
             * so once the map paints it never grows past this placeholder.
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
