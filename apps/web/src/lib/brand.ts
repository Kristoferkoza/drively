/** The product name is provisional; `validate-brand.mjs` fails on a literal reintroducing it. */
export const BRAND_NAME = 'Drively';

/** The technical form: cookie names, storage keys, the deep-link scheme, the mail domain. */
export const BRAND_SLUG = 'drively';

export const BRAND_DOMAIN = `${BRAND_SLUG}.pl`;
export const BRAND_EMAIL = `kontakt@${BRAND_DOMAIN}`;
export const BRAND_ORIGIN = `https://${BRAND_DOMAIN}`;

/** A natural person, not a company: art. 5(2) of the e-services Act asks for a name and a residence. */
export const OPERATOR_NAME = 'Krzysztof Kozakiewicz';
export const OPERATOR_ADDRESS = 'Warszawa';
export const OPERATOR_IDENTITY = `${OPERATOR_NAME}, ${OPERATOR_ADDRESS}`;
