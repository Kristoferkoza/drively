import type { Metadata } from 'next';
import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { getDriverZonePosts } from '@/app/(dashboard)/strefa-kierowcy/lib/api';
import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';
import { getCurrentUserOptional } from '@/server/auth/user';

import { PublicGuideHeader } from '../components/PublicGuideHeader';
import { GuideLegalUpdatesSection } from '../components/guideSections';
import { getPublicDriverZonePosts } from '../lib/api';
import { AfterPassingMaterialsSections } from './components/AfterPassingMaterialsSections';
import { FreshDriverGlossarySection } from './components/FreshDriverGlossarySection';
import {
    freshDriverTerms,
    postExamLegalUpdatesHref,
} from './components/afterPassingGuideData';

export const metadata: Metadata = publicPageMetadata({
    title: 'Po zdaniu egzaminu - odbiór dokumentu, pierwsze kroki kierowcy',
    description:
        'Pierwsze kroki po zdanym egzaminie: odbiór prawa jazdy, pierwszy samochód, eksploatacja auta i bezpieczna jazda. Przewodnik bez zakładania konta.',
    canonical: driverZoneRoutes.afterPassing.format(),
});

const DriverZoneAfterPassingPage = async () => {
    // QA-DESIGN-050: same class as the other public driver-zone guides,
    // found while fixing them (not in the card's own file list).
    // `GuideLegalUpdatesSection` renders cards with save/complete buttons.
    const viewer = await getCurrentUserOptional();
    const legalUpdates = await (
        viewer ? getDriverZonePosts : getPublicDriverZonePosts
    )({
        kind: 'LEGAL_UPDATE',
        tag: 'po-egzaminie',
        sort: 'NEWEST',
        limit: 2,
        offset: 0,
    });

    return (
        <div className="space-y-6">
            <PublicGuideHeader
                title="Po zdaniu"
                description="Pierwsze kroki po zdanym egzaminie: odbiór dokumentu, pierwszy samochód, eksploatacja auta i bezpieczna jazda po kursie."
                action={{
                    href: driverZoneRoutes.legalUpdates.format(),
                    label: 'Wszystkie aktualności',
                }}
            />

            <GuideLegalUpdatesSection
                title="Formalności po egzaminie"
                description="Wpisy redakcyjne pomagające przejść od wyniku egzaminu do odbioru dokumentu i pierwszej jazdy."
                legalUpdates={legalUpdates.items}
                legalUpdatesHref={postExamLegalUpdatesHref}
            />

            <AfterPassingMaterialsSections />

            <Card variant="summary">
                <CardHeader className="space-y-2">
                    <p className="text-primary-text text-sm font-bold">
                        Nowe przepisy od 4 września 2026
                    </p>
                    <h2 className="text-xl font-bold">
                        Okres próbny świeżego kierowcy
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Pierwsze prawo jazdy kat. B wydane od 4 września 2026 r.
                        zaczyna się od okresu próbnego: zero alkoholu,
                        ostrzejsze zasady punktowe i łatwiejsze przedłużenie
                        albo cofnięcie uprawnień. Sprawdź, które daty dotyczą
                        Ciebie.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <Button
                            asChild
                            size="sm"
                            icon={ArrowRight}
                            iconPosition="end"
                        >
                            <Link
                                href={driverZoneRoutes.probationPeriod.format()}
                            >
                                Sprawdź swój okres próbny
                            </Link>
                        </Button>
                        <Button
                            asChild
                            size="sm"
                            variant="outline"
                            icon={ArrowRight}
                            iconPosition="end"
                        >
                            <Link
                                href={driverZoneRoutes.hazardTraining.format()}
                            >
                                Szkolenie po 12 punktach
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <FreshDriverGlossarySection items={freshDriverTerms} />
        </div>
    );
};

export default DriverZoneAfterPassingPage;
