import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Paths are literal against the runner's cwd (`apps/web`).
const LISTS = [
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentsList.tsx',
    'src/app/(dashboard)/szkoly/[slug]/pracownicy/components/StaffList.tsx',
];

describe('filtered lists share one shell', () => {
    it('renders the caller’s empty state in place of the table', () => {
        const source = readFileSync('src/components/FilteredList.tsx', 'utf8');

        assert.match(source, /rows\.length === 0 \? \(\s*empty\s*\)/);
        assert.match(source, /disabled=\{pending\}/);
    });

    it('leaves the students and staff lists no transition or pagination of their own', () => {
        for (const path of LISTS) {
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- One of the literal paths above.
            const source = readFileSync(path, 'utf8');

            assert.match(source, /<FilteredList\b/, path);
            assert.doesNotMatch(
                source,
                /useTransition|<Pagination|<StaticTable/,
                path,
            );
        }
    });
});
