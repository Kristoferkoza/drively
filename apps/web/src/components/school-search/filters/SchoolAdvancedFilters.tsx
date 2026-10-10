import { DatePicker } from '@/components/date-picker';
import { SearchInput } from '@/components/inputs/SearchInput';
import {
    MIN_PASS_RATE_OPTIONS,
    MIN_PRACTICE_HOURS_OPTIONS,
    MIN_RATING_OPTIONS,
    THEORY_MODE_OPTIONS,
} from '@/components/school-search/filter-options';
import type {
    SchoolSearchActions,
    SchoolSearchFilters,
    SchoolSearchFlags,
} from '@/components/school-search/filter-types';
import { BooleanFilters } from '@/components/school-search/filters/advanced/BooleanFilters';
import { CityMapPicker } from '@/components/school-search/filters/advanced/CityMapPicker';
import { PriceRangeFilters } from '@/components/school-search/filters/advanced/PriceRangeFilters';
import type { SearchCity } from '@/components/school-search/schemas';
import { SingleSelect } from '@/components/select';
import { Label } from '@/components/ui/label';

interface SchoolAdvancedFiltersProps {
    actions: SchoolSearchActions;
    cities: SearchCity[];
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
                aria-label="Kurs startuje do"
                value={filters.startDo}
                onValueChange={actions.setCourseStartBy}
            />
        </div>

        <BooleanFilters actions={actions} flags={flags} />
    </div>
);
