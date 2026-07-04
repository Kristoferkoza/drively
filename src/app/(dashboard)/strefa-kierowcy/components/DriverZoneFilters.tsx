'use client';

import { useTransition } from 'react';

import { debounce, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createFilterValueSetter,
    setFiltersWithPageReset,
} from '@/components/entity/filters';

import type {
    DriverZonePostFilterOptions,
    DriverZonePostKind,
} from '../lib/schemas';
import { DriverZoneInlineFilters } from './filters/DriverZoneInlineFilters';
import { DriverZoneSheetFilters } from './filters/DriverZoneSheetFilters';
import { getActiveSheetFiltersCount } from './filters/helpers';
import {
    getDriverZoneFilterVisibility,
    getDriverZoneSortOptions,
} from './filters/options';
import { driverZoneFilterParsers } from './filters/queryState';
import type {
    DriverZoneFilterActions,
    DriverZoneFilterValues,
} from './filters/types';

interface DriverZoneFiltersProps {
    kind: DriverZonePostKind;
    filterOptions: DriverZonePostFilterOptions;
}

export const DriverZoneFilters = ({
    kind,
    filterOptions,
}: DriverZoneFiltersProps) => {
    const [pending, startTransition] = useTransition();
    const [queryValues, setFilters] = useQueryStates(driverZoneFilterParsers, {
        shallow: false,
        startTransition,
        limitUrlUpdates: debounce(300),
    });

    const {
        szukaj,
        kategoria,
        aktualnoscTresci,
        tag,
        miasto,
        typMaterialu,
        tematNauki,
        etapKursu,
        typCeny,
        poziomMaterialu,
        czasMaterialu,
        statusAutora,
        dataPublikacji,
        dataObowiazywania,
        dataWeryfikacji,
        zakres,
        poziomWplywu,
        alerty,
        statusFirmy,
        typPracy,
        typUmowy,
        trybPracy,
        doswiadczenie,
        wynagrodzenie,
        sortowanie,
    } = queryValues;

    const values: DriverZoneFilterValues = {
        kategoria,
        aktualnoscTresci,
        tag,
        miasto,
        typMaterialu,
        tematNauki,
        etapKursu,
        typCeny,
        poziomMaterialu,
        czasMaterialu,
        statusAutora,
        dataPublikacji,
        dataObowiazywania,
        dataWeryfikacji,
        zakres,
        poziomWplywu,
        alerty,
        statusFirmy,
        typPracy,
        typUmowy,
        trybPracy,
        doswiadczenie,
        wynagrodzenie,
        sortowanie,
    };

    const setSearch = createFilterValueSetter(setFilters, 'szukaj');
    const visibility = getDriverZoneFilterVisibility(kind);
    const sortOptions = getDriverZoneSortOptions(kind);
    const actions: DriverZoneFilterActions = {
        onLicenseCategoryChange: createFilterValueSetter(
            setFilters,
            'kategoria',
        ),
        onContentFreshnessStatusChange: createFilterValueSetter(
            setFilters,
            'aktualnoscTresci',
        ),
        onTagChange: createFilterValueSetter(setFilters, 'tag'),
        onCityChange: createFilterValueSetter(setFilters, 'miasto'),
        onMaterialTypeChange: createFilterValueSetter(
            setFilters,
            'typMaterialu',
        ),
        onLearningCategoryChange: createFilterValueSetter(
            setFilters,
            'tematNauki',
        ),
        onCourseStageChange: createFilterValueSetter(setFilters, 'etapKursu'),
        onPriceTypeChange: createFilterValueSetter(setFilters, 'typCeny'),
        onMaterialDifficultyLevelChange: createFilterValueSetter(
            setFilters,
            'poziomMaterialu',
        ),
        onMaterialDurationRangeChange: createFilterValueSetter(
            setFilters,
            'czasMaterialu',
        ),
        onAuthorVerificationStatusChange: createFilterValueSetter(
            setFilters,
            'statusAutora',
        ),
        onPublishedAtRangeChange: createFilterValueSetter(
            setFilters,
            'dataPublikacji',
        ),
        onEffectiveFromRangeChange: createFilterValueSetter(
            setFilters,
            'dataObowiazywania',
        ),
        onLastVerifiedAtRangeChange: createFilterValueSetter(
            setFilters,
            'dataWeryfikacji',
        ),
        onLegalScopeChange: createFilterValueSetter(setFilters, 'zakres'),
        onLegalImpactLevelChange: createFilterValueSetter(
            setFilters,
            'poziomWplywu',
        ),
        onLegalAlertOnlyChange: createFilterValueSetter(setFilters, 'alerty'),
        onEmployerVerificationStatusChange: createFilterValueSetter(
            setFilters,
            'statusFirmy',
        ),
        onJobOfferTypeChange: createFilterValueSetter(setFilters, 'typPracy'),
        onJobContractTypeChange: createFilterValueSetter(
            setFilters,
            'typUmowy',
        ),
        onJobWorkModeChange: createFilterValueSetter(setFilters, 'trybPracy'),
        onJobExperienceLevelChange: createFilterValueSetter(
            setFilters,
            'doswiadczenie',
        ),
        onJobSalaryRangeChange: createFilterValueSetter(
            setFilters,
            'wynagrodzenie',
        ),
        onSortChange: createFilterValueSetter(setFilters, 'sortowanie'),
    };

    const activeSheetFiltersCount = getActiveSheetFiltersCount(
        values,
        visibility,
    );

    const clearSheetFilters = () => {
        if (visibility.showMaterialFilters) {
            setFiltersWithPageReset(setFilters, {
                kategoria: '',
                typMaterialu: '',
                aktualnoscTresci: '',
                tag: '',
                miasto: '',
                tematNauki: '',
                etapKursu: '',
                typCeny: '',
                poziomMaterialu: '',
                czasMaterialu: '',
                statusAutora: '',
            });
            return;
        }

        if (visibility.showLegalUpdateFilters) {
            setFiltersWithPageReset(setFilters, {
                kategoria: '',
                zakres: '',
                aktualnoscTresci: '',
                tag: '',
                miasto: '',
                poziomWplywu: '',
                dataPublikacji: '',
                dataObowiazywania: '',
                dataWeryfikacji: '',
                alerty: '',
            });
            return;
        }

        setFiltersWithPageReset(setFilters, {
            kategoria: '',
            aktualnoscTresci: '',
            tag: '',
            miasto: '',
            typPracy: '',
            statusFirmy: '',
            typUmowy: '',
            trybPracy: '',
            doswiadczenie: '',
            wynagrodzenie: '',
        });
    };

    return (
        <div aria-busy={pending}>
            <EntitySearchFilters
                searchId="driver-zone-search"
                searchLabel="Szukaj wpisów w Strefie kierowcy"
                searchPlaceholder="Szukaj po tytule, opisie, autorze, tagu lub mieście..."
                searchValue={szukaj}
                onSearchChange={setSearch}
                onSearchClear={() => setSearch(null)}
                activeFiltersCount={activeSheetFiltersCount}
                onClearSheetFilters={clearSheetFilters}
                sheetFilters={
                    <DriverZoneSheetFilters
                        filterOptions={filterOptions}
                        values={values}
                        actions={actions}
                        visibility={visibility}
                    />
                }
            >
                <DriverZoneInlineFilters
                    filterOptions={filterOptions}
                    values={values}
                    actions={actions}
                    visibility={visibility}
                    sortOptions={sortOptions}
                />
            </EntitySearchFilters>
        </div>
    );
};
