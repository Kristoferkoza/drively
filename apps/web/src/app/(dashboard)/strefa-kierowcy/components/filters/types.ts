import type { inferParserType } from 'nuqs/server';

import type { DriverZoneFilterOption } from '../../lib/schemas';
import type { driverZoneFilterParsers } from '../../lib/searchParams';

export type DriverZoneFilterSetter = (value: string | null) => void;

// The names are the URL's, so they come from its parsers, not from a second list.
export type DriverZoneFilterValues = Omit<
    inferParserType<typeof driverZoneFilterParsers>,
    'szukaj'
>;

export interface DriverZoneFilterActions {
    onLicenseCategoryChange: DriverZoneFilterSetter;
    onContentFreshnessStatusChange: DriverZoneFilterSetter;
    onTagChange: DriverZoneFilterSetter;
    onCityChange: DriverZoneFilterSetter;
    onMaterialTypeChange: DriverZoneFilterSetter;
    onLearningCategoryChange: DriverZoneFilterSetter;
    onCourseStageChange: DriverZoneFilterSetter;
    onMaterialDifficultyLevelChange: DriverZoneFilterSetter;
    onMaterialDurationRangeChange: DriverZoneFilterSetter;
    onAuthorVerificationStatusChange: DriverZoneFilterSetter;
    onPublishedAtRangeChange: DriverZoneFilterSetter;
    onEffectiveFromRangeChange: DriverZoneFilterSetter;
    onLastVerifiedAtRangeChange: DriverZoneFilterSetter;
    onLegalScopeChange: DriverZoneFilterSetter;
    onLegalImpactLevelChange: DriverZoneFilterSetter;
    onLegalAlertOnlyChange: DriverZoneFilterSetter;
    onSortChange: DriverZoneFilterSetter;
}

export interface DriverZoneFilterVisibility {
    showMaterialFilters: boolean;
    showLegalUpdateFilters: boolean;
}

export type DriverZoneSortOptions = readonly DriverZoneFilterOption[];
