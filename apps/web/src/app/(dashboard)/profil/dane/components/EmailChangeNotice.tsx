import { BRAND_EMAIL } from '@/lib/brand';

// Self-service e-mail change is out of scope (the address doubles as the login),
// so the message names the one channel that exists instead of stating a bare
// restriction.
export const EmailChangeNotice = () => (
    <>
        Adresu e-mail nie da się na razie zmienić samodzielnie. Napisz do nas na{' '}
        <a
            href={`mailto:${BRAND_EMAIL}`}
            // An address inside a sentence: padding it would stretch the line
            // it sits in, so the reach grows around it instead.
            className="text-primary-text relative underline-offset-4 hover:underline max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-[14px] max-sm:after:content-['']"
        >
            {BRAND_EMAIL}
        </a>
        , a pomożemy zmienić adres.
    </>
);
