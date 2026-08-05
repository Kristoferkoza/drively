'use client';

import type {
    DivIconOptions,
    LatLngExpression,
    Map as LeafletMap,
    Marker,
    MarkerCluster,
    PointExpression,
    TileLayer,
    Tooltip,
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
    type TileLayerProps,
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

// The layer-switcher context is gone with `MapLayers`, its only provider, so
// the branches that read it were unreachable: `useContext` returned null on
// every render, the registration effect never ran, and the early return that
// hid a tile layer for a non-selected name could not fire (L26-HYG-03).
const MapTileLayer = ({
    url,
    attribution,
    darkUrl,
    darkAttribution,
    ...props
}: Partial<TileLayerProps> & {
    darkUrl?: string;
    darkAttribution?: string;
    ref?: Ref<TileLayer>;
}) => {
    const map = useMap();
    if (map.attributionControl) {
        map.attributionControl.setPrefix('');
    }

    const DEFAULT_URL =
        'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png';
    const DEFAULT_DARK_URL =
        'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png';

    const { resolvedTheme } = useTheme();
    const resolvedUrl =
        resolvedTheme === 'dark'
            ? (darkUrl ?? url ?? DEFAULT_DARK_URL)
            : (url ?? DEFAULT_URL);
    const resolvedAttribution =
        resolvedTheme === 'dark' && darkAttribution
            ? darkAttribution
            : (attribution ??
              '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>');

    return (
        <LeafletTileLayer
            url={resolvedUrl}
            attribution={resolvedAttribution}
            {...props}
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
type MapTooltipSide = 'top' | 'right' | 'bottom' | 'left';

function getTooltipArrowPositionClass(side: MapTooltipSide): string {
    switch (side) {
        case 'bottom':
            return 'top-0.5 left-1/2 -translate-x-1/2 -translate-y-1/2';
        case 'left':
            return 'right-0.5 top-1/2 translate-x-1/2 -translate-y-1/2';
        case 'right':
            return 'left-0.5 top-1/2 -translate-x-1/2 -translate-y-1/2';
        case 'top':
        default:
            return 'bottom-0.5 left-1/2 -translate-x-1/2 translate-y-1/2';
    }
}

function getTooltipOffset(
    side: MapTooltipSide,
    sideOffset: number,
): PointExpression {
    switch (side) {
        case 'bottom':
            return [0, sideOffset];
        case 'left':
            return [-sideOffset, 0];
        case 'right':
            return [sideOffset, 0];
        case 'top':
        default:
            return [0, -sideOffset];
    }
}

const MapTooltip = ({
    className,
    children,
    side = 'top',
    sideOffset = 15,
    ...props
}: Omit<TooltipProps, 'offset'> & {
    side?: MapTooltipSide;
    sideOffset?: number;
    ref?: Ref<Tooltip>;
}) => {
    const arrowPositionClass = getTooltipArrowPositionClass(side);
    const offset = getTooltipOffset(side, sideOffset);

    return (
        <LeafletTooltip
            className={cn(
                'animate-in fade-in-0 zoom-in-95 fade-out-0 zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 w-fit text-xs text-balance transition-opacity',
                className,
            )}
            data-side={side}
            direction={side}
            offset={offset}
            opacity={1}
            {...props}
        >
            {children}
            <div
                className={cn(
                    'bg-foreground fill-foreground absolute z-50 size-2.5 rotate-45 rounded-sm',
                    arrowPositionClass,
                )}
            />
        </LeafletTooltip>
    );
};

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
                aria-label="Zoom controls"
                {...props}
            >
                <Button
                    type="button"
                    size="circle"
                    variant="secondary"
                    aria-label="Zoom in"
                    title="Zoom in"
                    className="border"
                    disabled={zoomLevel >= map.getMaxZoom()}
                    onClick={() => map.zoomIn()}
                >
                    <PlusIcon />
                </Button>
                <Button
                    type="button"
                    size="circle"
                    variant="secondary"
                    aria-label="Zoom out"
                    title="Zoom out"
                    className="border"
                    disabled={zoomLevel <= map.getMinZoom()}
                    onClick={() => map.zoomOut()}
                >
                    <MinusIcon />
                </Button>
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
