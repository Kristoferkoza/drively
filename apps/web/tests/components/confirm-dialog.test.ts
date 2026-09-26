import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { pickOpener, restoreFocus } from '@/components/restore-focus';

// Paths are literal against the runner's cwd (`apps/web`).
const read = (path: string) =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Only repo-local paths from this file and the walk below.
    readFileSync(path, 'utf8');

const walk = (dir: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Walks `src`, never a user-supplied path.
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });

const fakeOpener = (isConnected: boolean) => {
    const opener = { isConnected, focused: false, focus: () => undefined };
    opener.focus = () => {
        opener.focused = true;
    };
    return opener;
};

const fakeEvent = () => {
    const event = { prevented: false, preventDefault: () => undefined };
    event.preventDefault = () => {
        event.prevented = true;
    };
    return event;
};

describe('a confirmation opened without a trigger returns focus', () => {
    it('hands focus back to the element that opened it', () => {
        const event = fakeEvent();
        const opener = fakeOpener(true);

        restoreFocus(event, opener);

        assert.equal(opener.focused, true);
        // Radix would otherwise move focus to a trigger that does not exist.
        assert.equal(event.prevented, true);
    });

    it('leaves focus to Radix when the opener is gone or unknown', () => {
        const gone = fakeEvent();
        const opener = fakeOpener(false);
        restoreFocus(gone, opener);
        assert.equal(opener.focused, false);
        assert.equal(gone.prevented, false);

        const unknown = fakeEvent();
        restoreFocus(unknown, null);
        assert.equal(unknown.prevented, false);
    });

    it('takes the last focused element when the opener already lost focus', () => {
        // A button disabled while the dialog's data loads drops focus to <body>.
        assert.equal(pickOpener('body', 'body', 'button'), 'button');
        assert.equal(pickOpener('button', 'body', 'input'), 'button');
        assert.equal(pickOpener(null, 'body', 'input'), 'input');
    });

    it('ConfirmDialog remembers the opener and restores it only without a trigger', () => {
        const source = read('src/components/ConfirmDialog.tsx');

        assert.match(
            source,
            /onOpenAutoFocus=\{\(\) => \{[\s\S]*?document\.activeElement[\s\S]*?openerRef\.current =/,
        );
        assert.match(
            source,
            /onCloseAutoFocus=\{\(event\) => \{\s*if \(!trigger\) restoreFocus\(event, openerRef\.current\);/,
        );
    });
});

// A form behind a trigger (typed confirmation, required note, preset choice)
// is not a yes/no question, so it keeps its own dialog.
const FORM_DIALOGS = [
    'src/app/(dashboard)/profil/akcje/components/delete-account-card/DeleteAccountDialog.tsx',
    'src/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-documentation/LessonDocumentationAmendmentResolutionActions.tsx',
    'src/app/(dashboard)/szkoly/[slug]/pracownicy/oczekujacy/components/ApprovePendingRequestDialog.tsx',
].map((path) => join(path));

describe('every confirmation goes through ConfirmDialog', () => {
    const builders = walk('src')
        .filter((file) => file.endsWith('.tsx'))
        .filter((file) => read(file).includes('<AlertDialogContent'))
        .filter(
            (file) =>
                !file.endsWith(join('components', 'ui', 'alert-dialog.tsx')) &&
                !file.endsWith(join('components', 'ConfirmDialog.tsx')),
        );

    it('leaves no hand-built confirmation outside the named forms', () => {
        assert.deepEqual(builders.sort(), [...FORM_DIALOGS].sort());
    });

    it('opens every remaining form dialog from its trigger, which gets focus back', () => {
        for (const file of FORM_DIALOGS) {
            assert.match(read(file), /<AlertDialogTrigger asChild>/, file);
        }
    });
});
