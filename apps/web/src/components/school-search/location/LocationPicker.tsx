'use client';

import { useState } from 'react';

import { LocateFixed, MapPin, MapPinOff } from 'lucide-react';

import { SearchableSelect, SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import { LOCATION_RADIUS_OPTIONS } from '../filter-options';
import type {
    SchoolSearchActions,
    SchoolSearchFilters,
    SchoolSearchFlags,
} from '../filter-types';
import type { SearchCity } from '../schemas';
import { DEFAULT_LOCATION_RADIUS_KM, describeLocationPoint } from './patches';

interface LocationPickerProps {
    actions: SchoolSearchActions;
    cities: SearchCity[];
    filters: SchoolSearchFilters;
    flags: SchoolSearchFlags;
}

/**
 * Where the learner is searching from, in the top bar rather than behind the
 * advanced sheet.
 *
 * Choosing a driving school is a location decision, so this is the first
 * filter, not an advanced one. It used to sit inside the sheet with only one
 * way in - the browser's geolocation prompt - which left anyone who declined
 * the prompt with no way to say where they are. There are two ways in now, and
 * neither of them asks for a permission the learner may not want to give: the
 * device, and the city index, whose centroid the backend already computes.
 */
export const LocationPicker = ({
    actions,
    cities,
    filters,
    flags,
}: LocationPickerProps) => {
    const [open, setOpen] = useState(false);

    const cityOptions = cities.map((city) => ({
        label: `${city.city} (${city.schoolCount})`,
        value: city.citySlug,
    }));

    const hasPoint = flags.hasLocationFilter;
    const hasAnyLocation = hasPoint || Boolean(filters.miasto);

    const handleCityChange = (citySlug: string) => {
        const city = cities.find((entry) => entry.citySlug === citySlug);
        actions.setCityPoint(city ?? null);
    };

    const selectedCitySlug =
        cities.find((city) => city.city === filters.miasto)?.citySlug ?? '';

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    icon={MapPin}
                    className="w-full justify-start sm:w-auto"
                >
                    <span className="truncate">
                        {describeLocationPoint(filters)}
                    </span>
                </Button>
            </PopoverTrigger>

            <PopoverContent align="start" className="w-80 space-y-3">
                <div className="space-y-1">
                    <p className="text-sm font-bold">Gdzie szukasz?</p>
                    <p className="text-muted-foreground text-xs">
                        Wybierz miasto albo użyj lokalizacji urządzenia, aby
                        zobaczyć odległość do każdej szkoły.
                    </p>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    icon={LocateFixed}
                    className="w-full"
                    loading={flags.isLocating}
                    onClick={actions.requestLocation}
                >
                    Blisko mnie
                </Button>

                <SearchableSelect
                    label="Miasto"
                    placeholder="Wybierz miasto"
                    searchPlaceholder="Szukaj miasta..."
                    emptyText="Brak miasta o tej nazwie."
                    options={cityOptions}
                    value={selectedCitySlug}
                    onValueChange={handleCityChange}
                />

                {hasPoint && (
                    <SingleSelect
                        label="Promień wyszukiwania"
                        options={LOCATION_RADIUS_OPTIONS}
                        value={filters.promienKm || DEFAULT_LOCATION_RADIUS_KM}
                        onValueChange={actions.setRadius}
                        showClearOption={false}
                    />
                )}

                {hasAnyLocation && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={MapPinOff}
                        className="w-full"
                        onClick={() => actions.setCityPoint(null)}
                    >
                        Szukaj w całej Polsce
                    </Button>
                )}

                {flags.locationError && (
                    <p className="text-danger-text text-xs">
                        {flags.locationError}
                    </p>
                )}
            </PopoverContent>
        </Popover>
    );
};
