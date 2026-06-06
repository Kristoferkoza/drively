import Link from 'next/link';

import { Plus } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import {
    getDriverZonePostFilterOptions,
    getDriverZonePosts,
} from '../lib/api';
import type { DriverZonePostKind } from '../lib/schemas';
import { loadDriverZoneSearchParams } from '../lib/searchParams';
import { getDriverZoneSectionByKind } from '../lib/utils';
import { DriverZoneFilters } from './DriverZoneFilters';
import { DriverZoneModerationInfo } from './DriverZoneModerationInfo';
import { DriverZonePagination } from './DriverZonePagination';
import { DriverZoneSection } from './DriverZoneSection';

interface DriverZoneKindPageProps {
    kind: DriverZonePostKind;
    searchParams: Promise<SearchParams>;
}

export const DriverZoneKindPage = async ({
    kind,
    searchParams,
}: DriverZoneKindPageProps) => {
    const section = getDriverZoneSectionByKind(kind);
    const { szukaj, kategoria, tag, miasto, limit, offset } =
        await loadDriverZoneSearchParams(searchParams);
    const hasActiveFilters = Boolean(szukaj || kategoria || tag || miasto);
    const [posts, filterOptions] = await Promise.all([
        getDriverZonePosts({
            kind: section.kind,
            search: szukaj,
            licenseCategory: kategoria,
            tag,
            city: miasto,
            limit,
            offset,
        }),
        getDriverZonePostFilterOptions(section.kind),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={section.icon}
                title={section.title}
                description={section.detailsDescription}
                iconColor={section.color}
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                {kind === 'EDUCATIONAL_MATERIAL' && (
                    <Button asChild size="sm">
                        <Link
                            href={driverZoneRoutes.educationalMaterialSubmission.format()}
                        >
                            <Plus
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Zgłoś materiał
                        </Link>
                    </Button>
                )}
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <DriverZoneFilters filterOptions={filterOptions} />

            <DriverZoneSection
                section={section}
                posts={posts.items}
                showHeader={false}
                emptyTitle={
                    hasActiveFilters
                        ? 'Brak wpisów pasujących do filtrów'
                        : section.emptyTitle
                }
                emptyDescription={
                    hasActiveFilters
                        ? 'Zmień kryteria wyszukiwania albo wyczyść filtry, żeby zobaczyć więcej wpisów.'
                        : section.emptyDescription
                }
            />

            <DriverZonePagination totalItems={posts.totalCount} />
        </div>
    );
};
