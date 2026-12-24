/** The product name is provisional; `validate-brand.mjs` fails on a literal reintroducing it. */
export const BRAND_NAME = 'Drively';

/** The technical form: cookie names, storage keys, the deep-link scheme, the mail domain. */
export const BRAND_SLUG = 'drively';

/** Reserved for examples, so mail to it reaches nobody; the .pl domain belongs to someone else. */
export const BRAND_DOMAIN = `${BRAND_SLUG}.example`;
export const BRAND_EMAIL = `kontakt@${BRAND_DOMAIN}`;
export const BRAND_ORIGIN = `https://${BRAND_DOMAIN}`;

/**
 * A natural person, not a company. The demo names the city only; a public launch needs the full
 * address here, because art. 5(2) of the e-services Act asks for it.
 */
export const OPERATOR_NAME = 'Krzysztof Kozakiewicz';
export const OPERATOR_ADDRESS = 'Warszawa';
export const OPERATOR_IDENTITY = `${OPERATOR_NAME}, ${OPERATOR_ADDRESS}`;
