import { safeGet } from '@/utils/safe-get';

import type { DriverZonePostsParams } from '../../lib/api';
import type { DriverZonePostKind } from '../../lib/schemas';
import { driverZoneFilterParsers } from '../../lib/searchParams';
import type { DriverZoneFilterValues } from '../filters/types';

export type DriverZoneListSearchParams = DriverZoneFilterValues & {
    szukaj: string;
    limit: number;
    offset: number;
};

const FILTER_KEYS = Object.keys(driverZoneFilterParsers) as Array<
    keyof typeof driverZoneFilterParsers
>;

// Over the parser keys, not the whole object: the loader also hands over the
// page and its size, which are never empty and are not filters.
export const hasActiveDriverZoneListFilters = (
    params: DriverZoneListSearchParams,
) =>
    FILTER_KEYS.some((key) =>
        key === 'sortowanie'
            ? params.sortowanie !== 'NEWEST'
            : Boolean(safeGet(params, key)),
    );

export const buildDriverZoneListRequestParams = (
    kind: DriverZonePostKind,
    {
        szukaj,
        kategoria,
        aktualnoscTresci,
        tag,
        miasto,
        typMaterialu,
        tematNauki,
        etapKursu,
        poziomMaterialu,
        czasMaterialu,
        statusAutora,
        dataPublikacji,
        dataObowiazywania,
        dataWeryfikacji,
        zakres,
        poziomWplywu,
        alerty,
        sortowanie,
        limit,
        offset,
    }: DriverZoneListSearchParams,
): DriverZonePostsParams => ({
    kind,
    search: szukaj,
    licenseCategory: kategoria,
    contentFreshnessStatus: aktualnoscTresci,
    tag,
    city: miasto,
    materialType: typMaterialu,
    learningCategory: tematNauki,
    courseStage: etapKursu,
    materialDifficultyLevel: poziomMaterialu,
    materialDurationRange: czasMaterialu,
    authorVerificationStatus: statusAutora,
    publishedAtRange: dataPublikacji,
    effectiveFromRange: dataObowiazywania,
    lastVerifiedAtRange: dataWeryfikacji,
    legalScope: zakres,
    legalImpactLevel: poziomWplywu,
    legalAlertOnly: alerty === 'true',
    sort: sortowanie,
    limit,
    offset,
});
