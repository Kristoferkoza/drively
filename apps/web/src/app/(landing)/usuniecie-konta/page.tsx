import { UserX } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { legalRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { LegalDocument } from '../components/legal/LegalDocument';
import { accountDeletionMeta, accountDeletionSections } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Usunięcie konta',
    description:
        'Jak trwale usunąć konto i co dzieje się z Twoimi danymi po usunięciu.',
    canonical: legalRoutes.accountDeletion.format(),
});

const AccountDeletionPage = () => {
    return (
        <LegalDocument
            meta={accountDeletionMeta}
            iconSlot={<SignTile icon={UserX} size="lg" />}
            sections={accountDeletionSections}
        />
    );
};

export default AccountDeletionPage;
