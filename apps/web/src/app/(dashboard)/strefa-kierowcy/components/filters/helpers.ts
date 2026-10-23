import { safeGet } from '@/utils/safe-get';

import type { DriverZonePostKind } from '../../lib/schemas';
import { SHEET_FILTER_FIELDS } from './options';
import type { DriverZoneFilterValues } from './types';

export const getSheetFilterFields = (kind: DriverZonePostKind) =>
    safeGet(SHEET_FILTER_FIELDS, kind) ?? [];

const getSheetFilterKeys = (kind: DriverZonePostKind) =>
    getSheetFilterFields(kind).map((field) => field.key);

export const getActiveSheetFiltersCount = (
    values: DriverZoneFilterValues,
    kind: DriverZonePostKind,
) => getSheetFilterKeys(kind).filter((key) => safeGet(values, key)).length;

export const getSheetFiltersClearPatch = (
    kind: DriverZonePostKind,
): Partial<DriverZoneFilterValues> =>
    Object.fromEntries(getSheetFilterKeys(kind).map((key) => [key, '']));
