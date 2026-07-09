'use client';

import { useMemo, useState } from 'react';

import { List, MapIcon } from 'lucide-react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import type { PublicCity } from '../lib/schemas';
import { CityListView } from './CityListView';
import { SchoolsMapView } from './public-schools-explorer/SchoolsMapView';

interface PublicSchoolsExplorerProps {
    cities: PublicCity[];
}

type ViewMode = 'map' | 'list';

export const PublicSchoolsExplorer = ({
    cities,
}: PublicSchoolsExplorerProps) => {
    const [view, setView] = useState<ViewMode>('map');
    const [selectedCitySlug, setSelectedCitySlug] = useState<string | null>(
        null,
    );

    const selectedCity = useMemo(
        () => cities.find((city) => city.citySlug === selectedCitySlug) ?? null,
        [cities, selectedCitySlug],
    );

    const handleSelectCity = (city: PublicCity) => {
        setSelectedCitySlug(city.citySlug);
    };

    return (
        <Tabs
            value={view}
            onValueChange={(value) => setView(value as ViewMode)}
        >
            <TabsList
                className="max-w-md"
                aria-label="Przełącz widok szkół jazdy"
            >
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
