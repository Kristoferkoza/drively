import { useState, type TransitionStartFunction } from 'react';

import { LocateFixed, MapPinOff } from 'lucide-react';
import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { FiltersSheet } from '@/components/FiltersSheet';
import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import type { LicenseCategory } from '@/lib/category';

interface SchoolFiltersProps {
    categories: LicenseCategory[];
    startTransition: TransitionStartFunction;
}

const LOCATION_RADIUS_OPTIONS: SelectOption[] = [
    { label: 'do 5 km', value: '5' },
    { label: 'do 10 km', value: '10' },
    { label: 'do 25 km', value: '25' },
    { label: 'do 50 km', value: '50' },
];

export const SchoolListFilters = ({
    categories,
    startTransition,
}: SchoolFiltersProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isLocating, setIsLocating] = useState(false);
    const [locationError, setLocationError] = useState('');

    const categoryOptions = categories.map((category) => ({
        label: `${category.name} - ${category.description}`,
        value: category.code,
        disabled: !category.eligibility.canStartCourse,
    }));

    const [
        { nazwa, kategoria, sortowanie, miasto, latitude, longitude, radiusKm },
        setFilters,
    ] = useQueryStates(
        {
            nazwa: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            sortowanie: parseAsString.withDefault('rating'),
            miasto: parseAsString.withDefault(''),
            latitude: parseAsString.withDefault(''),
            longitude: parseAsString.withDefault(''),
            radiusKm: parseAsString.withDefault(''),
            page: parseAsIndex.withDefault(0),
        },
        {
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        },
    );

    const hasLocationFilter = Boolean(latitude && longitude);

    const sortByOptions: SelectOption[] = [
        { label: 'Oceny', value: 'rating' },
        { label: 'Cena', value: 'price' },
        { label: 'Zdawalność', value: 'pass_rate' },
        ...(hasLocationFilter
            ? [{ label: 'Odległość', value: 'distance' }]
            : []),
    ];

    const setNameQuery = (value: string | null) => {
        void setFilters({ nazwa: value || null, page: 0 });
    };

    const setCategoryName = (value: string | null) => {
        void setFilters({ kategoria: value || null, page: 0 });
    };

    const setSortBy = (value: string | null) => {
        void setFilters({ sortowanie: value || 'rating', page: 0 });
    };

    const setCity = (value: string | null) => {
        void setFilters({ miasto: value || null, page: 0 });
    };

    const setRadius = (value: string | null) => {
        void setFilters({ radiusKm: value || null, page: 0 });
    };

    const clearLocationFilter = () => {
        void setFilters({
            latitude: null,
            longitude: null,
            radiusKm: null,
            sortowanie: sortowanie === 'distance' ? 'rating' : sortowanie,
            page: 0,
        });
        setLocationError('');
    };

    const activeFiltersCount = [
        miasto,
        hasLocationFilter ? 'location' : '',
    ].filter(Boolean).length;

    const clearSheetFilters = () => {
        void setFilters({
            miasto: null,
            latitude: null,
            longitude: null,
            radiusKm: null,
            sortowanie: sortowanie === 'distance' ? 'rating' : sortowanie,
            page: 0,
        });
        setLocationError('');
    };

    const requestLocation = () => {
        setLocationError('');

        if (!navigator.geolocation) {
            setLocationError('Twoja przeglądarka nie udostępnia lokalizacji.');
            return;
        }

        setIsLocating(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                void setFilters({
                    latitude: position.coords.latitude.toFixed(6),
                    longitude: position.coords.longitude.toFixed(6),
                    radiusKm: radiusKm || '10',
                    sortowanie: 'distance',
                    page: 0,
                });
                setIsLocating(false);
            },
            () => {
                setLocationError(
                    'Nie udało się pobrać lokalizacji. Sprawdź uprawnienia przeglądarki.',
                );
                setIsLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
        );
    };

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <Label htmlFor="name" className="sr-only">
                    Nazwa szkoły
                </Label>
                <SearchInput
                    id="name"
                    placeholder="Szukaj szkoły jazdy..."
                    value={nazwa}
                    onChange={(e) => setNameQuery(e.target.value)}
                    onClear={() => setNameQuery(null)}
                    className="w-full"
                />
            </div>

            <div className="flex min-w-0 items-center gap-2">
                <SingleSelect
                    label="Kategoria"
                    placeholder="Wybierz kategorię"
                    showLabel={false}
                    options={categoryOptions}
                    value={kategoria}
                    onValueChange={setCategoryName}
                    containerClassName="flex-1 min-w-0"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                <SingleSelect
                    label="Sortowanie"
                    showLabel={false}
                    showClearOption={false}
                    options={sortByOptions}
                    value={sortowanie}
                    onValueChange={setSortBy}
                    containerClassName="w-30"
                />

                <FiltersSheet
                    open={isOpen}
                    onOpenChange={setIsOpen}
                    activeFiltersCount={activeFiltersCount}
                    onClear={clearSheetFilters}
                >
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="city" className="sr-only">
                                Miasto
                            </Label>
                            <SearchInput
                                id="city"
                                placeholder="Wpisz miasto"
                                value={miasto}
                                onChange={(e) => setCity(e.target.value)}
                                onClear={() => setCity(null)}
                                className="w-full max-w-90 min-w-50"
                            />
                        </div>

                        <div className="space-y-3 rounded-lg border p-3">
                            <div className="space-y-1">
                                <p className="text-sm font-bold">
                                    Odległość od Ciebie
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    Użyj lokalizacji urządzenia, aby zobaczyć
                                    szkoły w wybranym promieniu i sortować po
                                    odległości.
                                </p>
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                className="w-full"
                                onClick={requestLocation}
                                disabled={isLocating}
                            >
                                {isLocating ? (
                                    <Spinner />
                                ) : (
                                    <LocateFixed
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                                Użyj mojej lokalizacji
                            </Button>

                            {hasLocationFilter && (
                                <div className="space-y-3">
                                    <SingleSelect
                                        label="Promień wyszukiwania"
                                        options={LOCATION_RADIUS_OPTIONS}
                                        value={radiusKm || '10'}
                                        onValueChange={setRadius}
                                        showClearOption={false}
                                    />

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="w-full"
                                        onClick={clearLocationFilter}
                                    >
                                        <MapPinOff
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Wyczyść lokalizację
                                    </Button>
                                </div>
                            )}

                            {locationError && (
                                <p className="text-destructive text-xs">
                                    {locationError}
                                </p>
                            )}
                        </div>
                    </div>
                </FiltersSheet>
            </div>
        </div>
    );
};
