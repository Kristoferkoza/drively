import { GraduationCap } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { BRAND_NAME } from '@/lib/brand';
import { legalRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { LegalDocument } from '../components/legal/LegalDocument';
import { courseTermsMeta, courseTermsSections } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Warunki uczestnictwa w kursie',
    description: `Sprawdź, co obejmuje kurs prawa jazdy kupiony przez ${BRAND_NAME}, jak umawiać i odwoływać jazdy oraz jak wygląda rezygnacja.`,
    canonical: legalRoutes.courseTerms.format(),
});
const CourseTermsPage = () => {
    return (
        <LegalDocument
            meta={courseTermsMeta}
            iconSlot={<SignTile icon={GraduationCap} size="lg" />}
            sections={courseTermsSections}
        />
    );
};

export default CourseTermsPage;
