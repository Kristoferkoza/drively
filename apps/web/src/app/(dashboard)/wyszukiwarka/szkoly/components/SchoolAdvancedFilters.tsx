import { DatePicker } from '@/components/date-picker';
import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect } from '@/components/select';
import { Label } from '@/components/ui/label';

import type { PublicCity } from '@/app/(public)/szkoly-jazdy/lib/schemas';

import {
    MIN_PASS_RATE_OPTIONS,
    MIN_PRACTICE_HOURS_OPTIONS,
    MIN_RATING_OPTIONS,
    THEORY_MODE_OPTIONS,
} from '../lib/filterOptions';
import type {
    SchoolSearchActions,
    SchoolSearchFilters,
    SchoolSearchFlags,
} from '../lib/filterTypes';
import { BooleanFilters } from './advanced-filters/BooleanFilters';
import { CityMapPicker } from './advanced-filters/CityMapPicker';
import { LocationFilterSection } from './advanced-filters/LocationFilterSection';
import { PriceRangeFilters } from './advanced-filters/PriceRangeFilters';

interface SchoolAdvancedFiltersProps {
    actions: SchoolSearchActions;
    cities: PublicCity[];
    filters: SchoolSearchFilters;
    flags: SchoolSearchFlags;
}

export const SchoolAdvancedFilters = ({
    actions,
    cities,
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
                className="w-full"
            />
        </div>

        <CityMapPicker
            cities={cities}
            selectedCityName={filters.miasto}
            onSelectCity={actions.setCity}
            onClear={() => actions.setCity(null)}
        />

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

        <SingleSelect
            label="Tryb teorii"
            placeholder="Dowolny tryb"
            options={THEORY_MODE_OPTIONS}
            value={filters.trybTeorii}
            onValueChange={actions.setTheoryMode}
        />

        <div className="space-y-1.5">
            <Label htmlFor="course-start-by">Kurs startuje do</Label>
            <DatePicker
                id="course-start-by"
                value={filters.startDo}
                onValueChange={actions.setCourseStartBy}
            />
        </div>

        <BooleanFilters actions={actions} flags={flags} />

        <LocationFilterSection
            actions={actions}
            filters={filters}
            flags={flags}
        />
    </div>
);
