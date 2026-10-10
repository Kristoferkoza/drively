import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getClearOptionLabel } from '@/components/select/utils';

// Literal path relative to the runner's cwd (`apps/web`).
const outstandingSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/lekcje/do-uzupelnienia/components/OutstandingDocsTable.tsx',
    'utf8',
);

describe('the reset row of a select', () => {
    it('reads as the closed field does when empty', () => {
        assert.equal(
            getClearOptionLabel(undefined, 'Wszyscy instruktorzy'),
            'Wszyscy instruktorzy',
        );
        assert.equal(
            getClearOptionLabel(undefined, 'Każdy stan'),
            'Każdy stan',
        );
    });

    it('keeps a label a field names on purpose', () => {
        assert.equal(
            getClearOptionLabel('Brak przypisanego instruktora', 'Wybierz'),
            'Brak przypisanego instruktora',
        );
    });

    it('leaves out the instructor filter when there is one name to pick', () => {
        assert.match(outstandingSource, /instructorOptions\.length > 1 &&/);
    });
});
