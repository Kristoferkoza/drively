import { Receipt } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { legalRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { LegalDocument } from '../components/legal/LegalDocument';
import { refundsMeta, refundsSections } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Polityka zwrotów i rezygnacji',
    description:
        'Kiedy możesz odstąpić od umowy w 14 dni, ile odzyskujesz po rozpoczęciu szkolenia i w jakim terminie realizujemy zwrot.',
    canonical: legalRoutes.refunds.format(),
});

const RefundsPolicyPage = () => {
    return (
        <LegalDocument
            meta={refundsMeta}
            iconSlot={<SignTile icon={Receipt} size="lg" />}
            sections={refundsSections}
        />
    );
};

export default RefundsPolicyPage;
