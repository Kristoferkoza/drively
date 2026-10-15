import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
    PRINT_WORKING_LAYOUT_NOTICE,
    PRINT_WORKING_LAYOUT_NOTICE_V2,
    printTemplateLine,
} from '@/lib/print/template-version';

/**
 * Every printed document names its template and says the layout is a draft: no sheet may
 * pass for an approved form before OSK practitioners accept it.
 */
const SRC = join(process.cwd(), 'src');

const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });

const read = (file: string): string => readFileSync(file, 'utf8');

describe('the printed sheet names its template', () => {
    it('builds the line the same way for every document', () => {
        assert.equal(
            printTemplateLine('enrollmentDocumentationCard'),
            `Wzór: załącznik nr 3: karta przeprowadzonych zajęć · ${PRINT_WORKING_LAYOUT_NOTICE}`,
        );
        assert.equal(
            printTemplateLine('lessonDocumentation'),
            `Wzór: karta przeprowadzonych zajęć, wpis jednej lekcji · ${PRINT_WORKING_LAYOUT_NOTICE}`,
        );
        assert.equal(
            printTemplateLine('internalExamSheet'),
            `Wzór: arkusz przebiegu egzaminu wewnętrznego · ${PRINT_WORKING_LAYOUT_NOTICE_V2}`,
        );
    });

    it('never claims the layout is compliant', () => {
        for (const notice of [
            PRINT_WORKING_LAYOUT_NOTICE,
            PRINT_WORKING_LAYOUT_NOTICE_V2,
        ]) {
            assert.ok(!/(?<!nie)oznaczony jako zgodny/.test(notice));
            assert.match(notice, /oczekuje na potwierdzenie/);
        }
    });

    it('marks the exam sheet with only the examiner signature as version 2', () => {
        assert.match(PRINT_WORKING_LAYOUT_NOTICE_V2, /^układ roboczy v2 /);
    });
});

describe('the three web-rendered printouts carry the line', () => {
    // Named by file, because the whole defect was one document quietly not doing
    // what the other seven do.
    const DOCUMENTS = [
        'EnrollmentDocumentationCardDocument.tsx',
        'LessonDocumentationPrintDocument.tsx',
        join('egzamin', '[examuuid]', 'page.tsx'),
    ];

    const files = walk(SRC);

    for (const document of DOCUMENTS) {
        it(`${document} renders printTemplateLine`, () => {
            const match = files.find((file) => file.endsWith(document));
            assert.ok(match, `nie ma pliku ${document}`);
            assert.match(read(match), /printTemplateLine\('[a-zA-Z]+'\)/);
        });
    }

    it('leaves nobody writing the sentence by hand', () => {
        const offenders = files
            .filter((file) => /\.tsx?$/.test(file))
            .filter(
                (file) => !file.endsWith(join('print', 'template-version.ts')),
            )
            .filter((file) => read(file).includes('układ roboczy'));

        assert.deepEqual(
            offenders,
            [],
            `te pliki powtarzają zdanie zamiast wołać printTemplateLine:\n${offenders.join('\n')}`,
        );
    });

    it('no printout still calls itself official', () => {
        const offenders = files
            .filter((file) => /\.tsx$/.test(file))
            .filter((file) => /<h1>Oficjalna|<h2>Oficjalna/.test(read(file)));

        assert.deepEqual(offenders, [], offenders.join('\n'));
    });
});
