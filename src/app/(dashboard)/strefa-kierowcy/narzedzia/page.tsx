import type { Metadata } from 'next';
import Link from 'next/link';

import { Calculator, ClipboardList, Scale } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import { DriverZoneModerationInfo } from '../components/DriverZoneModerationInfo';
import { DriverZoneSection } from '../components/DriverZoneSection';
import { DriverZoneToolsPanel } from '../components/DriverZoneToolsPanel';
import { getDriverZonePosts } from '../lib/api';
import { getDriverZoneSectionByKind } from '../lib/utils';

export const metadata: Metadata = {
    title: 'Narzędzia - Strefa kierowcy',
    description:
        'Kalkulatory kosztów, interaktywna checklista, symulacja gotowości do egzaminu i generator pytań do instruktora.',
};

export default async function DriverZoneToolsPage() {
    const toolMaterials = await getDriverZonePosts({
        kind: 'EDUCATIONAL_MATERIAL',
        tag: 'narzedzia',
        sort: 'FEATURED',
        limit: 3,
        offset: 0,
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Calculator}
                title="Narzędzia"
                description="Kalkulatory, checklisty i szybkie generatory, które pomagają policzyć koszty, przygotować jazdy oraz sprawdzić gotowość przed egzaminem."
                iconColor="purple"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline">
                        <Link
                            href={driverZoneRoutes.materialComparison.format()}
                        >
                            <Scale
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Porównaj materiały
                        </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                        <Link
                            href={driverZoneRoutes.educationalMaterials.format()}
                        >
                            <ClipboardList
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Materiały edukacyjne
                        </Link>
                    </Button>
                </div>
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <DriverZoneToolsPanel />

            <DriverZoneSection
                section={getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL')}
                posts={toolMaterials.items}
                showHeader={false}
                emptyTitle="Brak materiałów narzędziowych"
                emptyDescription="Materiały oznaczone tagiem narzędzi pojawią się tutaj po publikacji."
            />
        </div>
    );
}
