import { PrintPageActions } from '../../components/PrintPageActions';

export const EnrollmentDocumentationCardPrintPageActions = ({
    backHref,
}: {
    backHref: string;
}) => (
    <PrintPageActions
        title="Widok wydruku dokumentacji jazd kursanta"
        description="Ten ekran pokazuje zbiorczy dokument oficjalnej dokumentacji jazd, gotowy do wydruku lub zapisu jako PDF."
        backHref={backHref}
    />
);
