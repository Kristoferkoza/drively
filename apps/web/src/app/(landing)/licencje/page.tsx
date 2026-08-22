import { Code2 } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { publicPageMetadata } from '@/lib/seo/metadata';

import { LegalDocument } from '../components/legal/LegalDocument';
import { licensesMeta, licensesSections } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Licencje open source',
    description:
        'Biblioteki open source, których kod Drively wysyła do przeglądarki, i licencje, na których je udostępniamy.',
    canonical: '/licencje',
});
const OpenSourceLicensesPage = () => {
    return (
        <LegalDocument
            meta={licensesMeta}
            iconSlot={<SignTile icon={Code2} size="lg" />}
            sections={licensesSections}
        />
    );
};

export default OpenSourceLicensesPage;
