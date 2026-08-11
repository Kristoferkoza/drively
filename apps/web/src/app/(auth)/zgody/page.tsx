import { redirect } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';

import { authPageMetadata } from '@/lib/seo/metadata';
import { getCurrentUser } from '@/server';

import { LegalReconsentCard } from './components/LegalReconsentCard';
import { describePendingDocuments } from './lib/documents';

export const dynamic = 'force-dynamic';

export const metadata = authPageMetadata(
    'Zgody',
    'Zaakceptuj aktualny regulamin i politykę prywatności Drively.',
);

const LegalReconsentPage = async () => {
    const profile = await getCurrentUser();
    if (!profile) {
        redirect('/logowanie');
    }

    const documents = describePendingDocuments(profile.pendingLegalDocuments);
    // Nothing owed means nobody sent them here, so the screen has no question to
    // ask. Rendering an empty card would be a dead end with a button on it.
    if (documents.length === 0) {
        redirect('/strona-glowna');
    }

    return (
        <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-12 xl:px-20">
            <div className="mx-auto w-full max-w-md space-y-8">
                <LogoLink />

                <LegalReconsentCard documents={documents} />
            </div>
        </div>
    );
};

export default LegalReconsentPage;
