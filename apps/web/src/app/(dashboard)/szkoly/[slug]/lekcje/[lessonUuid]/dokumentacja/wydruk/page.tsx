import Link from 'next/link';

import { AlertCircle } from 'lucide-react';

import { EmptyStateAction } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';
import { Heading } from '@/components/Heading';
import { PrintPageActions } from '@/components/PrintPageActions';
import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';

import { getSchoolLessonDocumentationExportPayload } from '../../../../lib/api';
import { LessonDocumentationPrintDocument } from '../../../nadchodzace/components/lesson-documentation/LessonDocumentationPrintDocument';
import { LESSON_DOCUMENTATION_PRINT_ROUTE_STYLES } from './lesson-documentation-print-route-styles';

export const metadata = privatePageMetadata(
    'Wydruk dokumentacji jazdy',
    'Przygotuj czytelny wydruk dokumentacji wybranej lekcji praktycznej.',
);
interface LessonDocumentationPrintPageProps {
    params: Promise<{ slug: string; lessonUuid: string }>;
}

const LessonDocumentationPrintPage = async ({
    params,
}: LessonDocumentationPrintPageProps) => {
    const { slug, lessonUuid } = await params;
    const backHref = schoolRoutes.lessonTab.format({
        schoolSlug: slug,
        tab: 'nadchodzace',
    });
    const exportPayload = await getSchoolLessonDocumentationExportPayload(
        slug,
        lessonUuid,
    );

    // Missing permission and missing entry are two different pieces of
    // information.
    if (isForbidden(exportPayload)) {
        return (
            <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
                <ForbiddenState
                    description="Wydruk dokumentacji wymaga uprawnień do dokumentacji lekcji. Jeśli go potrzebujesz, poproś właściciela lub biuro."
                    action={
                        <EmptyStateAction href={backHref} variant="outline">
                            Wróć do lekcji
                        </EmptyStateAction>
                    }
                />
            </main>
        );
    }

    if (!exportPayload) {
        return (
            <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
                <Heading level={2} size="lg">
                    Dokumentacja lekcji jazdy
                </Heading>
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
                            Nie udało się przygotować widoku wydruku, wpis
                            dokumentacji dla tej lekcji nie istnieje.
                        </p>
                    </div>
                </div>
                <Button asChild variant="outline">
                    <Link href={backHref}>Wróć do lekcji</Link>
                </Button>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
            <style>{LESSON_DOCUMENTATION_PRINT_ROUTE_STYLES}</style>
            <PrintPageActions
                titleAs="h2"
                title="Widok wydruku dokumentacji lekcji"
                description="Ten ekran pokazuje wyłącznie oficjalną dokumentację lekcji, bez notatek instruktorskich i prywatnych zapisków."
                backHref={backHref}
                backLabel="Wróć do lekcji"
            />
            <LessonDocumentationPrintDocument
                payload={exportPayload}
                className="lesson-documentation-print-page-document rounded-lg border bg-white p-6"
            />
        </main>
    );
};

export default LessonDocumentationPrintPage;
