import Link from 'next/link';

import { AlertCircle } from 'lucide-react';

import { EmptyStateAction } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';
import { PrintPageActions } from '@/components/PrintPageActions';
import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';

import { getSchoolEnrollmentDocumentationCard } from '../../../../lib/api';
import { EnrollmentDocumentationCardDocument } from './EnrollmentDocumentationCardDocument';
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

    // Missing permission and missing record are two different pieces of information.
    if (isForbidden(card)) {
        return (
            <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
                <ForbiddenState
                    titleAs="h1"
                    description="Podgląd dokumentacji jazd wymaga uprawnień do dokumentacji lekcji. Jeśli go potrzebujesz, poproś właściciela lub biuro."
                    action={
                        <EmptyStateAction href={backHref} variant="outline">
                            Wróć do kursanta
                        </EmptyStateAction>
                    }
                />
            </main>
        );
    }

    if (!card) {
        return (
            <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
                <h1 className="font-heading text-2xl font-bold">
                    Zbiorcza dokumentacja jazd kursanta
                </h1>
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
                            Nie udało się przygotować podglądu dokumentacji,
                            zapis dokumentacji dla tego kursu nie istnieje.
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
            <PrintPageActions
                title="Widok wydruku dokumentacji jazd kursanta"
                description="Ten ekran pokazuje zbiorczy dokument oficjalnej dokumentacji jazd, gotowy do wydruku lub zapisu jako PDF."
                backHref={backHref}
            />
            <EnrollmentDocumentationCardDocument
                card={card}
                // The filed document is a surface, a sibling of the toolbar, so
                // it takes the surface radius: the inner-box step made two boxes
                // of the same rank round differently.
                className="rounded-lg border bg-white p-6"
            />
        </main>
    );
};

export default EnrollmentDocumentationCardPrintPage;
