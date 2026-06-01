import { LocateFixed, MapPinOff } from 'lucide-react';

import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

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
    hasAvailableNowFilter: boolean;
    hasInstallmentsFilter: boolean;
    hasVerifiedFilter: boolean;
    onAvailableNowChange: (checked: boolean) => void;
    onInstallmentsChange: (checked: boolean) => void;
    onVerifiedOnlyChange: (checked: boolean) => void;
}

interface LocationFilterSectionProps {
    hasLocationFilter: boolean;
    isLocating: boolean;
    locationError: string;
    radiusKm: string;
    onClearLocation: () => void;
    onRadiusChange: (value: string | null) => void;
    onRequestLocation: () => void;
}

interface SchoolAdvancedFiltersProps
    extends
        PriceRangeFiltersProps,
        BooleanFiltersProps,
        LocationFilterSectionProps {
    minGodzinPraktyki: string;
    minOcena: string;
    minZdawalnosc: string;
    miasto: string;
    onCityChange: (value: string | null) => void;
    onMinPassRateChange: (value: string | null) => void;
    onMinPracticeHoursChange: (value: string | null) => void;
    onMinRatingChange: (value: string | null) => void;
}

const LOCATION_RADIUS_OPTIONS: SelectOption[] = [
    { label: 'do 5 km', value: '5' },
    { label: 'do 10 km', value: '10' },
    { label: 'do 25 km', value: '25' },
    { label: 'do 50 km', value: '50' },
];

const MIN_RATING_OPTIONS: SelectOption[] = [
    { label: 'min. 4,0', value: '4' },
    { label: 'min. 4,5', value: '4.5' },
    { label: 'min. 4,8', value: '4.8' },
];

const MIN_PASS_RATE_OPTIONS: SelectOption[] = [
    { label: 'min. 50%', value: '50' },
    { label: 'min. 60%', value: '60' },
    { label: 'min. 70%', value: '70' },
    { label: 'min. 80%', value: '80' },
];

const MIN_PRACTICE_HOURS_OPTIONS: SelectOption[] = [
    { label: 'min. 20 godzin', value: '20' },
    { label: 'min. 30 godzin', value: '30' },
    { label: 'min. 40 godzin', value: '40' },
    { label: 'min. 50 godzin', value: '50' },
];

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

const BooleanFilters = ({
    hasAvailableNowFilter,
    hasInstallmentsFilter,
    hasVerifiedFilter,
    onAvailableNowChange,
    onInstallmentsChange,
    onVerifiedOnlyChange,
}: BooleanFiltersProps) => (
    <div className="space-y-3 rounded-lg border p-3">
        <CheckboxFilterOption
            id="installments-filter"
            checked={hasInstallmentsFilter}
            label="Pokazuj tylko kursy z dostępnymi ratami"
            onCheckedChange={onInstallmentsChange}
        />

        <CheckboxFilterOption
            id="verified-school-filter"
            checked={hasVerifiedFilter}
            label="Pokazuj tylko zweryfikowane OSK"
            onCheckedChange={onVerifiedOnlyChange}
        />

        <CheckboxFilterOption
            id="available-now-filter"
            checked={hasAvailableNowFilter}
            label="Pokazuj tylko kursy, które możesz rozpocząć teraz"
            onCheckedChange={onAvailableNowChange}
        />
    </div>
);

const LocationFilterSection = ({
    hasLocationFilter,
    isLocating,
    locationError,
    radiusKm,
    onClearLocation,
    onRadiusChange,
    onRequestLocation,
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
            onClick={onRequestLocation}
            disabled={isLocating}
        >
            {isLocating ? (
                <Spinner />
            ) : (
                <LocateFixed className="size-4" aria-hidden="true" />
            )}
            Użyj mojej lokalizacji
        </Button>

        {hasLocationFilter && (
            <div className="space-y-3">
                <SingleSelect
                    label="Promień wyszukiwania"
                    options={LOCATION_RADIUS_OPTIONS}
                    value={radiusKm || '10'}
                    onValueChange={onRadiusChange}
                    showClearOption={false}
                />

                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={onClearLocation}
                >
                    <MapPinOff className="size-4" aria-hidden="true" />
                    Wyczyść lokalizację
                </Button>
            </div>
        )}

        {locationError && (
            <p className="text-destructive text-xs">{locationError}</p>
        )}
    </div>
);

export const SchoolAdvancedFilters = ({
    cenaOd,
    cenaDo,
    hasAvailableNowFilter,
    hasInstallmentsFilter,
    hasLocationFilter,
    hasVerifiedFilter,
    isLocating,
    locationError,
    minGodzinPraktyki,
    minOcena,
    minZdawalnosc,
    miasto,
    radiusKm,
    onAvailableNowChange,
    onCityChange,
    onClearLocation,
    onInstallmentsChange,
    onMinPassRateChange,
    onMinPracticeHoursChange,
    onMinRatingChange,
    onPriceFromChange,
    onPriceToChange,
    onRadiusChange,
    onRequestLocation,
    onVerifiedOnlyChange,
}: SchoolAdvancedFiltersProps) => (
    <div className="space-y-4">
        <div className="space-y-2">
            <Label htmlFor="city" className="sr-only">
                Miasto
            </Label>
            <SearchInput
                id="city"
                placeholder="Wpisz miasto"
                value={miasto}
                onChange={(event) => onCityChange(event.target.value)}
                onClear={() => onCityChange(null)}
                className="w-full max-w-90 min-w-50"
            />
        </div>

        <PriceRangeFilters
            cenaOd={cenaOd}
            cenaDo={cenaDo}
            onPriceFromChange={onPriceFromChange}
            onPriceToChange={onPriceToChange}
        />

        <SingleSelect
            label="Minimalna ocena"
            placeholder="Dowolna ocena"
            options={MIN_RATING_OPTIONS}
            value={minOcena}
            onValueChange={onMinRatingChange}
        />

        <SingleSelect
            label="Minimalna zdawalność"
            placeholder="Dowolna zdawalność"
            options={MIN_PASS_RATE_OPTIONS}
            value={minZdawalnosc}
            onValueChange={onMinPassRateChange}
        />

        <SingleSelect
            label="Liczba godzin praktyki"
            placeholder="Dowolna liczba godzin"
            options={MIN_PRACTICE_HOURS_OPTIONS}
            value={minGodzinPraktyki}
            onValueChange={onMinPracticeHoursChange}
        />

        <BooleanFilters
            hasAvailableNowFilter={hasAvailableNowFilter}
            hasInstallmentsFilter={hasInstallmentsFilter}
            hasVerifiedFilter={hasVerifiedFilter}
            onAvailableNowChange={onAvailableNowChange}
            onInstallmentsChange={onInstallmentsChange}
            onVerifiedOnlyChange={onVerifiedOnlyChange}
        />

        <LocationFilterSection
            hasLocationFilter={hasLocationFilter}
            isLocating={isLocating}
            locationError={locationError}
            radiusKm={radiusKm}
            onClearLocation={onClearLocation}
            onRadiusChange={onRadiusChange}
            onRequestLocation={onRequestLocation}
        />
    </div>
);
