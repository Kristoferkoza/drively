import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { strFromU8, unzipSync } from 'fflate';

import {
    buildCoursePackageArchive,
    printableDocuments,
} from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/course-package-archive';
import type { CompletionPackage } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/completion-package';

const COURSE_UUID = '01d7c091-c6fd-4aa3-8116-d56baf7881ed';

const packageState: CompletionPackage = {
    closedAt: new Date('2026-06-30T10:00:00Z'),
    isClosed: true,
    readyCount: 3,
    totalCount: 4,
    documents: [
        {
            key: 'completionCertificate',
            title: 'Zaświadczenie o ukończeniu szkolenia',
            available: true,
            reason: '',
            route: 'zaswiadczenie',
        },
        {
            key: 'theorySchedule',
            title: 'Harmonogram zajęć teoretycznych',
            available: false,
            reason: 'Kursant nie ma odnotowanych zajęć teoretycznych.',
            route: 'harmonogram-teorii',
        },
        {
            key: 'pkkReturn',
            title: 'Zwrot profilu PKK do starostwa',
            available: true,
            reason: '',
            route: 'formalnosci',
        },
        {
            key: 'trainingRecord',
            title: 'Karta przeprowadzonych zajęć',
            available: true,
            reason: '',
            route: 'dokumentacja/wydruk',
        },
    ],
};

const pdf = new Uint8Array([37, 80, 68, 70]);

describe('course package archive', () => {
    it('renders only available documents that have a print page', () => {
        assert.deepEqual(
            printableDocuments(packageState).map((document) => document.route),
            ['zaswiadczenie', 'dokumentacja/wydruk'],
        );
    });

    it('names files by closing date, course and document, never by learner', () => {
        const archive = buildCoursePackageArchive({
            packageState,
            courseUuid: COURSE_UUID,
            pdfs: new Map([
                ['zaswiadczenie', pdf],
                ['dokumentacja/wydruk', pdf],
            ]),
        });

        assert.ok(archive);
        assert.equal(archive.fileName, 'komplet-2026-06-30-01d7c091.zip');
        assert.deepEqual(Object.keys(unzipSync(archive.body)).sort(), [
            '2026-06-30-01d7c091/01-zaswiadczenie.pdf',
            '2026-06-30-01d7c091/02-dokumentacja.pdf',
            '2026-06-30-01d7c091/spis.txt',
        ]);
    });

    it('lists every skipped entry with the reason the preview gives', () => {
        const archive = buildCoursePackageArchive({
            packageState,
            courseUuid: COURSE_UUID,
            pdfs: new Map([
                ['zaswiadczenie', pdf],
                ['dokumentacja/wydruk', null],
            ]),
        });

        assert.ok(archive);
        const manifest = strFromU8(
            unzipSync(archive.body)['2026-06-30-01d7c091/spis.txt'],
        );
        assert.match(
            manifest,
            /Harmonogram zajęć teoretycznych: Kursant nie ma odnotowanych zajęć teoretycznych\./,
        );
        assert.match(
            manifest,
            /Zwrot profilu PKK do starostwa: Pozycja kompletu/,
        );
        assert.match(
            manifest,
            /Karta przeprowadzonych zajęć: Nie udało się przygotować dokumentu\./,
        );
    });

    it('refuses to build an archive with no document in it', () => {
        assert.equal(
            buildCoursePackageArchive({
                packageState,
                courseUuid: COURSE_UUID,
                pdfs: new Map(),
            }),
            null,
        );
    });
});
