import { PrintPageActions } from '../../components/PrintPageActions';

export const ExamSheetPageActions = ({ backHref }: { backHref: string }) => (
    <PrintPageActions
        chromeAttr="data-exam-sheet-print-chrome"
        title="Arkusz egzaminu wewnętrznego"
        description="Dokument przebiegu egzaminu z miejscem na podpis egzaminatora i osoby szkolonej."
        backHref={backHref}
    />
);
