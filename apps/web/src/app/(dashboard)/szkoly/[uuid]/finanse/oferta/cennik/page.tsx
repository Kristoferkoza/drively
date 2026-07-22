import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../../lib/access';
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
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const [{ canManagePricing }, offers, categories] = await Promise.all([
        getSchoolAccessOrNotFound(uuid, {
            requireCapabilitiesAny: ['pricing:view'],
        }),
        getSchoolCourseOffers(uuid),
        getLicenseCategories(),
    ]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <h3 className="text-xl font-bold">Cennik kursów</h3>
                    <p className="text-muted-foreground text-sm">
                        Zarządzaj kursami, wariantami, promocjami i dodatkami
                        dostępnymi przy zapisie na kurs.
                    </p>
                </div>

                {canManagePricing && (
                    <CourseOfferDialog
                        schoolUuid={uuid}
                        triggerLabel="Nowa oferta"
                        categories={categories}
                    />
                )}
            </div>

            <CourseOffersList
                schoolUuid={uuid}
                offers={offers}
                canManagePricing={canManagePricing}
                categories={categories}
            />
        </div>
    );
};

export default PricingPage;
