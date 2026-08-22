'use client';

import { useMemo, useState } from 'react';

import { Search } from 'lucide-react';

import type { SearchCity } from '@/components/school-search/schemas';
import { Input } from '@/components/ui/input';

import { CityCard } from './CityCard';

interface CityListViewProps {
    cities: SearchCity[];
}

const normalizeSearch = (value: string) =>
    value
        .toLocaleLowerCase('pl-PL')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

export const CityListView = ({ cities }: CityListViewProps) => {
    const [query, setQuery] = useState('');
    const normalizedQuery = normalizeSearch(query.trim());

    const filteredCities = useMemo(() => {
        if (!normalizedQuery) return cities;
        return cities.filter((city) =>
            normalizeSearch(`${city.city} ${city.citySlug}`).includes(
                normalizedQuery,
            ),
        );
    }, [cities, normalizedQuery]);

    return (
        <div className="space-y-4">
            <div className="relative max-w-md">
                <Search
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden="true"
                />
                <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Szukaj miasta"
                    aria-label="Szukaj miasta"
                    className="pl-9"
                />
            </div>

            {filteredCities.length === 0 ? (
                <p className="text-muted-foreground rounded-md border p-6 text-sm">
                    Nie znaleźliśmy takiego miasta.
                </p>
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredCities.map((city) => (
                        <CityCard key={city.citySlug} city={city} />
                    ))}
                </div>
            )}
        </div>
    );
};
