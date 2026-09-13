import { ScrollText } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { BRAND_NAME } from '@/lib/brand';
import { legalRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { LegalDocument } from '../components/legal/LegalDocument';
import { termsMeta, termsSections } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Regulamin',
    description: `Poznaj zasady korzystania z ${BRAND_NAME} dla kursantów, instruktorów i szkół jazdy.`,
    canonical: legalRoutes.terms.format(),
});
const TermsPage = () => {
    return (
        <LegalDocument
            meta={termsMeta}
            iconSlot={<SignTile icon={ScrollText} size="lg" />}
            sections={termsSections}
        />
    );
};

export default TermsPage;
