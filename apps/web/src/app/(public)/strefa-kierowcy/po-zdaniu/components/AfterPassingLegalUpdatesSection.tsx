import Link from 'next/link';

import { Button } from '@/components/ui/button';

import { DriverZoneSection } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneSection';
import type { DriverZonePost } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import { getDriverZoneSectionByKind } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';

interface AfterPassingLegalUpdatesSectionProps {
    legalUpdates: DriverZonePost[];
    legalUpdatesHref: string;
    showPersonalActions?: boolean;
}

export const AfterPassingLegalUpdatesSection = ({
    legalUpdates,
    legalUpdatesHref,
    showPersonalActions,
}: AfterPassingLegalUpdatesSectionProps) => {
    if (legalUpdates.length === 0) {
        return null;
    }

    return (
        <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">
                        Formalności po egzaminie
                    </h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Wpisy redakcyjne pomagające przejść od wyniku egzaminu
                        do odbioru dokumentu i pierwszej jazdy.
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
                showPersonalActions={showPersonalActions}
                section={getDriverZoneSectionByKind('LEGAL_UPDATE')}
                posts={legalUpdates}
                showHeader={false}
            />
        </section>
    );
};
