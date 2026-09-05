'use client';

import { MapPin } from 'lucide-react';

import {
    POLAND_BOUNDS,
    POLAND_CENTER,
} from '@/components/school-search/map/mapConfig';
import {
    Map,
    MapMarker,
    MapTileLayer,
    MapTooltip,
    MapZoomControl,
} from '@/components/ui/map';

export interface OdtjMapPoint {
    key: string;
    name: string;
    voivodeship: string;
    position: [number, number];
    centerNames: string[];
}

interface OdtjMapProps {
    points: OdtjMapPoint[];
}

const markerLabel = (point: OdtjMapPoint): string =>
    `${point.name}, województwo ${point.voivodeship}, liczba ośrodków: ${point.centerNames.length}`;

/**
 * Twenty seven towns on a map of Poland. No clustering: at this density the
 * markers separate on their own, and a cluster would hide exactly the fact the
 * map is here to show, that half the country has one dot or none.
 *
 * The map is decoration over the list below it. Everything a marker says is in
 * that list too, so a reader without JavaScript, or with a screen reader, loses
 * nothing by skipping it.
 */
export const OdtjMap = ({ points }: OdtjMapProps) => (
    <div className="relative h-95 overflow-hidden rounded-md border sm:h-115 lg:h-140">
        {/*
         * Same placeholder as the school search map: a background colour is not
         * a Largest Contentful Paint candidate, so without it the browser waits
         * for the first map tile from an outside service (QA-PERF-003).
         */}
        <div className="bg-muted/40 absolute inset-0 animate-pulse bg-[url('/map-placeholder.svg')] bg-cover" />
        <Map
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
            {points.map((point) => (
                <MapMarker
                    key={point.key}
                    position={point.position}
                    iconAnchor={[16, 16]}
                    title={markerLabel(point)}
                    alt={markerLabel(point)}
                    keyboard
                    icon={
                        <div className="bg-background text-primary-text border-primary/30 flex size-8 items-center justify-center rounded-full border-2">
                            <MapPin className="size-4" aria-hidden="true" />
                            <span className="sr-only">
                                {markerLabel(point)}
                            </span>
                        </div>
                    }
                >
                    <MapTooltip>
                        <span className="font-bold">{point.name}</span>
                        {point.centerNames.map((name) => (
                            <span key={name} className="block">
                                {name}
                            </span>
                        ))}
                    </MapTooltip>
                </MapMarker>
            ))}
        </Map>
    </div>
);
