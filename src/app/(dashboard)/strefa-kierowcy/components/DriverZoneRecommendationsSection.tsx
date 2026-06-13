import Link from 'next/link';

import {
    ArrowRight,
    BriefcaseBusiness,
    FileText,
    GraduationCap,
} from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import type {
    DriverZoneRecommendationSection as DriverZoneRecommendationSectionData,
} from '../lib/schemas';
import { DriverZonePostCard } from './DriverZonePostCard';

interface DriverZoneRecommendationsSectionProps {
    section: DriverZoneRecommendationSectionData;
}

const getSectionIcon = (
    sectionId: DriverZoneRecommendationSectionData['id'],
) => {
    switch (sectionId) {
        case 'MATERIALS':
            return GraduationCap;
        case 'JOB_OFFERS':
            return BriefcaseBusiness;
        case 'LEGAL_UPDATES':
            return FileText;
        default: {
            const _exhaustive: never = sectionId;
            return _exhaustive;
        }
    }
};

const getSectionHref = (
    sectionId: DriverZoneRecommendationSectionData['id'],
) => {
    switch (sectionId) {
        case 'MATERIALS':
            return driverZoneRoutes.educationalMaterials.format();
        case 'JOB_OFFERS':
            return driverZoneRoutes.jobOffers.format();
        case 'LEGAL_UPDATES':
            return driverZoneRoutes.legalUpdates.format();
        default: {
            const _exhaustive: never = sectionId;
            return _exhaustive;
        }
    }
};

export const DriverZoneRecommendationsSection = ({
    section,
}: DriverZoneRecommendationsSectionProps) => {
    const Icon = getSectionIcon(section.id);
    const href = getSectionHref(section.id);

    return (
        <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                    <BgIcon icon={Icon} color="green" />
                    <div className="space-y-1">
                        <h2 className="text-xl font-bold text-balance">
                            {section.title}
                        </h2>
                        <p className="text-muted-foreground max-w-3xl text-sm text-balance">
                            {section.description}
                        </p>
                        <p className="text-muted-foreground text-sm">
                            {section.reason}
                        </p>
                    </div>
                </div>

                <Button asChild variant="outline" size="sm">
                    <Link href={href}>
                        Zobacz całą sekcję
                        <ArrowRight
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </Link>
                </Button>
            </div>

            {section.items.length > 0 ? (
                <div className="grid gap-4 lg:grid-cols-3">
                    {section.items.map((post) => (
                        <DriverZonePostCard key={post.uuid} post={post} />
                    ))}
                </div>
            ) : (
                <EmptyState
                    title={section.emptyTitle}
                    description={section.emptyDescription}
                    icon={Icon}
                    variant="compact"
                />
            )}
        </section>
    );
};
