import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { FinanceOfferPanel } from '../components/FinanceOfferPanel';

export const metadata = privatePageMetadata(
    'Oferta szkoły',
    'Ustawiaj ofertę kursów, usług i pakietów dostępnych dla kursantów szkoły jazdy.',
);
const FinanceOfferPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['finances:view', 'pricing:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    return (
        <FinanceOfferPanel
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        />
    );
};

export default FinanceOfferPage;
