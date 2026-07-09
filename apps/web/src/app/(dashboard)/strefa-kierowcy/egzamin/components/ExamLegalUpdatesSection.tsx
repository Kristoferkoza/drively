import Link from 'next/link';

import { Button } from '@/components/ui/button';

import { DriverZoneSection } from '../../components/DriverZoneSection';
import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZoneSectionByKind } from '../../lib/utils';

interface ExamLegalUpdatesSectionProps {
    legalUpdates: DriverZonePost[];
    legalUpdatesHref: string;
}

export const ExamLegalUpdatesSection = ({
    legalUpdates,
    legalUpdatesHref,
}: ExamLegalUpdatesSectionProps) => {
    if (legalUpdates.length === 0) {
        return null;
    }

    return (
        <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">
                        Aktualności ważne przed egzaminem
                    </h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Komunikaty prawne i organizacyjne oznaczone jako ważne
                        dla kursantów.
                    </p>
                </div>
                <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="sm:w-auto"
                >
                    <Link href={legalUpdatesHref}>Zobacz wszystkie</Link>
                </Button>
            </div>
            <DriverZoneSection
                section={getDriverZoneSectionByKind('LEGAL_UPDATE')}
                posts={legalUpdates}
                showHeader={false}
            />
        </section>
    );
};
