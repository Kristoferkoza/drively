import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getGuardedNavigationHref } from '@/lib/unsaved-changes';

const HERE = 'http://localhost:3001/szkoly/osk/szkola/moj-grafik?tydzien=2';
const link = (href: string, overrides = {}) => ({
    href,
    target: '',
    download: false,
    ...overrides,
});

describe('which link clicks the unsaved changes guard stops', () => {
    it('stops a link to another page of the app, a tab included', () => {
        assert.equal(
            getGuardedNavigationHref(
                link('http://localhost:3001/szkoly/osk/szkola/preferencje'),
                HERE,
            ),
            '/szkoly/osk/szkola/preferencje',
        );
        assert.equal(
            getGuardedNavigationHref(
                link('/szkoly/osk/lekcje?strona=2#dzis'),
                HERE,
            ),
            '/szkoly/osk/lekcje?strona=2#dzis',
        );
    });

    it('lets through what does not leave this page through the router', () => {
        for (const clicked of [
            link(
                'http://localhost:3001/szkoly/osk/szkola/moj-grafik?tydzien=2#pn',
            ),
            link('/szkoly/osk/lekcje', { target: '_blank' }),
            link('/umowa.pdf', { download: true }),
            link('https://example.com/pomoc'),
        ]) {
            assert.equal(getGuardedNavigationHref(clicked, HERE), null);
        }
    });
});

// Literal paths against the runner's cwd, apps/web.
const SCHOOL = 'src/app/(dashboard)/szkoly/[slug]';
const read = (path: string) => readFileSync(path, 'utf8');
const FORM =
    /useHookFormActionState\(|useDialogForm\(|useForm[<(]|useActionState\(|<form\b|handleSave\b/;
const GUARDED =
    /useUnsavedChangesGuard\(|<EntityFormDialog\b|<SchoolSettingsFormCard\b/;

// A form left without the guard: a few fields with the save right under them,
// or a button that sends an action and holds no edit to lose.
const UNGUARDED: Record<string, string> = {
    'szkola/components/branches/SchoolBranchForm.tsx':
        'four fields, save below',
    'szkola/dodatkowa-dostepnosc/components/ExtraAvailabilityEditor.tsx':
        'date, two times and a note, save below',
    'szkola/moj-grafik/components/AvailabilityFormCard.tsx':
        'the shell both guarded schedule editors render',
    'szkola/moj-grafik/components/PreferredLessonDurationCard.tsx':
        'one duration select, save below',
    'szkola/moj-grafik/components/date-exceptions/PlannedDateExceptionsList.tsx':
        'delete buttons only',
    'szkola/urlopy/components/VacationLeaveEditor.tsx':
        'a date range and a note, save below',
    'pracownicy/components/StaffCertificatesCard.tsx':
        'one expiry date per licence, save below',
    'kursanci/components/StudentCompletionCertificateCard.tsx':
        'an issue button with a confirmation',
    'kursanci/components/StudentCourseClosureCard.tsx':
        'one note above the finish and abort buttons',
    'kursanci/components/StudentInstallmentsCard.tsx':
        'pay, unmark and delete buttons only',
    'kursanci/components/StudentInstructorAssignmentForm.tsx':
        'an instructor and two notes, save below',
    'kursanci/components/StudentInstructorProposalCancelForm.tsx':
        'one reason, save below',
    'kursanci/components/StudentInstructorProposalForm.tsx':
        'an instructor, a reason and a message, save below',
    'kursanci/components/StudentInvitationButton.tsx': 'an invite button only',
};

describe('a record form in the school, staff and learner areas guards unsaved edits', () => {
    const forms = ['szkola', 'pracownicy', 'kursanci']
        .flatMap((area) =>
            readdirSync(`${SCHOOL}/${area}`, {
                recursive: true,
                encoding: 'utf8',
            }).map((file) => `${area}/${file.replaceAll('\\', '/')}`),
        )
        .filter((file) => file.endsWith('.tsx'))
        .filter((file) => FORM.test(read(`${SCHOOL}/${file}`)));

    it('guards every form the list does not name with a reason', () => {
        const bare = forms.filter(
            (file) =>
                !GUARDED.test(read(`${SCHOOL}/${file}`)) &&
                !(file in UNGUARDED),
        );
        assert.deepEqual(bare, []);
    });

    it('names only unguarded forms that still exist', () => {
        for (const file of Object.keys(UNGUARDED)) {
            assert.ok(forms.includes(file), file);
            assert.doesNotMatch(read(`${SCHOOL}/${file}`), GUARDED, file);
        }
    });

    it('a dialog form asks before a close drops edits and keeps its footer in view', () => {
        const dialog = read('src/components/entity/EntityFormDialog.tsx');
        assert.match(
            dialog,
            /useUnsavedChangesGuard\(\s*open === true && form\.formState\.isDirty,?\s*\)/,
        );
        assert.match(dialog, /nextOpen \? setOpen\?\.\(true\) : close\(\)/);
        assert.match(dialog, /onClick=\{close\}/);
        assert.match(dialog, /<DialogFooter sticky>/);
    });

    it('the settings card, staff access and announcement edit carry the guard themselves', () => {
        for (const file of [
            'szkola/components/settings/SchoolSettingsFormCard.tsx',
            'pracownicy/components/StaffAccessCard.tsx',
        ]) {
            const source = read(`${SCHOOL}/${file}`);
            assert.match(source, /useUnsavedChangesGuard\(/, file);
            assert.match(source, /\{discardDialog\}/, file);
            assert.match(source, /<StickyCTAWrapper\b/, file);
        }
        const announcement = read(
            `${SCHOOL}/szkola/ogloszenia/components/AnnouncementEditDialog.tsx`,
        );
        assert.match(
            announcement,
            /nextOpen \? onOpenChange\(true\) : close\(\)/,
        );
        assert.match(announcement, /onClick=\{close\}/);
    });
});
