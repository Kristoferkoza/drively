import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { FinancesAreaShell } from '../components/FinancesAreaShell';
import { CourseOfferDialog } from './components/CourseOfferDialog';
import { CourseOffersList } from './components/CourseOffersList';
import { getSchoolCourseOffers } from './lib/api';

export const metadata = privatePageMetadata(
    'Cennik szkoły',
    'Zarządzaj cenami kursów, usług i dodatków oferowanych przez szkołę jazdy.',
);
const PricingPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['pricing:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const { canManagePricing } = access;

    const [offers, categories] = await Promise.all([
        getSchoolCourseOffers(slug),
        getLicenseCategories(),
    ]);

    return (
        <FinancesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <div className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <h2 className="font-heading text-xl font-bold tracking-tight">
                            Cennik kursów
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            Zarządzaj kursami, wariantami, promocjami i
                            dodatkami dostępnymi przy zapisie na kurs.
                        </p>
                    </div>

                    {canManagePricing && (
                        <CourseOfferDialog
                            schoolSlug={slug}
                            triggerLabel="Nowa oferta"
                            categories={categories}
                        />
                    )}
                </div>

                <CourseOffersList
                    schoolSlug={slug}
                    offers={offers}
                    canManagePricing={canManagePricing}
                    categories={categories}
                />
            </div>
        </FinancesAreaShell>
    );
};

export default PricingPage;
