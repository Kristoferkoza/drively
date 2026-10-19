import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolEnrollmentDocumentationCard } from '../../../../lib/api/lesson-documentation';
import { DocumentationPrintPage } from '../../../../shared/components/DocumentationPrintPage';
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

    return (
        <DocumentationPrintPage
            record={await getSchoolEnrollmentDocumentationCard(
                slug,
                courseuuid,
            )}
            titleLevel={1}
            backHref={schoolRoutes.studentTab.format({
                schoolSlug: slug,
                courseUuid: courseuuid,
                tab: 'formalnosci',
            })}
            backLabel="Wróć do kursanta"
            missingTitle="Zbiorcza dokumentacja jazd kursanta"
            missingMessage="Nie znaleziono tego kursu w szkole, więc nie można pokazać dokumentacji. Wróć do listy kursantów i otwórz kurs jeszcze raz."
            routeStyles={ENROLLMENT_DOCUMENTATION_CARD_PRINT_ROUTE_STYLES}
            printTitle="Widok wydruku dokumentacji jazd kursanta"
            printDescription="Ten ekran pokazuje zbiorczy dokument oficjalnej dokumentacji jazd, gotowy do wydruku lub zapisu jako PDF."
        >
            {(card) => (
                <EnrollmentDocumentationCardDocument
                    card={card}
                    // The filed document is a surface, a sibling of the toolbar, so
                    // it takes the surface radius: the inner-box step made two boxes
                    // of the same rank round differently.
                    className="rounded-lg border bg-white p-6"
                />
            )}
        </DocumentationPrintPage>
    );
};

export default EnrollmentDocumentationCardPrintPage;
