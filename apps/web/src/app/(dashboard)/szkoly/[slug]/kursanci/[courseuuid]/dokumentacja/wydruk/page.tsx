import Link from 'next/link';

import { AlertCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolEnrollmentDocumentationCard } from '../../../../lib/api';
import { EnrollmentDocumentationCardDocument } from './EnrollmentDocumentationCardDocument';
import { EnrollmentDocumentationCardPrintPageActions } from './EnrollmentDocumentationCardPrintPageActions';
import { ENROLLMENT_DOCUMENTATION_CARD_PRINT_ROUTE_STYLES } from './enrollment-documentation-card-print-route-styles';

export const metadata = privatePageMetadata(
    'Podgląd dokumentacji jazd kursanta',
    'Sprawdź zbiorczy podgląd oficjalnej dokumentacji jazd wybranego kursanta.',
);

interface EnrollmentDocumentationCardPrintPageProps {
    params: Promise<{ slug: string; courseuuid: string }>;
}

const EnrollmentDocumentationCardPrintPage = async ({
    params,
}: EnrollmentDocumentationCardPrintPageProps) => {
    const { slug, courseuuid } = await params;
    const backHref = schoolRoutes.student.format({
        schoolSlug: slug,
        courseUuid: courseuuid,
    });
    const card = await getSchoolEnrollmentDocumentationCard(slug, courseuuid);

    if (!card) {
        return (
            <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
                <div
                    role="alert"
                    className="text-danger-text rounded-md border border-red-600/30 bg-red-600/10 p-4 text-sm"
                >
                    <div className="flex items-start gap-2">
                        <AlertCircle
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <p>
                            Nie udało się przygotować podglądu dokumentacji. Nie
                            masz dostępu do dokumentacji tego kursanta albo
                            zapis nie istnieje.
                        </p>
                    </div>
                </div>
                <Button asChild variant="outline">
                    <Link href={backHref}>Wróć do kursanta</Link>
                </Button>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
            <style>{ENROLLMENT_DOCUMENTATION_CARD_PRINT_ROUTE_STYLES}</style>
            <EnrollmentDocumentationCardPrintPageActions backHref={backHref} />
            <EnrollmentDocumentationCardDocument
                card={card}
                className="rounded-md border bg-white p-6 shadow-sm"
            />
        </main>
    );
};

export default EnrollmentDocumentationCardPrintPage;
