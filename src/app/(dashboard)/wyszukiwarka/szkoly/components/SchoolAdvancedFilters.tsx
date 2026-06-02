import { LocateFixed, MapPinOff } from 'lucide-react';

import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import {
    LOCATION_RADIUS_OPTIONS,
    MIN_PASS_RATE_OPTIONS,
    MIN_PRACTICE_HOURS_OPTIONS,
    MIN_RATING_OPTIONS,
} from '../lib/filterOptions';
import type {
    SchoolSearchActions,
    SchoolSearchFilters,
    SchoolSearchFlags,
} from '../lib/filterTypes';

interface PriceRangeFiltersProps {
    cenaOd: string;
    cenaDo: string;
    onPriceFromChange: (value: string | null) => void;
    onPriceToChange: (value: string | null) => void;
}

interface CheckboxFilterOptionProps {
    checked: boolean;
    id: string;
    label: string;
    onCheckedChange: (checked: boolean) => void;
}

interface BooleanFiltersProps {
    actions: SchoolSearchActions;
    flags: SchoolSearchFlags;
}

interface LocationFilterSectionProps {
    actions: SchoolSearchActions;
    filters: SchoolSearchFilters;
    flags: SchoolSearchFlags;
}

interface SchoolAdvancedFiltersProps {
    actions: SchoolSearchActions;
    filters: SchoolSearchFilters;
    flags: SchoolSearchFlags;
}

const PriceRangeFilters = ({
    cenaOd,
    cenaDo,
    onPriceFromChange,
    onPriceToChange,
}: PriceRangeFiltersProps) => (
    <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
            <Label htmlFor="price-from">Cena od</Label>
            <Input
                id="price-from"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="np. 3000"
                value={cenaOd}
                onChange={(event) => onPriceFromChange(event.target.value)}
            />
        </div>

        <div className="space-y-2">
            <Label htmlFor="price-to">Cena do</Label>
            <Input
                id="price-to"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="np. 4500"
                value={cenaDo}
                onChange={(event) => onPriceToChange(event.target.value)}
            />
        </div>
    </div>
);

const CheckboxFilterOption = ({
    checked,
    id,
    label,
    onCheckedChange,
}: CheckboxFilterOptionProps) => (
    <div className="flex items-start gap-3">
        <Checkbox
            id={id}
            checked={checked}
            onCheckedChange={(nextChecked) =>
                onCheckedChange(nextChecked === true)
            }
        />
        <Label htmlFor={id} className="text-sm leading-5 font-normal">
            {label}
        </Label>
    </div>
);

const BooleanFilters = ({ actions, flags }: BooleanFiltersProps) => (
    <div className="space-y-3 rounded-lg border p-3">
        <CheckboxFilterOption
            id="installments-filter"
            checked={flags.hasInstallmentsFilter}
            label="Pokazuj tylko kursy z dostępnymi ratami"
            onCheckedChange={actions.setInstallments}
        />

        <CheckboxFilterOption
            id="verified-school-filter"
            checked={flags.hasVerifiedFilter}
            label="Pokazuj tylko zweryfikowane OSK"
            onCheckedChange={actions.setVerifiedOnly}
        />

        <CheckboxFilterOption
            id="available-now-filter"
            checked={flags.hasAvailableNowFilter}
            label="Pokazuj tylko kursy, które możesz rozpocząć teraz"
            onCheckedChange={actions.setAvailableNow}
        />
    </div>
);

const LocationFilterSection = ({
    actions,
    filters,
    flags,
}: LocationFilterSectionProps) => (
    <div className="space-y-3 rounded-lg border p-3">
        <div className="space-y-1">
            <p className="text-sm font-bold">Odległość od Ciebie</p>
            <p className="text-muted-foreground text-xs">
                Użyj lokalizacji urządzenia, aby zobaczyć szkoły w wybranym
                promieniu i sortować po odległości.
            </p>
        </div>

        <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={actions.requestLocation}
            disabled={flags.isLocating}
        >
            {flags.isLocating ? (
                <Spinner />
            ) : (
                <LocateFixed className="size-4" aria-hidden="true" />
            )}
            Użyj mojej lokalizacji
        </Button>

        {flags.hasLocationFilter && (
            <div className="space-y-3">
                <SingleSelect
                    label="Promień wyszukiwania"
                    options={LOCATION_RADIUS_OPTIONS}
                    value={filters.radiusKm || '10'}
                    onValueChange={actions.setRadius}
                    showClearOption={false}
                />

                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={actions.clearLocationFilter}
                >
                    <MapPinOff className="size-4" aria-hidden="true" />
                    Wyczyść lokalizację
                </Button>
            </div>
        )}

        {flags.locationError && (
            <p className="text-destructive text-xs">{flags.locationError}</p>
        )}
    </div>
);

export const SchoolAdvancedFilters = ({
    actions,
    filters,
    flags,
}: SchoolAdvancedFiltersProps) => (
    <div className="space-y-4">
        <div className="space-y-2">
            <Label htmlFor="city" className="sr-only">
                Miasto
            </Label>
            <SearchInput
                id="city"
                placeholder="Wpisz miasto"
                value={filters.miasto}
                onChange={(event) => actions.setCity(event.target.value)}
                onClear={() => actions.setCity(null)}
                className="w-full max-w-90 min-w-50"
            />
        </div>

        <PriceRangeFilters
            cenaOd={filters.cenaOd}
            cenaDo={filters.cenaDo}
            onPriceFromChange={actions.setPriceFrom}
            onPriceToChange={actions.setPriceTo}
        />

        <SingleSelect
            label="Minimalna ocena"
            placeholder="Dowolna ocena"
            options={MIN_RATING_OPTIONS}
            value={filters.minOcena}
            onValueChange={actions.setMinRating}
        />

        <SingleSelect
            label="Minimalna zdawalność"
            placeholder="Dowolna zdawalność"
            options={MIN_PASS_RATE_OPTIONS}
            value={filters.minZdawalnosc}
            onValueChange={actions.setMinPassRate}
        />

        <SingleSelect
            label="Liczba godzin praktyki"
            placeholder="Dowolna liczba godzin"
            options={MIN_PRACTICE_HOURS_OPTIONS}
            value={filters.minGodzinPraktyki}
            onValueChange={actions.setMinPracticeHours}
        />

        <BooleanFilters actions={actions} flags={flags} />

        <LocationFilterSection
            actions={actions}
            filters={filters}
            flags={flags}
        />
    </div>
);
