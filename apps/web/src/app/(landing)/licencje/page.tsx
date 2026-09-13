import { Code2 } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { BRAND_NAME } from '@/lib/brand';
import { legalRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { LegalDocument } from '../components/legal/LegalDocument';
import { licensesMeta, licensesSections } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Licencje open source',
    description: `Biblioteki open source, których kod ${BRAND_NAME} wysyła do przeglądarki, i licencje, na których je udostępniamy.`,
    canonical: legalRoutes.openSourceLicenses.format(),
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
