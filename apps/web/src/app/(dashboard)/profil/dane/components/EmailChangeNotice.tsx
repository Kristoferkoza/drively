import { BRAND_EMAIL } from '@/lib/brand';

// Self-service e-mail change is out of scope (the address doubles as the login),
// so the message names the one channel that exists instead of stating a bare
// restriction.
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
