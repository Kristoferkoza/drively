import {
    formatPriceFilter,
    getTheoryModeLabel,
} from '@/components/school-search/filter-options';
import type {
    ActiveFilterChip,
    SchoolSearchActions,
    SchoolSearchFilters,
    SchoolSearchFlags,
} from '@/components/school-search/filter-types';

import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatDate } from '@/lib/formatters/date';
import { formatPercent } from '@/lib/formatters/number';

interface GetActiveSchoolFiltersParams {
    actions: SchoolSearchActions;
    filters: SchoolSearchFilters;
    flags: SchoolSearchFlags;
    selectedCategoryLabel?: string;
}

// The advanced sheet's badge; a location is one filter, however many keys carry it.
export const countActiveAdvancedFilters = (
    filters: SchoolSearchFilters,
    flags: SchoolSearchFlags,
) =>
    [
        filters.miasto,
        flags.hasLocationFilter,
        filters.cenaOd,
        filters.cenaDo,
        flags.hasInstallmentsFilter,
        filters.minOcena,
        filters.minZdawalnosc,
        filters.minGodzinPraktyki,
        flags.hasVerifiedFilter,
        flags.hasAvailableNowFilter,
        flags.hasTheoryModeFilter,
        filters.startDo,
        flags.hasWeekendFilter,
    ].filter(Boolean).length;

export const getActiveSchoolFilters = ({
    actions,
    filters,
    flags,
    selectedCategoryLabel,
}: GetActiveSchoolFiltersParams) => {
    const activeFilters: ActiveFilterChip[] = [];

    if (filters.nazwa) {
        activeFilters.push({
            key: 'nazwa',
            label: `Nazwa: ${filters.nazwa}`,
            onRemove: () => actions.setNameQuery(null),
        });
    }

    if (filters.kategoria) {
        activeFilters.push({
            key: 'kategoria',
            label: `Kategoria: ${selectedCategoryLabel || filters.kategoria}`,
            onRemove: () => actions.setCategoryName(null),
        });
    }

    if (filters.trybKursu) {
        activeFilters.push({
            key: 'trybKursu',
            label: `Wariant: ${getCourseVariantTypeLabel(filters.trybKursu)}`,
            onRemove: () => actions.setCourseMode(null),
        });
    }

    if (filters.miasto) {
        activeFilters.push({
            key: 'miasto',
            label: `Miasto: ${filters.miasto}`,
            onRemove: () => actions.setCity(null),
        });
    }

    if (filters.cenaOd) {
        activeFilters.push({
            key: 'cenaOd',
            label: `Cena od ${formatPriceFilter(filters.cenaOd)}`,
            onRemove: () => actions.setPriceFrom(null),
        });
    }

    if (filters.cenaDo) {
        activeFilters.push({
            key: 'cenaDo',
            label: `Cena do ${formatPriceFilter(filters.cenaDo)}`,
            onRemove: () => actions.setPriceTo(null),
        });
    }

    if (flags.hasInstallmentsFilter) {
        activeFilters.push({
            key: 'raty',
            label: 'Raty dostępne',
            onRemove: () => actions.setInstallments(false),
        });
    }

    if (flags.hasTheoryModeFilter) {
        activeFilters.push({
            key: 'trybTeorii',
            label: `Teoria: ${getTheoryModeLabel(filters.trybTeorii)}`,
            onRemove: () => actions.setTheoryMode(null),
        });
    }

    if (filters.startDo) {
        activeFilters.push({
            key: 'startDo',
            label: `Start do ${formatDate(filters.startDo)}`,
            onRemove: () => actions.setCourseStartBy(null),
        });
    }

    if (flags.hasWeekendFilter) {
        activeFilters.push({
            key: 'weekend',
            label: 'Terminy weekendowe',
            onRemove: () => actions.setWeekend(false),
        });
    }

    if (filters.minOcena) {
        activeFilters.push({
            key: 'minOcena',
            label: `Ocena od ${filters.minOcena.replace('.', ',')}`,
            onRemove: () => actions.setMinRating(null),
        });
    }

    if (filters.minZdawalnosc) {
        activeFilters.push({
            key: 'minZdawalnosc',
            label: `Zdawalność od ${formatPercent(Number(filters.minZdawalnosc))}`,
            onRemove: () => actions.setMinPassRate(null),
        });
    }

    if (filters.minGodzinPraktyki) {
        activeFilters.push({
            key: 'minGodzinPraktyki',
            label: `Praktyka od ${filters.minGodzinPraktyki} godz.`,
            onRemove: () => actions.setMinPracticeHours(null),
        });
    }

    if (flags.hasVerifiedFilter) {
        activeFilters.push({
            key: 'tylkoZweryfikowane',
            label: 'Potwierdzony wpis w rejestrze',
            onRemove: () => actions.setVerifiedOnly(false),
        });
    }

    if (flags.hasAvailableNowFilter) {
        activeFilters.push({
            key: 'dostepneTeraz',
            label: 'Możesz rozpocząć teraz',
            onRemove: () => actions.setAvailableNow(false),
        });
    }

    if (flags.hasLocationFilter) {
        activeFilters.push({
            key: 'location',
            label: `Do ${filters.promienKm || '10'} km od Ciebie`,
            onRemove: actions.clearLocationFilter,
        });
    }

    return activeFilters;
};
