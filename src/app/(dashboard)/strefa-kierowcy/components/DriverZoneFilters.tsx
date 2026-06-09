'use client';

import { useTransition } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createFilterValueSetter,
    setFiltersWithPageReset,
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

const legalAlertFilterOptions: DriverZoneFilterOption[] = [
    { value: 'true', label: 'Tylko alerty' },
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
            aktualnoscTresci,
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
            aktualnoscTresci: parseAsString.withDefault(''),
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
    const setContentFreshnessStatus = createFilterValueSetter(
        setFilters,
        'aktualnoscTresci',
    );
    const setTag = createFilterValueSetter(setFilters, 'tag');
    const setCity = createFilterValueSetter(setFilters, 'miasto');
    const setMaterialType = createFilterValueSetter(setFilters, 'typMaterialu');
    const setLearningCategory = createFilterValueSetter(
        setFilters,
        'tematNauki',
    );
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

    const activeSheetFiltersCount = [
        aktualnoscTresci,
        tag,
        ...(showMaterialFilters
            ? [
                  miasto,
                  tematNauki,
                  etapKursu,
                  typCeny,
                  poziomMaterialu,
                  czasMaterialu,
              ]
            : []),
        ...(showLegalUpdateFilters ? [miasto, poziomWplywu, alerty] : []),
        ...(showJobOfferFilters
            ? [
                  kategoria,
                  statusFirmy,
                  typUmowy,
                  trybPracy,
                  doswiadczenie,
                  wynagrodzenie,
              ]
            : []),
    ].filter(Boolean).length;

    const clearSheetFilters = () => {
        if (showMaterialFilters) {
            setFiltersWithPageReset(setFilters, {
                aktualnoscTresci: '',
                tag: '',
                miasto: '',
                tematNauki: '',
                etapKursu: '',
                typCeny: '',
                poziomMaterialu: '',
                czasMaterialu: '',
            });
            return;
        }

        if (showLegalUpdateFilters) {
            setFiltersWithPageReset(setFilters, {
                aktualnoscTresci: '',
                tag: '',
                miasto: '',
                poziomWplywu: '',
                alerty: '',
            });
            return;
        }

        setFiltersWithPageReset(setFilters, {
            kategoria: '',
            aktualnoscTresci: '',
            tag: '',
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
                inlineControlsClassName="flex-col items-stretch md:flex-row"
                sheetFilters={
                    <>
                        <SingleSelect
                            label="Aktualność treści"
                            placeholder="Aktualność treści"
                            options={filterOptions.contentFreshnessStatuses}
                            value={aktualnoscTresci}
                            onValueChange={setContentFreshnessStatus}
                            containerClassName="w-full"
                        />

                        {showMaterialFilters && (
                            <>
                                <SingleSelect
                                    label="Tag"
                                    placeholder="Tag"
                                    options={filterOptions.tags}
                                    value={tag}
                                    onValueChange={setTag}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Miasto"
                                    placeholder="Miasto"
                                    options={filterOptions.cities}
                                    value={miasto}
                                    onValueChange={setCity}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Temat nauki"
                                    placeholder="Temat nauki"
                                    options={filterOptions.learningCategories}
                                    value={tematNauki}
                                    onValueChange={setLearningCategory}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Etap kursu"
                                    placeholder="Etap kursu"
                                    options={filterOptions.courseStages}
                                    value={etapKursu}
                                    onValueChange={setCourseStage}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Dostępność"
                                    placeholder="Dostępność"
                                    options={filterOptions.priceTypes}
                                    value={typCeny}
                                    onValueChange={setPriceType}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Poziom materiału"
                                    placeholder="Poziom"
                                    options={
                                        filterOptions.materialDifficultyLevels
                                    }
                                    value={poziomMaterialu}
                                    onValueChange={setMaterialDifficultyLevel}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Czas przerobienia"
                                    placeholder="Czas"
                                    options={
                                        filterOptions.materialDurationRanges
                                    }
                                    value={czasMaterialu}
                                    onValueChange={setMaterialDurationRange}
                                    containerClassName="w-full"
                                />
                            </>
                        )}

                        {showLegalUpdateFilters && (
                            <>
                                <SingleSelect
                                    label="Tag"
                                    placeholder="Tag"
                                    options={filterOptions.tags}
                                    value={tag}
                                    onValueChange={setTag}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Miasto"
                                    placeholder="Miasto"
                                    options={filterOptions.cities}
                                    value={miasto}
                                    onValueChange={setCity}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Poziom wpływu"
                                    placeholder="Poziom wpływu"
                                    options={filterOptions.legalImpactLevels}
                                    value={poziomWplywu}
                                    onValueChange={setLegalImpactLevel}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Alerty"
                                    placeholder="Alerty"
                                    options={legalAlertFilterOptions}
                                    value={alerty}
                                    onValueChange={setLegalAlertOnly}
                                    containerClassName="w-full"
                                />
                            </>
                        )}

                        {showJobOfferFilters && (
                            <>
                                <SingleSelect
                                    label="Kategoria prawa jazdy"
                                    placeholder="Kategoria"
                                    options={filterOptions.licenseCategories}
                                    value={kategoria}
                                    onValueChange={setLicenseCategory}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Tag"
                                    placeholder="Tag"
                                    options={filterOptions.tags}
                                    value={tag}
                                    onValueChange={setTag}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Status firmy"
                                    placeholder="Status firmy"
                                    options={
                                        filterOptions.employerVerificationStatuses
                                    }
                                    value={statusFirmy}
                                    onValueChange={
                                        setEmployerVerificationStatus
                                    }
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Typ umowy"
                                    placeholder="Typ umowy"
                                    options={filterOptions.jobContractTypes}
                                    value={typUmowy}
                                    onValueChange={setJobContractType}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Tryb pracy"
                                    placeholder="Tryb pracy"
                                    options={filterOptions.jobWorkModes}
                                    value={trybPracy}
                                    onValueChange={setJobWorkMode}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Doświadczenie"
                                    placeholder="Doświadczenie"
                                    options={filterOptions.jobExperienceLevels}
                                    value={doswiadczenie}
                                    onValueChange={setJobExperienceLevel}
                                    containerClassName="w-full"
                                />

                                <SingleSelect
                                    label="Wynagrodzenie"
                                    placeholder="Wynagrodzenie"
                                    options={filterOptions.jobSalaryRanges}
                                    value={wynagrodzenie}
                                    onValueChange={setJobSalaryRange}
                                    containerClassName="w-full"
                                />
                            </>
                        )}
                    </>
                }
            >
                {showMaterialFilters && (
                    <>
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
                            label="Typ materiału"
                            placeholder="Typ materiału"
                            showLabel={false}
                            options={filterOptions.materialTypes}
                            value={typMaterialu}
                            onValueChange={setMaterialType}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />
                    </>
                )}

                {showLegalUpdateFilters && (
                    <>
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
                            label="Zakres aktualności"
                            placeholder="Zakres"
                            showLabel={false}
                            options={filterOptions.legalScopes}
                            value={zakres}
                            onValueChange={setLegalScope}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />
                    </>
                )}

                {showJobOfferFilters && (
                    <>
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
                            label="Typ pracy"
                            placeholder="Typ pracy"
                            showLabel={false}
                            options={filterOptions.jobOfferTypes}
                            value={typPracy}
                            onValueChange={setJobOfferType}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />
                    </>
                )}

                <SingleSelect
                    label="Sortowanie"
                    placeholder="Sortuj"
                    showLabel={false}
                    options={sortOptions}
                    value={sortowanie}
                    onValueChange={setSort}
                    showClearOption={false}
                    containerClassName="min-w-0 flex-1 md:max-w-56"
                    triggerClassName="min-w-0 overflow-hidden"
                />
            </EntitySearchFilters>
        </div>
    );
};
