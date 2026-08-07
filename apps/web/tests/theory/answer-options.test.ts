import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { describeAnswer } from '@/app/(dashboard)/teoria/lib/answer-options';

describe('describeAnswer', () => {
    it('does not repeat a yes/no answer as its storage key', () => {
        // The panel used to print "YES - Tak", which says the same thing twice
        // and says half of it in the wrong language.
        assert.equal(describeAnswer('Tak', 'YES'), 'Tak');
        assert.equal(describeAnswer('Nie', 'NO'), 'Nie');
    });

    it('keeps the letter for a variant question', () => {
        // The letter is printed on the option button, so it is how a learner
        // finds the row they picked.
        assert.equal(
            describeAnswer('Zatrzymać się przed linią', 'B'),
            'B - Zatrzymać się przed linią',
        );
    });

    it('prints the label alone when no key is known', () => {
        assert.equal(describeAnswer('Brak odpowiedzi'), 'Brak odpowiedzi');
    });

    it('answers null for a missing label', () => {
        assert.equal(describeAnswer(null, 'A'), null);
    });
});
