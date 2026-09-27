import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * The visible Breadcrumbs get the same items as the BreadcrumbList JSON-LD on all
 * three public levels, so an offer has a way back besides the browser's.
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
