import { PrintPageActions } from '../components/PrintPageActions';

export const TheorySchedulePageActions = ({
    backHref,
}: {
    backHref: string;
}) => (
    <PrintPageActions
        chromeAttr="data-theory-schedule-print-chrome"
        title="Harmonogram zajęć teoretycznych kursu"
        description="Dokument wymagany ustawą: terminy, miejsce i godziny zajęć teoretycznych tego kursu wraz z odnotowaną obecnością."
        backHref={backHref}
    />
);
