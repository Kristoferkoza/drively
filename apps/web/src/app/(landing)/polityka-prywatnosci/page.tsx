import { ShieldCheck } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { BRAND_NAME } from '@/lib/brand';
import { legalRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { LegalDocument } from '../components/legal/LegalDocument';
import { privacyPolicyMeta, privacyPolicySections } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Polityka prywatności',
    description: `Sprawdź, jak ${BRAND_NAME} przetwarza i chroni dane osobowe użytkowników platformy.`,
    canonical: legalRoutes.privacy.format(),
});
const PrivacyPolicyPage = () => {
    return (
        <LegalDocument
            meta={privacyPolicyMeta}
            iconSlot={<SignTile icon={ShieldCheck} size="lg" />}
            sections={privacyPolicySections}
        />
    );
};

export default PrivacyPolicyPage;
