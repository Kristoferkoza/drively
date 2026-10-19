import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolLessonDocumentationExportPayload } from '../../../../lib/api/lesson-documentation';
import { DocumentationPrintPage } from '../../../../shared/components/DocumentationPrintPage';
import {
    readLessonReturnParam,
    resolveLessonReturnHref,
} from '../../../lib/lesson-return';
import { LessonDocumentationPrintDocument } from '../../../nadchodzace/components/lesson-documentation/LessonDocumentationPrintDocument';
import { LESSON_DOCUMENTATION_PRINT_ROUTE_STYLES } from './lesson-documentation-print-route-styles';

export const metadata = privatePageMetadata(
    'Wydruk dokumentacji jazdy',
    'Przygotuj czytelny wydruk dokumentacji wybranej lekcji praktycznej.',
);
interface LessonDocumentationPrintPageProps {
    params: Promise<{ slug: string; lessonUuid: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const LessonDocumentationPrintPage = async ({
    params,
    searchParams,
}: LessonDocumentationPrintPageProps) => {
    const { slug, lessonUuid } = await params;
    const backHref = resolveLessonReturnHref(
        slug,
        readLessonReturnParam(await searchParams),
    );

    return (
        <DocumentationPrintPage
            record={await getSchoolLessonDocumentationExportPayload(
                slug,
                lessonUuid,
            )}
            titleLevel={2}
            backHref={backHref}
            backLabel="Wróć do lekcji"
            missingTitle="Dokumentacja lekcji jazdy"
            missingMessage="Nie znaleziono dokumentacji tej lekcji do wydruku. Wydruk jest dostępny dopiero po zakończeniu jazdy."
            routeStyles={LESSON_DOCUMENTATION_PRINT_ROUTE_STYLES}
            printTitle="Widok wydruku dokumentacji lekcji"
            printDescription="Ten ekran pokazuje wyłącznie oficjalną dokumentację lekcji, bez notatek instruktorskich i prywatnych zapisków."
        >
            {(payload) => (
                <LessonDocumentationPrintDocument
                    payload={payload}
                    className="lesson-documentation-print-page-document rounded-lg border bg-white p-6"
                />
            )}
        </DocumentationPrintPage>
    );
};

export default LessonDocumentationPrintPage;
