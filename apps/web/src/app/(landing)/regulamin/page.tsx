import { ScrollText } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { publicPageMetadata } from '@/lib/seo/metadata';

import { LegalDocument } from '../components/legal/LegalDocument';
import { termsMeta, termsSections } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Regulamin',
    description:
        'Poznaj zasady korzystania z Drively dla kursantów, instruktorów i szkół jazdy.',
    canonical: '/regulamin',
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
