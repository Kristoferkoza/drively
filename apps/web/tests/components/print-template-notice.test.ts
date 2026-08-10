import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
    PRINT_WORKING_LAYOUT_NOTICE,
    printTemplateLine,
} from '@/lib/print/template-version';

/**
 * Every printed document says which template it follows and that the layout is a
 * draft.
 *
 * The product must not let a sheet pass for an approved form: compliance needs
 * acceptance from driving school (OSK) practitioners, and that gate is open
 * (L26-DOC-03). The review of 2026-08-08 found the sentence on six of eight
 * printouts. The two without it were the internal exam sheet and the lesson
 * documentation, and the second one titled itself "Oficjalna dokumentacja lekcji
 * jazdy" - the strongest claim of the eight, on the only sheet that did not admit
 * what it was.
 */
const SRC = join(process.cwd(), 'src');

const walk = (dir: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Walks `src`, a repo-local tree, never a user-supplied path.
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });

const read = (file: string): string =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path.
    readFileSync(file, 'utf8');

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
            `Wzór: arkusz przebiegu egzaminu wewnętrznego · ${PRINT_WORKING_LAYOUT_NOTICE}`,
        );
    });

    it('never claims the layout is compliant', () => {
        assert.ok(
            !/(?<!nie)oznaczony jako zgodny/.test(PRINT_WORKING_LAYOUT_NOTICE),
        );
        assert.match(PRINT_WORKING_LAYOUT_NOTICE, /oczekuje na potwierdzenie/);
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
