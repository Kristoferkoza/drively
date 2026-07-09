import Link from 'next/link';

import { BookmarkCheck } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { DriverZonePagination } from '../../components/DriverZonePagination';
import { DriverZoneSection } from '../../components/DriverZoneSection';
import { getSavedDriverZoneMaterials } from '../../lib/api';
import { loadDriverZoneSearchParams } from '../../lib/searchParams';
import { getDriverZoneSectionByKind } from '../../lib/utils';

export const metadata = privatePageMetadata(
    'Zapisane materiały',
    'Przeglądaj materiały dodane do listy i wracaj do nich wtedy, gdy są potrzebne.',
);
interface SavedMaterialsPageProps {
    searchParams: Promise<SearchParams>;
}

const SavedMaterialsPage = async ({
    searchParams,
}: SavedMaterialsPageProps) => {
    const { limit, offset } = await loadDriverZoneSearchParams(searchParams);
    const section = getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL');
    const posts = await getSavedDriverZoneMaterials({ limit, offset });

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={BookmarkCheck}
                title="Moja lista materiałów"
                description="Materiały edukacyjne zapisane na później. Wpisy wycofane z publikacji nie pojawiają się na tej liście."
                iconColor="blue"
                backLinkHref={driverZoneRoutes.educationalMaterials.format()}
                backLinkText="Wróć do materiałów"
            >
                <Button asChild size="sm" variant="outline">
                    <Link href={driverZoneRoutes.educationalMaterials.format()}>
                        Przeglądaj materiały
                    </Link>
                </Button>
            </DashboardHeader>

            <DriverZoneSection
                section={section}
                posts={posts.items}
                showHeader={false}
                emptyTitle="Brak zapisanych materiałów"
                emptyDescription="Zapisz materiał z listy albo szczegółów wpisu, żeby szybko wrócić do niego później."
            />

            <DriverZonePagination totalItems={posts.totalCount} />
        </div>
    );
};

export default SavedMaterialsPage;
