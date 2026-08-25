import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// QA-WEB-088: the "email can't be changed" message must name a real path
// forward (a contact channel that actually exists), not just state the
// restriction. Path is literal, relative to the runner cwd (`apps/web`).
const noticeSource = readFileSync(
    'src/app/(dashboard)/profil/dane/components/EmailChangeNotice.tsx',
    'utf8',
);
const editableFieldsSource = readFileSync(
    'src/app/(dashboard)/profil/dane/components/ProfileEditableFields.tsx',
    'utf8',
);
const readOnlyFieldsSource = readFileSync(
    'src/app/(dashboard)/profil/dane/components/ProfileReadOnlyFields.tsx',
    'utf8',
);

describe('email change notice', () => {
    it('names a real contact channel instead of only saying no', () => {
        assert.match(noticeSource, /mailto:\$\{BRAND_EMAIL\}/);
        assert.match(noticeSource, /Napisz do nas/);
    });

    it('is wired into both the editable and the read-only email field', () => {
        assert.match(
            editableFieldsSource,
            /helpText=\{<EmailChangeNotice \/>\}/,
        );
        assert.match(
            readOnlyFieldsSource,
            /helpText=\{<EmailChangeNotice \/>\}/,
        );
    });

    it('does not fall back to a dead-end string with no path forward', () => {
        assert.doesNotMatch(
            editableFieldsSource,
            /helpText="Adresu e-mail nie da się na razie zmienić samodzielnie"/,
        );
        assert.doesNotMatch(
            readOnlyFieldsSource,
            /helpText="Adresu e-mail nie da się na razie zmienić samodzielnie"/,
        );
    });
});
