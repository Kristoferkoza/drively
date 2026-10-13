import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
    toReceivablesBucket,
    toReceivablesSlug,
} from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/constants';
import {
    getDocumentStatusLabel,
    getDocumentStatusOptionLabel,
} from '@/lib/status/documents';

// The retired variants of the glossary in docs/development/frontend-patterns.md. Print
// documents keep their official "lekcja" wording, so bare words are not banned.
const RETIRED = [
    'Do rozliczenia',
    'Jazdy do rozliczenia',
    'Rozliczenia jazd',
    'Rozlicz jazdę',
    'Nic do rozliczenia',
    'Propozycje terminów',
    'Propozycje w toku',
    'Nadchodzące lekcje',
    'Historia lekcji',
    'Lekcje kursanta',
    'Podsumowanie lekcji',
    "'Brak lekcji'",
    '"Brak lekcji"',
    'Zakładki: Lekcje',
    'Dokumentacja lekcji jest',
    'Dokumentacja lekcji</',
];

const stripComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const sourceFiles = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });

describe('one name for one state in the school interface', () => {
    it('leaves no retired variant in the web source', () => {
        const found = sourceFiles('src').flatMap((file) => {
            const source = stripComments(readFileSync(file, 'utf8'));
            return RETIRED.filter((term) => source.includes(term)).map(
                (term) => `${file}: ${term}`,
            );
        });

        assert.deepEqual(found, []);
    });

    it('names a received and a pending document the same, keeping the option apart', () => {
        assert.equal(getDocumentStatusLabel('RECEIVED'), 'Do weryfikacji');
        assert.equal(getDocumentStatusLabel('PENDING'), 'Do weryfikacji');
        assert.equal(getDocumentStatusOptionLabel('RECEIVED'), 'Otrzymany');
    });

    it('carries the receivables filter as a Polish slug and maps it to the bucket', () => {
        assert.equal(toReceivablesSlug('OVERDUE_8_30'), 'po-terminie-8-30');
        assert.equal(toReceivablesBucket('po-terminie-8-30'), 'OVERDUE_8_30');
        assert.equal(toReceivablesBucket('niewymagalne'), 'NOT_DUE');
        assert.equal(toReceivablesBucket('OVERDUE_8_30'), undefined);
        assert.equal(toReceivablesBucket(''), undefined);
    });
});
