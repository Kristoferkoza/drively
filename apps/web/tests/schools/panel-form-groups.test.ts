import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Literal paths relative to the runner's cwd (`apps/web`).
const read = (file: string) =>
    readFileSync(`src/app/(dashboard)/szkoly/[slug]/${file}`, 'utf8');

const sectionTitles = (source: string) =>
    [...source.matchAll(/<FormSection\s+title="([^"]+)"/g)].map(
        ([, title]) => title,
    );

describe('school panel forms group their fields', () => {
    it('create and edit pin an announcement with the same control', () => {
        for (const dialog of [
            'szkola/ogloszenia/components/AnnouncementCreateDialog.tsx',
            'szkola/ogloszenia/components/AnnouncementEditDialog.tsx',
        ]) {
            const source = read(dialog);

            assert.match(
                source,
                /<CheckboxFormField\s+control=\{form\.control\}\s+\{\.\.\.announcementPinnedField\}/,
                dialog,
            );
            assert.doesNotMatch(
                source,
                /SwitchFormField|name="pinned"/,
                dialog,
            );
        }
    });

    it('adding a vehicle puts the optional technical dates in their own group', () => {
        const source = read(
            'pojazdy/components/vehicle-dialog/VehicleFormFields.tsx',
        );

        assert.deepEqual(sectionTitles(source), [
            'Pojazd',
            'Terminy techniczne i serwis',
        ]);
        const technical = source.slice(
            source.indexOf('title="Terminy techniczne i serwis"'),
        );
        for (const field of [
            'inspectionValidUntil',
            'insuranceValidUntil',
            'autocascoValidUntil',
            'serviceNotes',
        ]) {
            assert.ok(technical.includes(`name="${field}"`), field);
        }
    });

    it('the school data form reads as school, address and contact', () => {
        const form = read(
            'szkola/components/settings/SchoolDataSettingsForm.tsx',
        );
        const contact = read(
            'szkola/components/settings/school-data-settings/SchoolDataContactFields.tsx',
        );

        assert.deepEqual(sectionTitles(form), ['Szkoła', 'Adres', 'Kontakt']);
        for (const field of ['phone', 'email', 'website']) {
            assert.ok(contact.includes(`name="${field}"`), field);
        }
    });
});
