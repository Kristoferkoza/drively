'use client';

import { useTransition } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createFilterValueSetter,
} from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';

import type {
    DriverZoneFilterOption,
    DriverZonePostFilterOptions,
    DriverZonePostKind,
} from '../lib/schemas';

interface DriverZoneFiltersProps {
    kind: DriverZonePostKind;
    filterOptions: DriverZonePostFilterOptions;
}

const driverZoneDefaultSortOptions: DriverZoneFilterOption[] = [
    { value: 'NEWEST', label: 'Najnowsze' },
    { value: 'FEATURED', label: 'Polecane' },
    { value: 'POPULAR', label: 'Najpopularniejsze' },
];

const driverZoneEducationalMaterialSortOptions: DriverZoneFilterOption[] = [
    ...driverZoneDefaultSortOptions,
    { value: 'HIGHEST_RATED', label: 'Najwyżej oceniane' },
];

const getDriverZoneSortOptions = (
    kind: DriverZonePostKind,
): DriverZoneFilterOption[] => {
    if (kind === 'EDUCATIONAL_MATERIAL') {
        return driverZoneEducationalMaterialSortOptions;
    }

    return driverZoneDefaultSortOptions;
};

export const DriverZoneFilters = ({
    kind,
    filterOptions,
}: DriverZoneFiltersProps) => {
    const [pending, startTransition] = useTransition();
    const [
        {
            szukaj,
            kategoria,
            tag,
            miasto,
            typMaterialu,
            tematNauki,
            etapKursu,
            typCeny,
            poziomMaterialu,
            czasMaterialu,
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
        },
        setFilters,
    ] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            tag: parseAsString.withDefault(''),
            miasto: parseAsString.withDefault(''),
            typMaterialu: parseAsString.withDefault(''),
            tematNauki: parseAsString.withDefault(''),
            etapKursu: parseAsString.withDefault(''),
            typCeny: parseAsString.withDefault(''),
            poziomMaterialu: parseAsString.withDefault(''),
            czasMaterialu: parseAsString.withDefault(''),
            zakres: parseAsString.withDefault(''),
            poziomWplywu: parseAsString.withDefault(''),
            alerty: parseAsString.withDefault(''),
            statusFirmy: parseAsString.withDefault(''),
            typPracy: parseAsString.withDefault(''),
            typUmowy: parseAsString.withDefault(''),
            trybPracy: parseAsString.withDefault(''),
            doswiadczenie: parseAsString.withDefault(''),
            wynagrodzenie: parseAsString.withDefault(''),
            sortowanie: parseAsString.withDefault('NEWEST'),
            page: parseAsIndex.withDefault(0),
        },
        {
            shallow: false,
            startTransition,
            limitUrlUpdates: debounce(300),
        },
    );

    const setSearch = createFilterValueSetter(setFilters, 'szukaj');
    const setLicenseCategory = createFilterValueSetter(setFilters, 'kategoria');
    const setTag = createFilterValueSetter(setFilters, 'tag');
    const setCity = createFilterValueSetter(setFilters, 'miasto');
    const setMaterialType = createFilterValueSetter(setFilters, 'typMaterialu');
    const setLearningCategory = createFilterValueSetter(setFilters, 'tematNauki');
    const setCourseStage = createFilterValueSetter(setFilters, 'etapKursu');
    const setPriceType = createFilterValueSetter(setFilters, 'typCeny');
    const setMaterialDifficultyLevel = createFilterValueSetter(
        setFilters,
        'poziomMaterialu',
    );
    const setMaterialDurationRange = createFilterValueSetter(
        setFilters,
        'czasMaterialu',
    );
    const setLegalScope = createFilterValueSetter(setFilters, 'zakres');
    const setLegalImpactLevel = createFilterValueSetter(
        setFilters,
        'poziomWplywu',
    );
    const setLegalAlertOnly = createFilterValueSetter(setFilters, 'alerty');
    const setEmployerVerificationStatus = createFilterValueSetter(
        setFilters,
        'statusFirmy',
    );
    const setJobOfferType = createFilterValueSetter(setFilters, 'typPracy');
    const setJobContractType = createFilterValueSetter(setFilters, 'typUmowy');
    const setJobWorkMode = createFilterValueSetter(setFilters, 'trybPracy');
    const setJobExperienceLevel = createFilterValueSetter(
        setFilters,
        'doswiadczenie',
    );
    const setJobSalaryRange = createFilterValueSetter(
        setFilters,
        'wynagrodzenie',
    );
    const setSort = createFilterValueSetter(setFilters, 'sortowanie');
    const sortOptions = getDriverZoneSortOptions(kind);
    const showMaterialFilters = kind === 'EDUCATIONAL_MATERIAL';
    const showLegalUpdateFilters = kind === 'LEGAL_UPDATE';
    const showJobOfferFilters = kind === 'JOB_OFFER';

    return (
        <div aria-busy={pending}>
            <EntitySearchFilters
                searchId="driver-zone-search"
                searchLabel="Szukaj wpisów w Strefie kierowcy"
                searchPlaceholder="Szukaj po tytule, opisie, autorze, tagu lub mieście..."
                searchValue={szukaj}
                onSearchChange={setSearch}
                onSearchClear={() => setSearch(null)}
                inlineControlsClassName="flex-col items-stretch md:flex-row md:flex-wrap"
            >
                <SingleSelect
                    label="Kategoria prawa jazdy"
                    placeholder="Kategoria"
                    showLabel={false}
                    options={filterOptions.licenseCategories}
                    value={kategoria}
                    onValueChange={setLicenseCategory}
                    containerClassName="min-w-0 flex-1"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                <SingleSelect
                    label="Tag"
                    placeholder="Tag"
                    showLabel={false}
                    options={filterOptions.tags}
                    value={tag}
                    onValueChange={setTag}
                    containerClassName="min-w-0 flex-1"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                <SingleSelect
                    label="Miasto"
                    placeholder="Miasto"
                    showLabel={false}
                    options={filterOptions.cities}
                    value={miasto}
                    onValueChange={setCity}
                    containerClassName="min-w-0 flex-1"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                <SingleSelect
                    label="Sortowanie"
                    placeholder="Sortuj"
                    showLabel={false}
                    options={sortOptions}
                    value={sortowanie}
                    onValueChange={setSort}
                    showClearOption={false}
                    containerClassName="min-w-0 flex-1"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                {showMaterialFilters && (
                    <>
                        <SingleSelect
                            label="Typ materiału"
                            placeholder="Typ materiału"
                            showLabel={false}
                            options={filterOptions.materialTypes}
                            value={typMaterialu}
                            onValueChange={setMaterialType}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Temat nauki"
                            placeholder="Temat nauki"
                            showLabel={false}
                            options={filterOptions.learningCategories}
                            value={tematNauki}
                            onValueChange={setLearningCategory}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Etap kursu"
                            placeholder="Etap kursu"
                            showLabel={false}
                            options={filterOptions.courseStages}
                            value={etapKursu}
                            onValueChange={setCourseStage}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Dostępność"
                            placeholder="Dostępność"
                            showLabel={false}
                            options={filterOptions.priceTypes}
                            value={typCeny}
                            onValueChange={setPriceType}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Poziom materiału"
                            placeholder="Poziom"
                            showLabel={false}
                            options={filterOptions.materialDifficultyLevels}
                            value={poziomMaterialu}
                            onValueChange={setMaterialDifficultyLevel}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Czas przerobienia"
                            placeholder="Czas"
                            showLabel={false}
                            options={filterOptions.materialDurationRanges}
                            value={czasMaterialu}
                            onValueChange={setMaterialDurationRange}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />
                    </>
                )}

                {showLegalUpdateFilters && (
                    <>
                        <SingleSelect
                            label="Zakres aktualności"
                            placeholder="Zakres"
                            showLabel={false}
                            options={filterOptions.legalScopes}
                            value={zakres}
                            onValueChange={setLegalScope}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Poziom wpływu"
                            placeholder="Poziom wpływu"
                            showLabel={false}
                            options={filterOptions.legalImpactLevels}
                            value={poziomWplywu}
                            onValueChange={setLegalImpactLevel}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Alerty"
                            placeholder="Alerty"
                            showLabel={false}
                            options={[{ value: 'true', label: 'Tylko alerty' }]}
                            value={alerty}
                            onValueChange={setLegalAlertOnly}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />
                    </>
                )}

                {showJobOfferFilters && (
                    <>
                        <SingleSelect
                            label="Status firmy"
                            placeholder="Status firmy"
                            showLabel={false}
                            options={filterOptions.employerVerificationStatuses}
                            value={statusFirmy}
                            onValueChange={setEmployerVerificationStatus}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Typ pracy"
                            placeholder="Typ pracy"
                            showLabel={false}
                            options={filterOptions.jobOfferTypes}
                            value={typPracy}
                            onValueChange={setJobOfferType}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Typ umowy"
                            placeholder="Typ umowy"
                            showLabel={false}
                            options={filterOptions.jobContractTypes}
                            value={typUmowy}
                            onValueChange={setJobContractType}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Tryb pracy"
                            placeholder="Tryb pracy"
                            showLabel={false}
                            options={filterOptions.jobWorkModes}
                            value={trybPracy}
                            onValueChange={setJobWorkMode}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Doświadczenie"
                            placeholder="Doświadczenie"
                            showLabel={false}
                            options={filterOptions.jobExperienceLevels}
                            value={doswiadczenie}
                            onValueChange={setJobExperienceLevel}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Wynagrodzenie"
                            placeholder="Wynagrodzenie"
                            showLabel={false}
                            options={filterOptions.jobSalaryRanges}
                            value={wynagrodzenie}
                            onValueChange={setJobSalaryRange}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />
                    </>
                )}
            </EntitySearchFilters>
        </div>
    );
};
