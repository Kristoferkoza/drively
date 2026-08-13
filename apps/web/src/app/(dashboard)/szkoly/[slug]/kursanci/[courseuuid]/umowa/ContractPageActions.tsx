import { PrintPageActions } from '../components/PrintPageActions';

export const ContractPageActions = ({ backHref }: { backHref: string }) => (
    <PrintPageActions
        chromeAttr="data-contract-print-chrome"
        title="Umowa o szkolenie"
        description="Ustawa nie wymaga pisemnej umowy, ten dokument porządkuje to, co szkoła i kursant i tak ustalili. Wydruk podpisują obie strony."
        backHref={backHref}
    />
);
