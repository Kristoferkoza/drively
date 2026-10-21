import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    DUE_LEVEL_FILTER_OPTIONS,
    dueLevelLabel,
} from '@/app/(dashboard)/szkoly/[slug]/lekcje/do-uzupelnienia/lib/due-level-label';

const columns = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/lekcje/do-uzupelnienia/components/columns.tsx',
    'utf8',
);

describe('dueLevelLabel', () => {
    it('maps due levels to Polish labels', () => {
        assert.equal(dueLevelLabel(null), 'Do podpisania');
        assert.equal(dueLevelLabel('instructor_overdue'), 'Po terminie');
        assert.equal(
            dueLevelLabel('manager_escalation'),
            'Eskalacja do kierownika',
        );
        assert.equal(dueLevelLabel('student_signature'), 'Czeka na kursanta');
    });
});

describe('outstanding documentation actions', () => {
    const actions = columns.slice(columns.indexOf("header: 'Akcje'"));

    // Without the role a phone card lists the buttons as the value of an "Akcje"
    // label, and the label drew over the first button.
    it('renders the buttons as an action row, not as a labelled value', () => {
        assert.match(actions, /role: 'action'/);
    });

    it('names the link after where it goes, the learner, and outlines it like the rest', () => {
        assert.match(actions, />\s*Kursant\s*</);
        assert.doesNotMatch(actions, />\s*Karta\s*</);
        assert.match(actions, /variant="outline"\s+icon=\{UserRound\}/);
    });
});

describe('the backlog filter', () => {
    it('offers all overdue entries first, under the lessons card wording', () => {
        assert.deepEqual(
            DUE_LEVEL_FILTER_OPTIONS.map((option) => option.value),
            ['overdue', 'instructor_overdue', 'manager_escalation'],
        );
        assert.equal(
            DUE_LEVEL_FILTER_OPTIONS[0]?.label,
            'Wszystkie po terminie',
        );
    });
});
