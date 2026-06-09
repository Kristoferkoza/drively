import type { Metadata } from 'next';
import Link from 'next/link';

import { ArrowRight, Scale } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

import { DriverZoneMaterialComparison } from '../../components/DriverZoneMaterialComparison';
import { DriverZoneModerationInfo } from '../../components/DriverZoneModerationInfo';
import { getDriverZonePosts } from '../../lib/api';
import type { DriverZonePost } from '../../lib/schemas';

export const metadata: Metadata = {
    title: 'Porównywarka materiałów - Strefa kierowcy',
    description:
        'Porównanie płatnych i freemium materiałów edukacyjnych według ceny, typu, autora, oceny, zakresu i czasu pracy.',
};

const paidMaterialsHref = appendQueryString(
    driverZoneRoutes.educationalMaterials.format(),
    new URLSearchParams({ typCeny: 'PAID', sortowanie: 'HIGHEST_RATED' }),
);

const freemiumMaterialsHref = appendQueryString(
    driverZoneRoutes.educationalMaterials.format(),
    new URLSearchParams({ typCeny: 'FREEMIUM', sortowanie: 'HIGHEST_RATED' }),
);

const comparisonMaterialsHref = appendQueryString(
    driverZoneRoutes.educationalMaterials.format(),
    new URLSearchParams({
        tag: 'porownywarka-materialow',
        sortowanie: 'HIGHEST_RATED',
    }),
);

const uniqueMaterials = (materials: DriverZonePost[]): DriverZonePost[] => {
    const seen = new Set<string>();

    return materials.filter((material) => {
        if (seen.has(material.uuid)) return false;

        seen.add(material.uuid);
        return true;
    });
};

const sortMaterialsForComparison = (materials: DriverZonePost[]) =>
    [...materials].sort((first, second) => {
        if (first.ratingAverage !== second.ratingAverage) {
            return second.ratingAverage - first.ratingAverage;
        }

        if (first.ratingCount !== second.ratingCount) {
            return second.ratingCount - first.ratingCount;
        }

        const firstPrice = first.priceAmount ?? Number.POSITIVE_INFINITY;
        const secondPrice = second.priceAmount ?? Number.POSITIVE_INFINITY;

        return firstPrice - secondPrice;
    });

export default async function DriverZoneMaterialComparisonPage() {
    const [comparisonMaterials, paidMaterials, freemiumMaterials] =
        await Promise.all([
            getDriverZonePosts({
                kind: 'EDUCATIONAL_MATERIAL',
                tag: 'porownywarka-materialow',
                sort: 'HIGHEST_RATED',
                limit: 8,
                offset: 0,
            }),
            getDriverZonePosts({
                kind: 'EDUCATIONAL_MATERIAL',
                priceType: 'PAID',
                sort: 'HIGHEST_RATED',
                limit: 6,
                offset: 0,
            }),
            getDriverZonePosts({
                kind: 'EDUCATIONAL_MATERIAL',
                priceType: 'FREEMIUM',
                sort: 'HIGHEST_RATED',
                limit: 6,
                offset: 0,
            }),
        ]);

    const materials = sortMaterialsForComparison(
        uniqueMaterials([
            ...comparisonMaterials.items,
            ...paidMaterials.items,
            ...freemiumMaterials.items,
        ]),
    ).slice(0, 8);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Scale}
                title="Porównywarka materiałów"
                description="Zestaw płatne i freemium materiały edukacyjne według ceny, typu, autora, oceny, zakresu oraz czasu pracy przed zakupem lub przejściem do oferty."
                iconColor="purple"
                backLinkHref={driverZoneRoutes.tools.format()}
                backLinkText="Wróć do narzędzi"
            >
                <Button asChild size="sm" variant="outline">
                    <Link href={driverZoneRoutes.educationalMaterials.format()}>
                        Wszystkie materiały
                    </Link>
                </Button>
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <Card>
                <CardHeader className="space-y-2">
                    <h2 className="text-xl font-bold">
                        Jak czytać porównanie?
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Porównywarka nie ocenia, który materiał będzie najlepszy
                        dla każdego kursanta. Pomaga szybko zobaczyć różnice w
                        cenie, czasie pracy, formacie, autorze i wiarygodności
                        oferty.
                    </p>
                </CardHeader>
                <CardContent className="flex flex-col gap-2 sm:flex-row">
                    <Button asChild size="sm" variant="outline">
                        <Link href={paidMaterialsHref}>
                            Płatne materiały
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                        <Link href={freemiumMaterialsHref}>
                            Freemium
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                        <Link href={comparisonMaterialsHref}>
                            Materiały z porównywarki
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                </CardContent>
            </Card>

            <DriverZoneMaterialComparison materials={materials} />
        </div>
    );
}
