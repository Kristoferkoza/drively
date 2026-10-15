import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getUnmetRequirementLabels } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/completion-certificate';

// Literal path relative to the runner's cwd (`apps/web`).
const cardSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentCourseClosureCard.tsx',
    'utf8',
);

const requirements = (met: [boolean, boolean, boolean]) => [
    {
        key: 'theory_attendance',
        label: 'Uczestnictwo w co najmniej 80% zajęć teoretycznych',
        met: met[0],
    },
    {
        key: 'practice_completed',
        label: 'Odbyte w całości zajęcia praktyczne',
        met: met[1],
    },
    {
        key: 'internal_exam_passed',
        label: 'Zdany egzamin wewnętrzny (teoria i praktyka)',
        met: met[2],
    },
];

const confirmationFor = (label: string) => {
    const start = cardSource.indexOf(`label="${label}"`);
    assert.notEqual(start, -1, `${label} confirmation not found`);
    return cardSource.slice(start, cardSource.indexOf('/>', start));
};

describe('student course closure card', () => {
    it('lists the unmet conditions that keep completion disabled', () => {
        assert.deepEqual(
            getUnmetRequirementLabels(requirements([true, false, false])),
            [
                'Odbyte w całości zajęcia praktyczne',
                'Zdany egzamin wewnętrzny (teoria i praktyka)',
            ],
        );
    });

    it('lists nothing once every condition is met, which enables completion', () => {
        assert.deepEqual(
            getUnmetRequirementLabels(requirements([true, true, true])),
            [],
        );
        assert.match(
            cardSource,
            /const completionBlocked =\s+getUnmetRequirementLabels\(completionRequirements\)\.length > 0;/,
        );
    });

    it('offers two buttons instead of a preselected reason', () => {
        assert.doesNotMatch(cardSource, /Powód zakończenia/);
        assert.doesNotMatch(cardSource, /role="radio/);
        assert.doesNotMatch(cardSource, /reason: 'COMPLETED'/);
    });

    it('disables only completion on unmet conditions and shows why in the open', () => {
        const complete = confirmationFor('Zakończ szkolenie');
        assert.match(complete, /disabled=\{pending \|\| completionBlocked\}/);
        assert.match(complete, /form\.setValue\('reason', 'COMPLETED'\)/);

        const interrupt = confirmationFor('Przerwij szkolenie');
        assert.match(interrupt, /disabled=\{pending\}/);
        assert.match(interrupt, /variant="destructive"/);
        assert.match(interrupt, /form\.setValue\('reason', 'INTERRUPTED'\)/);

        assert.match(
            complete,
            /describedBy=\{\s*completionBlocked\s*\?\s*COMPLETION_BLOCKERS_ID/,
        );
        // The certificate card lists the conditions; this one points there.
        assert.match(
            cardSource,
            /\{completionBlocked && \(\s*<p\s+id=\{COMPLETION_BLOCKERS_ID\}[\s\S]*?przesłanki\s+zaświadczenia/,
        );
        assert.doesNotMatch(cardSource, /\.map\(\(label\)/);
    });

    it('warns in the completion dialog only, about what the package still lacks', () => {
        assert.match(
            confirmationFor('Zakończ szkolenie'),
            /warnings=\{closureWarnings\}/,
        );
        assert.doesNotMatch(confirmationFor('Przerwij szkolenie'), /warnings=/);
        assert.match(
            cardSource,
            /warnings\.length > 0 && \([\s\S]*?warnings\.map/,
        );
    });

    it('names the outcome in each dialog title', () => {
        assert.match(cardSource, /title="Zakończyć szkolenie\?"/);
        assert.match(cardSource, /title="Przerwać szkolenie\?"/);
    });

    // Art. 27 ust. 1 pkt 4, which set that deadline, is repealed.
    it('promises no reporting deadline to the starosta on closure', () => {
        assert.doesNotMatch(cardSource, /14-dniow|termin zgłoszenia/);
    });
});
