import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    getClosureWarnings,
    type CompletionPackage,
} from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/completion-package';

// Literal path relative to the runner's cwd (`apps/web`).
const certificateCardSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentCompletionCertificateCard.tsx',
    'utf8',
);

const packageWith = (
    documents: CompletionPackage['documents'],
): CompletionPackage => ({
    closedAt: null,
    isClosed: false,
    documents,
    readyCount: 0,
    totalCount: documents.length,
});

const document = (key: string, reason: string) => ({
    key,
    title: key,
    available: reason === '',
    reason,
    route: '',
});

describe('closing a course names what the package still lacks', () => {
    it('lists the unissued certificate and the unsettled amount in the backend words', () => {
        const warnings = getClosureWarnings(
            packageWith([
                document(
                    'completionCertificate',
                    'Zaświadczenie nie zostało jeszcze wydane przez kierownika szkoły.',
                ),
                document(
                    'pkkReturn',
                    'Profil nie został jeszcze zwrócony po zakończeniu szkolenia.',
                ),
                document('settlement', 'Do rozliczenia pozostało 1200 zł.'),
            ]),
        );

        assert.deepEqual(warnings, [
            'Zaświadczenie nie zostało jeszcze wydane przez kierownika szkoły.',
            'Do rozliczenia pozostało 1200 zł.',
        ]);
    });

    it('lists nothing once both are done, or without a package', () => {
        assert.deepEqual(
            getClosureWarnings(
                packageWith([
                    document('completionCertificate', ''),
                    document('settlement', ''),
                ]),
            ),
            [],
        );
        assert.deepEqual(getClosureWarnings(null), []);
    });
});

describe('issuing a certificate on unmet conditions', () => {
    it('keeps the button disabled and described by the one list of conditions', () => {
        const refused = certificateCardSource.slice(
            certificateCardSource.indexOf(') : eligible ? ('),
        );

        assert.match(
            refused,
            /disabled\s+aria-describedby=\{blockersId\}[\s\S]*?Wydaj zaświadczenie/,
        );
        assert.match(
            certificateCardSource,
            /<ul id=\{blockersId\}[\s\S]*?requirements\.map\(/,
        );
        assert.doesNotMatch(certificateCardSource, /getUnmetRequirementLabels/);
    });

    it('opens the confirmation only when every condition is met', () => {
        const eligibleBranch = certificateCardSource.slice(
            certificateCardSource.indexOf(') : eligible ? ('),
            certificateCardSource.indexOf('aria-describedby={blockersId}'),
        );
        assert.match(eligibleBranch, /<ConfirmDialog/);
    });
});
