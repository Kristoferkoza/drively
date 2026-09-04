'use client';

import type {
    DivIconOptions,
    LatLngExpression,
    Map as LeafletMap,
    Marker,
    MarkerCluster,
    PointExpression,
} from 'leaflet';

import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';

import { useIsClient } from '@/hooks/use-is-client';
import { cn } from '@/lib/cn';

// Side-effect type import: it carries the module augmentation that adds
// `MarkerCluster` to the leaflet types. Empty braces are the point, not a leftover.
import type {} from 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import 'leaflet/dist/leaflet.css';

import React, {
    Suspense,
    lazy,
    useEffect,
    useRef,
    useState,
    type ComponentType,
    type ReactNode,
    type Ref,
} from 'react';

import type * as LeafletModule from 'leaflet';
import { MapPinIcon, MinusIcon, PlusIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { renderToString } from 'react-dom/server';
import {
    useMap,
    useMapEvents,
    type MapContainerProps,
    type MarkerProps,
    type TooltipProps,
} from 'react-leaflet';
import type { MarkerClusterGroupProps } from 'react-leaflet-markercluster';

// The third-party Leaflet wrappers expose heterogeneous component props.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function createLazyComponent<T extends ComponentType<any>>(
    factory: () => Promise<{ default: T }>,
) {
    const LazyComponent = lazy(factory);

    const LazyMapComponent = (props: React.ComponentProps<T>) => {
        const isClient = useIsClient();

        if (!isClient) return null;

        return (
            <Suspense>
                <LazyComponent {...props} />
            </Suspense>
        );
    };

    LazyMapComponent.displayName = 'LazyMapComponent';

    return LazyMapComponent;
}

const LeafletMapContainer = createLazyComponent(() =>
    import('react-leaflet').then((mod) => ({
        default: mod.MapContainer,
    })),
);
const LeafletTileLayer = createLazyComponent(() =>
    import('react-leaflet').then((mod) => ({
        default: mod.TileLayer,
    })),
);
const LeafletMarker = createLazyComponent(() =>
    import('react-leaflet').then((mod) => ({
        default: mod.Marker,
    })),
);
const LeafletTooltip = createLazyComponent(() =>
    import('react-leaflet').then((mod) => ({
        default: mod.Tooltip,
    })),
);
const LeafletMarkerClusterGroup = createLazyComponent(async () =>
    import('react-leaflet-markercluster').then((mod) => ({
        default: mod.default,
    })),
);

const Map = ({
    zoom = 15,
    maxZoom = 18,
    className,
    ...props
}: Omit<MapContainerProps, 'zoomControl'> & {
    center: LatLngExpression;
    ref?: Ref<LeafletMap>;
}) => {
    return (
        <LeafletMapContainer
            zoom={zoom}
            maxZoom={maxZoom}
            attributionControl={false}
            zoomControl={false}
            className={cn(
                'z-50 size-full min-h-96 flex-1 rounded-md',
                className,
            )}
            {...props}
        />
    );
};

const TILE_URL = {
    light: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
    dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
};
const TILE_ATTRIBUTION =
    '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>';

const MapTileLayer = () => {
    const map = useMap();
    if (map.attributionControl) {
        map.attributionControl.setPrefix('');
    }

    const { resolvedTheme } = useTheme();

    return (
        <LeafletTileLayer
            url={resolvedTheme === 'dark' ? TILE_URL.dark : TILE_URL.light}
            attribution={TILE_ATTRIBUTION}
        />
    );
};
const MapMarker = ({
    icon = <MapPinIcon className="size-6" />,
    iconAnchor = [12, 12],
    bgPos,
    popupAnchor,
    tooltipAnchor,
    ...props
}: Omit<MarkerProps, 'icon'> &
    Pick<
        DivIconOptions,
        'iconAnchor' | 'bgPos' | 'popupAnchor' | 'tooltipAnchor'
    > & {
        icon?: ReactNode;
        ref?: Ref<Marker>;
    }) => {
    const { L } = useLeaflet();
    if (!L) return null;

    return (
        <LeafletMarker
            icon={L.divIcon({
                className: '',
                html: renderToString(icon),
                iconAnchor,
                ...(bgPos ? { bgPos } : {}),
                ...(popupAnchor ? { popupAnchor } : {}),
                ...(tooltipAnchor ? { tooltipAnchor } : {}),
            })}
            riseOnHover
            {...props}
        />
    );
};

const MapMarkerClusterGroup = ({
    polygonOptions = {
        className: 'fill-foreground stroke-foreground stroke-2',
    },
    spiderLegPolylineOptions = {
        className: 'fill-foreground stroke-foreground stroke-2',
    },
    icon,
    ...props
}: Omit<MarkerClusterGroupProps, 'iconCreateFunction'> & {
    children: ReactNode;
    icon?: (markerCount: number) => ReactNode;
}) => {
    const { L } = useLeaflet();
    if (!L) return null;

    const iconCreateFunction = icon
        ? (cluster: MarkerCluster) => {
              const markerCount = cluster.getChildCount();
              const iconNode = icon(markerCount);
              return L.divIcon({
                  className: '',
                  html: renderToString(iconNode),
              });
          }
        : undefined;

    return (
        <LeafletMarkerClusterGroup
            polygonOptions={polygonOptions}
            spiderLegPolylineOptions={spiderLegPolylineOptions}
            iconCreateFunction={iconCreateFunction}
            {...props}
        />
    );
};
/** The tooltip sits above its marker, so the arrow points down from its foot. */
const TOOLTIP_OFFSET: PointExpression = [0, -15];

const MapTooltip = ({
    className,
    children,
    ...props
}: Omit<TooltipProps, 'offset'>) => (
    <LeafletTooltip
        className={cn(
            'animate-in fade-in-0 zoom-in-95 fade-out-0 zoom-out-95 slide-in-from-bottom-2 relative z-50 w-fit text-xs text-balance transition-opacity',
            className,
        )}
        direction="top"
        offset={TOOLTIP_OFFSET}
        opacity={1}
        {...props}
    >
        {children}
        <div className="bg-foreground fill-foreground absolute bottom-0.5 left-1/2 z-50 size-2.5 -translate-x-1/2 translate-y-1/2 rotate-45 rounded-sm" />
    </LeafletTooltip>
);

const MapZoomControl = ({
    position = 'top-1 left-1',
    className,
    ...props
}: React.ComponentProps<'div'> & { position?: string }) => {
    const map = useMap();
    const [zoomLevel, setZoomLevel] = useState(map.getZoom());

    useMapEvents({
        zoomend: () => {
            setZoomLevel(map.getZoom());
        },
    });

    return (
        <MapControlContainer className={cn(position, className)}>
            <ButtonGroup
                orientation="vertical"
                aria-label="Sterowanie powiększeniem mapy"
                {...props}
            >
                <Button
                    type="button"
                    size="circle"
                    variant="secondary"
                    icon={PlusIcon}
                    aria-label="Przybliż mapę"
                    title="Przybliż mapę"
                    className="border"
                    disabled={zoomLevel >= map.getMaxZoom()}
                    onClick={() => map.zoomIn()}
                ></Button>
                <Button
                    type="button"
                    size="circle"
                    variant="secondary"
                    icon={MinusIcon}
                    aria-label="Oddal mapę"
                    title="Oddal mapę"
                    className="border"
                    disabled={zoomLevel <= map.getMinZoom()}
                    onClick={() => map.zoomOut()}
                ></Button>
            </ButtonGroup>
        </MapControlContainer>
    );
};
const MapControlContainer = ({
    className,
    ...props
}: React.ComponentPropsWithoutRef<'div'>) => {
    const { L } = useLeaflet();
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!L) return;
        const element = containerRef.current;
        if (!element) return;
        L.DomEvent.disableClickPropagation(element);
        L.DomEvent.disableScrollPropagation(element);
    }, [L]);

    return (
        <div
            ref={containerRef}
            className={cn('absolute z-1000 size-fit cursor-default', className)}
            {...props}
        />
    );
};
/**
 * Loads Leaflet in the browser only, because it touches `window` on import.
 *
 * It used to pull `leaflet-draw` and `leaflet.fullscreen` alongside it and hand
 * the draw module back to callers. Nothing renders those controls any more
 * (L26-HYG-03), so both plugins were being downloaded and patched onto `L` on
 * every map view for no one.
 */
function useLeaflet() {
    const [L, setL] = useState<typeof LeafletModule | null>(null);

    useEffect(() => {
        if (L) return;
        if (typeof window === 'undefined') return;

        void import('leaflet').then((leaflet) => setL(leaflet.default));
    }, [L]);

    return { L };
}
// The six the product actually renders, all of them in the public school
// search (L26-HYG-03). The other twenty two - the whole drawing subsystem,
// layer switcher, search, locate, fullscreen and the shape primitives - came
// with the upstream component and never had a caller here.
export {
    Map,
    MapMarker,
    MapMarkerClusterGroup,
    MapTileLayer,
    MapTooltip,
    MapZoomControl,
};
