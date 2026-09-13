import { redirect } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';

import { BRAND_NAME } from '@/lib/brand';
import { authRoutes, dashboardRoutes } from '@/lib/routes';
import { authPageMetadata } from '@/lib/seo/metadata';
import { getCurrentUser } from '@/server';

import { AuthScreen } from '../components/AuthScreen';
import { LegalReconsentCard } from './components/LegalReconsentCard';
import { describePendingDocuments } from './lib/documents';

export const dynamic = 'force-dynamic';

export const metadata = authPageMetadata(
    'Zgody',
    `Zaakceptuj aktualny regulamin i politykę prywatności ${BRAND_NAME}.`,
);

const LegalReconsentPage = async () => {
    const profile = await getCurrentUser();
    if (!profile) {
        redirect(authRoutes.login.format());
    }

    const documents = describePendingDocuments(profile.pendingLegalDocuments);
    // Nothing owed means nobody sent them here, so the screen has no question to
    // ask. Rendering an empty card would be a dead end with a button on it.
    if (documents.length === 0) {
        redirect(dashboardRoutes.home.format());
    }

    return (
        <AuthScreen>
            <LogoLink />

            <LegalReconsentCard documents={documents} />
        </AuthScreen>
    );
};

export default LegalReconsentPage;
