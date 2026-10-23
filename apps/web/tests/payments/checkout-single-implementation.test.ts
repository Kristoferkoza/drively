import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

// Literal path relative to the runner's cwd (`apps/web`).
const SOURCE_ROOT = 'src';
const COURSE_LIB = 'src/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib';
const CHECKOUT_HOOKS = 'src/components/payments/checkout-button';

const sources = readdirSync(SOURCE_ROOT, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => join(SOURCE_ROOT, file).replaceAll('\\', '/'));

const filesCalling = (pattern: RegExp) =>
    sources.filter((file) => pattern.test(readFileSync(file, 'utf8'))).sort();

describe('every way into checkout shares one implementation', () => {
    it('restores and saves the course selection in one hook', () => {
        assert.deepEqual(
            filesCalling(/\b(?:has|read|save)CourseCheckoutDraft\(/).filter(
                (file) => !file.endsWith('/course-checkout-draft.ts'),
            ),
            [`${COURSE_LIB}/use-course-checkout-draft.ts`],
        );
    });

    it('derives the chosen theory and add-ons in one hook', () => {
        assert.deepEqual(
            filesCalling(
                /\bgetSelectedCourse(?:TheoryOption|ServiceAddonDetails)\(/,
            ).filter(
                (file) =>
                    !file.endsWith('/course-theory-selection.ts') &&
                    !file.endsWith('/course-service-addon-selection.ts'),
            ),
            [`${COURSE_LIB}/use-course-checkout-selection.ts`],
        );
    });

    it('parses a stored add-on selection in one place', () => {
        assert.deepEqual(filesCalling(/'quantity' in item/), [
            `${COURSE_LIB}/course-checkout-draft.ts`,
        ]);
    });

    it('checks a promotion code and opens a payment session in one hook each', () => {
        assert.deepEqual(filesCalling(/webApiRoutes\.previewPromotionCode\b/), [
            `${CHECKOUT_HOOKS}/use-promotion-code-preview.ts`,
        ]);
        assert.deepEqual(filesCalling(/webApiRoutes\.checkoutSessions\b/), [
            `${CHECKOUT_HOOKS}/use-checkout-session.ts`,
        ]);
        assert.deepEqual(filesCalling(/createCheckoutIdempotencyKey\(\)/), [
            `${CHECKOUT_HOOKS}/use-checkout-session.ts`,
        ]);
    });
});
