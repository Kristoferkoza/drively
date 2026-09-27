import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Literal paths relative to the runner's cwd (`apps/web`).
const overflowSheet = readFileSync(
    'src/app/(dashboard)/components/BottomNavOverflowSheet.tsx',
    'utf8',
);
const dialogContent = readFileSync(
    'src/components/support/SupportReportDialogContent.tsx',
    'utf8',
);
const actions = readFileSync('src/lib/support/actions.ts', 'utf8');

describe('"Zgłoś problem" on every screen and for every session', () => {
    it('(1) is reachable from the phone menu, where the footer is hidden', () => {
        assert.match(overflowSheet, /<SupportReportDialog\s+surface="WEB_APP"/);
    });

    it('(2) takes the kind of report from the session, not from the screen', () => {
        assert.match(
            actions,
            /const signedIn = \(await getCurrentUserOptional\(\)\) !== null;/,
        );
        assert.match(actions, /getSupportReportSchema\(signedIn\)/);
        assert.doesNotMatch(actions, /surface === 'WEB_PUBLIC'/);
        assert.match(dialogContent, /getSupportReportContactAction\(\)/);
        assert.doesNotMatch(dialogContent, /surface === 'WEB_PUBLIC'/);
    });

    it('(3) offers a signed-in reader an optional reply address filled with the account one', () => {
        assert.match(
            dialogContent,
            /if \(email\) form\.setValue\('contactEmail', email\)/,
        );
        assert.match(dialogContent, /'E-mail do odpowiedzi \(opcjonalnie\)'/);
        assert.match(dialogContent, /'Domyślnie adres Twojego konta\.'/);
    });
});
