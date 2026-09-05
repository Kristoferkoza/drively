/**
 * Centralized brand identity.
 *
 * The product name is provisional - it will change. Keep all user-facing brand
 * references pointing here so a future rename is a single edit.
 */
export const BRAND_NAME = 'Drively';
export const BRAND_EMAIL = 'kontakt@drively.example';

/**
 * Who operates the platform and answers for the personal data on it (LEGAL-01).
 *
 * A natural person running no registered business, which is why this is a name
 * and a place of residence rather than a company, a registered office and a tax
 * number: none of those three exist. Art. 5(2) of the Act on providing services
 * by electronic means asks a natural person for exactly this, and it will not
 * take a virtual office instead, because that is not where anybody lives.
 *
 * Every legal document reads the identity from here, so the day this becomes a
 * company it is one edit. `legal-operator-identity.test.ts` fails on a document
 * that spells the identity out itself or still carries a blank to fill in.
 */
export const OPERATOR_NAME = 'Krzysztof Kozakiewicz';
export const OPERATOR_ADDRESS = 'Warszawa';
export const OPERATOR_IDENTITY = `${OPERATOR_NAME}, ${OPERATOR_ADDRESS}`;
