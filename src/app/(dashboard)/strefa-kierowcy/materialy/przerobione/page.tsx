import Link from 'next/link';

import { CheckCircle2 } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { DriverZonePagination } from '../../components/DriverZonePagination';
import { DriverZoneSection } from '../../components/DriverZoneSection';
import { getCompletedDriverZoneMaterials } from '../../lib/api';
import { loadDriverZoneSearchParams } from '../../lib/searchParams';
import { getDriverZoneSectionByKind } from '../../lib/utils';

export const metadata = privatePageMetadata(
    'Przerobione materiały',
    'Wracaj do materiałów, które masz już za sobą, i utrwalaj najważniejsze informacje.',
);
interface CompletedMaterialsPageProps {
    searchParams: Promise<SearchParams>;
}

const CompletedMaterialsPage = async ({
    searchParams,
}: CompletedMaterialsPageProps) => {
    const { limit, offset } = await loadDriverZoneSearchParams(searchParams);
    const section = getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL');
    const posts = await getCompletedDriverZoneMaterials({ limit, offset });

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={CheckCircle2}
                title="Przerobione materiały"
                description="Materiały edukacyjne oznaczone jako przerobione. Wpisy wycofane z publikacji nie pojawiają się na tej liście."
                iconColor="green"
                backLinkHref={driverZoneRoutes.educationalMaterials.format()}
                backLinkText="Wróć do materiałów"
            >
                <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline">
                        <Link
                            href={driverZoneRoutes.savedEducationalMaterials.format()}
                        >
                            Moja lista
                        </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                        <Link
                            href={driverZoneRoutes.educationalMaterials.format()}
                        >
                            Przeglądaj materiały
                        </Link>
                    </Button>
                </div>
            </DashboardHeader>

            <DriverZoneSection
                section={section}
                posts={posts.items}
                showHeader={false}
                emptyTitle="Brak przerobionych materiałów"
                emptyDescription="Oznacz materiał jako przerobiony z listy albo szczegółów wpisu, żeby śledzić postęp nauki."
            />

            <DriverZonePagination totalItems={posts.totalCount} />
        </div>
    );
};

export default CompletedMaterialsPage;
