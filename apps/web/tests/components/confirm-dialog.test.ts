import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, it } from 'node:test';

import { pickOpener, restoreFocus } from '@/components/restore-focus';

// Paths are literal against the runner's cwd (`apps/web`).
const read = (path: string) => readFileSync(path, 'utf8');

const walk = (dir: string): string[] =>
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

// The element's own props, with every {...} expression blanked out, so the trigger
// button's variant inside trigger={...} is never read as the dialog's.
const ownProps = (source: string, start: number): string => {
    let depth = 0;
    let props = '';
    for (let i = start; i < source.length; i += 1) {
        const char = source[i];
        if (depth === 0 && char === '"') {
            const end = source.indexOf('"', i + 1);
            props += source.slice(i, end + 1);
            i = end;
            continue;
        }
        if (char === '{') depth += 1;
        else if (char === '}') depth -= 1;
        else if (depth === 0 && char === '>') return props;
        if (depth === 0 && char !== '}') props += char;
    }
    return props;
};

const DESTRUCTIVE_ANSWER =
    /^(Usuń|Wyłącz|Cofnij|Zablokuj|Dezaktywuj|Odrzuć|Wycofaj|Unieważnij|Anuluj|Ukryj)/;

describe('a confirmation that deletes, revokes or cancels is red', () => {
    const confirmations = walk('src')
        .filter((file) => file.endsWith('.tsx'))
        .flatMap((file) => {
            const source = read(file);
            return [
                ...source.matchAll(
                    /<(ConfirmDialog|ConfirmActionButton|ConfirmInstallmentAction)\b/g,
                ),
            ].map((match) => ({ file, props: ownProps(source, match.index) }));
        });

    it('finds the confirmations at all', () => {
        assert.ok(confirmations.length >= 30, `${confirmations.length}`);
    });

    it('passes the destructive variant wherever the answer destroys', () => {
        const plain = confirmations
            .filter(({ props }) => {
                const label = props.match(/confirmLabel="([^"]+)"/)?.[1];
                return (
                    label !== undefined &&
                    DESTRUCTIVE_ANSWER.test(label) &&
                    !props.includes('variant=')
                );
            })
            .map(
                ({ file, props }) =>
                    `${file}: ${props.match(/confirmLabel="([^"]+)"/)?.[1]}`,
            );

        assert.deepEqual(plain, []);
    });

    it('leaves the filled red to the confirm button, never to its trigger', () => {
        const triggers = walk('src')
            .filter((file) => file.endsWith('.tsx'))
            .flatMap((file) => {
                const source = read(file);
                return [
                    ...source.matchAll(
                        /(?:trigger=\{|Trigger asChild>)\s*<Button\b/g,
                    ),
                ].map((match) => ({
                    file,
                    props: ownProps(
                        source,
                        match.index + match[0].indexOf('<Button'),
                    ),
                }));
            });

        assert.ok(triggers.length >= 30, `${triggers.length}`);
        assert.deepEqual(
            triggers
                .filter(({ props }) => /variant="destructive"/.test(props))
                .map(({ file }) => file),
            [],
        );
    });
});

// Files that import a destructive or money-writing action without a confirmation of
// their own, each with the reason. ponytail: checked per file, not per call; a file
// that confirms one action and fires another on a click passes.
const CONFIRMED_ELSEWHERE: Record<string, string> = {
    'src/app/(dashboard)/moje-kursy/calendar/StudentCourseCalendar.tsx':
        'passes the cancel to StudentLessonActions, a dialog that shows its cost',
    'src/app/(dashboard)/profil/zdjecie/page.tsx':
        'binds the delete for ImageUploadControl, which confirms',
    'src/app/(dashboard)/strefa-kierowcy/components/CompletedMaterialButton.tsx':
        'a toggle one click undoes',
    'src/app/(dashboard)/strefa-kierowcy/components/SavedMaterialButton.tsx':
        'a toggle one click undoes',
    'src/app/(dashboard)/szkoly/[slug]/calendar/components/DateExceptionDragConfirmDialog.tsx':
        'is itself the confirmation of the drag',
    'src/app/(dashboard)/szkoly/[slug]/finanse/cennik/components/columns.tsx':
        'passes the action to DeactivateEntityButton, which confirms',
    'src/app/(dashboard)/szkoly/[slug]/finanse/uslugi/components/columns.tsx':
        'passes the action to DeactivateEntityButton, which confirms',
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentInstructorProposalCancelForm.tsx':
        'a form whose required reason is the act',
    'src/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/CancelLessonDialog.tsx':
        'a form dialog with a reason and destructive buttons',
    'src/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-documentation/LessonDocumentationAmendmentsSection.tsx':
        'passes the reject to a form dialog named in FORM_DIALOGS',
    'src/app/(dashboard)/szkoly/[slug]/pracownicy/components/StaffDateExceptionsCard.tsx':
        'passes the delete to PlannedDateExceptionsList, which confirms',
    'src/app/(dashboard)/szkoly/[slug]/pracownicy/oczekujacy/components/PendingStaffList.tsx':
        'passes the reject to RejectPendingRequestDialog, which confirms',
    'src/app/(dashboard)/szkoly/[slug]/szkola/components/settings/SchoolMediaSettingsSection.tsx':
        'binds the deletes for ImageUploadControl, which confirms',
    'src/app/(dashboard)/szkoly/[slug]/szkola/moj-grafik/page.tsx':
        'passes the delete to PlannedDateExceptionsList, which confirms',
};

const DESTRUCTIVE_ACTION =
    /^(delete|remove|deactivate|revoke|cancel|reject|unmark|hide|rotate)|^mark\w*Paid/;
const ASKS_FIRST =
    /<(ConfirmDialog|ConfirmActionButton|ConfirmInstallmentAction|ConfirmDeleteButton|AlertDialog)\b/;

describe('a destructive or money-writing action asks first', () => {
    const unconfirmed = walk('src')
        .filter((file) => file.endsWith('.tsx'))
        .filter((file) => {
            const source = read(file);
            const imported = [
                ...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*'([^']+)'/g),
            ]
                .filter((match) => match[2]?.includes('actions'))
                .flatMap((match) => (match[1] ?? '').split(','))
                .map((name) => name.trim());
            return (
                imported.some((name) => DESTRUCTIVE_ACTION.test(name)) &&
                !ASKS_FIRST.test(source)
            );
        })
        .map((file) => file.split(sep).join('/'));

    it('imports such an action only where a confirmation stands or is named', () => {
        const unnamed = unconfirmed.filter(
            (file) => !Object.hasOwn(CONFIRMED_ELSEWHERE, file),
        );
        assert.deepEqual(unnamed, []);
    });

    it('names no file that confirms on its own or no longer exists', () => {
        const stale = Object.keys(CONFIRMED_ELSEWHERE).filter(
            (file) => !unconfirmed.includes(file),
        );
        assert.deepEqual(stale, []);
    });
});
