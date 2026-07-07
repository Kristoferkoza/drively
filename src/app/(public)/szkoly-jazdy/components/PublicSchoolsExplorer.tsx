'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

import type {
    LatLngBoundsExpression,
    LatLngExpression,
    Map as LeafletMap,
} from 'leaflet';
import {
    Check,
    ChevronsUpDown,
    List,
    MapIcon,
    MapPin,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import {
    Map,
    MapMarker,
    MapMarkerClusterGroup,
    MapTileLayer,
    MapTooltip,
    MapZoomControl,
} from '@/components/ui/map';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { cn } from '@/lib/cn';
import { publicRoutes } from '@/lib/routes';

import { CityListView } from './CityListView';
import { schoolCountLabel } from '../lib/pluralize';
import type { PublicCity } from '../lib/schemas';

interface PublicSchoolsExplorerProps {
    cities: PublicCity[];
}

type ViewMode = 'map' | 'list';

const POLAND_CENTER = [52.0, 19.2] satisfies LatLngExpression;
const POLAND_BOUNDS = [
    [48.8, 13.8],
    [55.2, 25.5],
] satisfies LatLngBoundsExpression;

const hasCoordinates = (city: PublicCity) =>
    typeof city.lat === 'number' && typeof city.lng === 'number';

const cityPosition = (city: PublicCity): LatLngExpression => [
    city.lat ?? POLAND_CENTER[0],
    city.lng ?? POLAND_CENTER[1],
];

const markerLabel = (city: PublicCity) =>
    `Wybierz miasto ${city.city}, ${schoolCountLabel(city.schoolCount)}`;

const selectedZoom = 8;

const CityMarkerIcon = ({
    city,
    selected,
}: {
    city: PublicCity;
    selected: boolean;
}) => (
    <div
        className={cn(
            'flex items-center justify-center rounded-full border-2 shadow-md transition-transform',
            selected
                ? 'bg-primary text-primary-foreground border-primary size-10 scale-110 shadow-lg'
                : 'bg-background text-primary border-primary/30 size-8',
        )}
    >
        <MapPin
            className={cn(selected ? 'size-5' : 'size-4')}
            aria-hidden="true"
        />
        <span className="sr-only">{markerLabel(city)}</span>
    </div>
);

const ClusterIcon = ({ markerCount }: { markerCount: number }) => (
    <div className="bg-background text-foreground border-primary/30 flex size-10 items-center justify-center rounded-full border-2 text-sm font-bold shadow-lg">
        {markerCount}
    </div>
);

const CitySearch = ({
    cities,
    selectedCity,
    onSelectCity,
}: {
    cities: PublicCity[];
    selectedCity: PublicCity | null;
    onSelectCity: (city: PublicCity) => void;
}) => {
    const [open, setOpen] = useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between sm:w-80"
                >
                    <span className="truncate text-left">
                        {selectedCity ? selectedCity.city : 'Szukaj miasta'}
                    </span>
                    <ChevronsUpDown
                        className="text-muted-foreground size-4 shrink-0"
                        aria-hidden="true"
                    />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-(--radix-popover-trigger-width) p-0">
                <Command>
                    <CommandInput placeholder="Szukaj miasta" />
                    <CommandList>
                        <CommandEmpty>Nie znaleźliśmy takiego miasta.</CommandEmpty>
                        <CommandGroup>
                            {cities.map((city) => (
                                <CommandItem
                                    key={city.citySlug}
                                    value={`${city.city} ${city.citySlug}`}
                                    onSelect={() => {
                                        onSelectCity(city);
                                        setOpen(false);
                                    }}
                                >
                                    <Check
                                        className={cn(
                                            'size-4',
                                            selectedCity?.citySlug ===
                                                city.citySlug
                                                ? 'opacity-100'
                                                : 'opacity-0',
                                        )}
                                        aria-hidden="true"
                                    />
                                    <span className="min-w-0 flex-1 truncate">
                                        {city.city}
                                    </span>
                                    <span className="text-muted-foreground text-xs">
                                        {city.schoolCount} szk.
                                    </span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
};

const SelectedCityPanel = ({ city }: { city: PublicCity | null }) => {
    if (!city) {
        return (
            <Card className="h-full">
                <CardContent className="flex h-full min-h-72 flex-col justify-center gap-3 p-6">
                    <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
                        <MapPin className="size-6" aria-hidden="true" />
                    </div>
                    <div className="space-y-2">
                        <h2 className="font-archivo text-xl font-bold tracking-tight">
                            Wybierz miasto
                        </h2>
                        <p className="text-muted-foreground text-sm leading-6">
                            Kliknij pinezkę na mapie albo skorzystaj z
                            wyszukiwarki, aby zobaczyć szkoły jazdy w wybranym
                            mieście.
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    const cityPath = publicRoutes.city.format({ citySlug: city.citySlug });
    const featuredSchools = city.featuredSchools.slice(0, 5);

    return (
        <Card className="h-full">
            <CardContent className="space-y-5 p-6">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="font-archivo text-2xl font-bold tracking-tight">
                            {city.city}
                        </h2>
                        <Badge showIcon={false}>
                            {schoolCountLabel(city.schoolCount)}
                        </Badge>
                    </div>
                    <p className="text-muted-foreground text-sm leading-6">
                        Znaleźliśmy {schoolCountLabel(city.schoolCount)} w tym
                        mieście.
                    </p>
                    {!hasCoordinates(city) && (
                        <p className="text-muted-foreground rounded-lg border p-3 text-sm">
                            To miasto jest dostępne w widoku listy.
                        </p>
                    )}
                </div>

                {featuredSchools.length > 0 && (
                    <div className="space-y-3">
                        <h3 className="text-sm font-bold">Wybrane szkoły</h3>
                        <ul className="space-y-2" aria-label="Wybrane szkoły">
                            {featuredSchools.map((school) => (
                                <li
                                    key={school.slug}
                                    className="border-border flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                                >
                                    <span className="min-w-0 truncate font-bold">
                                        {school.name}
                                    </span>
                                    {school.rating !== null &&
                                        school.rating !== undefined &&
                                        school.rating > 0 && (
                                            <span className="text-muted-foreground shrink-0 text-xs">
                                                {school.rating.toFixed(1)}/5
                                            </span>
                                        )}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <Button asChild className="w-full">
                    <Link href={cityPath}>
                        Zobacz wszystkie szkoły w {city.city}
                    </Link>
                </Button>
            </CardContent>
        </Card>
    );
};

const SchoolsMapView = ({
    cities,
    selectedCity,
    onSelectCity,
}: {
    cities: PublicCity[];
    selectedCity: PublicCity | null;
    onSelectCity: (city: PublicCity) => void;
}) => {
    const mapRef = useRef<LeafletMap | null>(null);
    const markerCities = useMemo(() => cities.filter(hasCoordinates), [cities]);

    useEffect(() => {
        if (!selectedCity || !hasCoordinates(selectedCity)) return;
        const map = mapRef.current;
        if (!map) return;
        map.flyTo(
            cityPosition(selectedCity),
            Math.max(map.getZoom(), selectedZoom),
            { duration: 0.7 },
        );
    }, [selectedCity]);

    return (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="space-y-4">
                <CitySearch
                    cities={cities}
                    selectedCity={selectedCity}
                    onSelectCity={onSelectCity}
                />

                <div className="relative h-[380px] overflow-hidden rounded-xl border sm:h-[460px] lg:h-[560px]">
                    <div className="bg-muted/40 absolute inset-0 animate-pulse" />
                    <Map
                        ref={mapRef}
                        center={POLAND_CENTER}
                        zoom={6}
                        minZoom={5}
                        maxZoom={11}
                        maxBounds={POLAND_BOUNDS}
                        maxBoundsViscosity={0.8}
                        attributionControl
                        scrollWheelZoom={false}
                        className="relative z-10 size-full min-h-0 rounded-xl"
                    >
                        <MapTileLayer />
                        <MapZoomControl />
                        <MapMarkerClusterGroup
                            showCoverageOnHover={false}
                            icon={(markerCount) => (
                                <ClusterIcon markerCount={markerCount} />
                            )}
                        >
                            {markerCities.map((city) => {
                                const selected =
                                    selectedCity?.citySlug === city.citySlug;
                                const cityPath = publicRoutes.city.format({
                                    citySlug: city.citySlug,
                                });

                                return (
                                    <MapMarker
                                        key={city.citySlug}
                                        position={cityPosition(city)}
                                        icon={
                                            <CityMarkerIcon
                                                city={city}
                                                selected={selected}
                                            />
                                        }
                                        iconAnchor={selected ? [20, 20] : [16, 16]}
                                        title={markerLabel(city)}
                                        alt={markerLabel(city)}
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
                    </Map>

                    {markerCities.length === 0 && (
                        <div className="absolute inset-0 z-20 flex items-center justify-center p-6 text-center">
                            <div className="bg-background/95 max-w-sm rounded-xl border p-5 shadow-sm">
                                <p className="text-sm font-bold">
                                    Brak współrzędnych miast
                                </p>
                                <p className="text-muted-foreground mt-1 text-sm">
                                    Miasta są nadal dostępne w widoku listy.
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <SelectedCityPanel city={selectedCity} />
        </div>
    );
};

export const PublicSchoolsExplorer = ({ cities }: PublicSchoolsExplorerProps) => {
    const [view, setView] = useState<ViewMode>('map');
    const [selectedCitySlug, setSelectedCitySlug] = useState<string | null>(null);

    const selectedCity = useMemo(
        () => cities.find((city) => city.citySlug === selectedCitySlug) ?? null,
        [cities, selectedCitySlug],
    );

    const handleSelectCity = (city: PublicCity) => {
        setSelectedCitySlug(city.citySlug);
    };

    return (
        <Tabs value={view} onValueChange={(value) => setView(value as ViewMode)}>
            <TabsList className="max-w-md" aria-label="Przełącz widok szkół jazdy">
                <TabsTrigger value="map">
                    <MapIcon className="size-4" aria-hidden="true" />
                    Mapa
                </TabsTrigger>
                <TabsTrigger value="list">
                    <List className="size-4" aria-hidden="true" />
                    Lista
                </TabsTrigger>
            </TabsList>

            <TabsContent value="map" forceMount hidden={view !== 'map'}>
                <SchoolsMapView
                    cities={cities}
                    selectedCity={selectedCity}
                    onSelectCity={handleSelectCity}
                />
            </TabsContent>
            <TabsContent value="list" forceMount hidden={view !== 'list'}>
                <CityListView cities={cities} />
            </TabsContent>
        </Tabs>
    );
};
