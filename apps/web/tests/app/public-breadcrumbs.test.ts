import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * The public school tree already computed the exact breadcrumb path for
 * search engines (BreadcrumbList JSON-LD) without rendering it for a reader
 * (QA-DESIGN-062): a course offer had no way back to the school or the city
 * other than the browser's own back button. This guards that the visible
 * Breadcrumbs component is actually wired to the same items array the
 * JSON-LD builder receives, on all three levels the card measured.
 */
const ROUTES = [
    'src/app/(public)/szkoly-jazdy/[citySlug]/page.tsx',
    'src/app/(public)/szkoly-jazdy/[citySlug]/[slug]/page.tsx',
    'src/app/(public)/szkoly-jazdy/[citySlug]/[slug]/kursy/[uuid]/page.tsx',
];

describe('public school tree renders its own breadcrumb path (QA-DESIGN-062)', () => {
    for (const route of ROUTES) {
        it(`${route} renders Breadcrumbs from the same items it hands to JSON-LD`, () => {
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path from the fixed list above.
            const source = readFileSync(route, 'utf8');

            assert.match(
                source,
                /const breadcrumbItems = \[/,
                'no shared breadcrumbItems array',
            );
            assert.match(
                source,
                /<Breadcrumbs items={breadcrumbItems} \/>/,
                'Breadcrumbs is not rendered from the shared array',
            );
            assert.match(
                source,
                /buildBreadcrumbJsonLd\(breadcrumbItems\)/,
                'JSON-LD no longer uses the shared array; the two could drift apart',
            );
        });
    }
});
