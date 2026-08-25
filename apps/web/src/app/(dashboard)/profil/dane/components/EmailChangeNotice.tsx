import { BRAND_EMAIL } from '@/lib/brand';

// QA-WEB-088: the "can't change" message must name a real path forward, not
// just state the restriction. Self-service email change is out of scope here
// (email doubles as the login and touches auth broadly); this names the one
// channel that actually exists in the product today.
export const EmailChangeNotice = () => (
    <>
        Adresu e-mail nie da się na razie zmienić samodzielnie. Napisz do nas na{' '}
        <a
            href={`mailto:${BRAND_EMAIL}`}
            className="text-primary-text underline-offset-4 hover:underline"
        >
            {BRAND_EMAIL}
        </a>
        , a pomożemy zmienić adres.
    </>
);
