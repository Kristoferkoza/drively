import { ScrollText } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { publicPageMetadata } from '@/lib/seo/metadata';

import { LegalDocument } from '../components/legal/LegalDocument';
import { regulaminMeta, regulaminSections } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Regulamin',
    description:
        'Poznaj zasady korzystania z Drivingo dla kursantów, instruktorów i szkół jazdy.',
    canonical: '/regulamin',
});
const RegulaminPage = () => {
    return (
        <LegalDocument
            meta={regulaminMeta}
            iconSlot={<SignTile icon={ScrollText} size="lg" />}
            sections={regulaminSections}
        />
    );
};

export default RegulaminPage;
