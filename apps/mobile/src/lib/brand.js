/**
 * Centralized brand identity, the mobile copy of it.
 *
 * The product name is provisional and will change, so a rename has to be one
 * edit here rather than a sweep through the screens. Every user-facing brand
 * reference and every brand-derived technical key reads from this file.
 *
 * CommonJS JavaScript rather than TypeScript on purpose. `app.config.ts` has to
 * read the same values, and Expo's config loader transpiles that one file and
 * then requires everything it imports through plain Node, which cannot load a
 * `.ts` module. A shared package is no better, because Metro resolves from the
 * app directory. `scripts/claude/validate-brand.mjs` is what keeps this file,
 * the web one and the backend one in agreement.
 */
const BRAND_NAME = 'Drively';

/**
 * The lowercase, ASCII-only form, used wherever the brand sits inside a
 * technical identifier instead of inside copy: the SecureStore keys and the URL
 * scheme the app is registered under. Keeping those derived means a rename
 * leaves no technical residue of the old name on the device.
 */
const BRAND_SLUG = 'drively';

const BRAND_EMAIL = `kontakt@${BRAND_SLUG}.example`;

module.exports = { BRAND_NAME, BRAND_SLUG, BRAND_EMAIL };
