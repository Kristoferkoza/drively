import { ShieldCheck } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { publicPageMetadata } from '@/lib/seo/metadata';

import { LegalDocument } from '../components/legal/LegalDocument';
import { politykaMeta, politykaSections } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Polityka prywatności',
    description:
        'Sprawdź, jak Drivingo przetwarza i chroni dane osobowe użytkowników platformy.',
    canonical: '/polityka-prywatnosci',
});
const PolitykaPrywatnosciPage = () => {
    return (
        <LegalDocument
            meta={politykaMeta}
            iconSlot={<SignTile icon={ShieldCheck} size="lg" />}
            sections={politykaSections}
        />
    );
};

export default PolitykaPrywatnosciPage;
