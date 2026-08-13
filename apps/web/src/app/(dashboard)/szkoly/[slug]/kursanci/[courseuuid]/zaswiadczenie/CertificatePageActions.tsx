import { PrintPageActions } from '../components/PrintPageActions';

export const CertificatePageActions = ({ backHref }: { backHref: string }) => (
    <PrintPageActions
        chromeAttr="data-certificate-print-chrome"
        title="Zaświadczenie o ukończeniu szkolenia"
        description="Ustawa dopuszcza elektroniczną dokumentację kursu z wyłączeniem zaświadczenia, ten wydruk jest formą, którą kursant otrzymuje."
        backHref={backHref}
    />
);
