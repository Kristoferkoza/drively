import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { strFromU8, unzipSync } from 'fflate';

import {
    buildBulkExportArchive,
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
            reason: 'Godziny teorii z licznika szkoły, brak list obecności.',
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

const [certificate, theorySchedule, , trainingRecord] = packageState.documents;
assert.ok(certificate && theorySchedule && trainingRecord);

const course = {
    uuid: COURSE_UUID,
    closedAt: packageState.closedAt,
    documents: packageState.documents,
};

describe('course package archive', () => {
    it('renders only available documents that have a print page', () => {
        assert.deepEqual(
            printableDocuments(packageState.documents).map(
                (document) => document.route,
            ),
            ['zaswiadczenie', 'dokumentacja/wydruk'],
        );
    });

    it('names files by closing date, course and document, never by learner', () => {
        const archive = buildCoursePackageArchive({
            course,
            pdfs: new Map([
                [certificate, pdf],
                [trainingRecord, pdf],
            ]),
        });

        assert.ok(archive);
        assert.equal(archive.fileName, 'komplet-2026-06-30-01d7c091.zip');
        assert.equal(archive.documentCount, 2);
        assert.equal(archive.failedCount, 0);
        assert.deepEqual(Object.keys(unzipSync(archive.body)).sort(), [
            '2026-06-30-01d7c091/01-zaswiadczenie.pdf',
            '2026-06-30-01d7c091/02-dokumentacja.pdf',
            '2026-06-30-01d7c091/spis.txt',
        ]);
    });

    it('lists every skipped entry with the reason the preview gives', () => {
        const archive = buildCoursePackageArchive({
            course,
            pdfs: new Map([
                [certificate, pdf],
                [trainingRecord, null],
            ]),
        });

        assert.ok(archive);
        // Only the page that failed counts as skipped; the rest were never PDFs.
        assert.equal(archive.failedCount, 1);
        const manifestFile = unzipSync(archive.body)[
            '2026-06-30-01d7c091/spis.txt'
        ];
        assert.ok(manifestFile);
        const manifest = strFromU8(manifestFile);
        assert.match(
            manifest,
            /Harmonogram zajęć teoretycznych: Godziny teorii z licznika szkoły, brak list obecności\./,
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
            buildCoursePackageArchive({ course, pdfs: new Map() }),
            null,
        );
    });

    it('packs every course under its own folder and names whose it is in one manifest', () => {
        const copiedCertificate = { ...certificate };
        const second = {
            uuid: 'a2b3c4d5-0000-4000-8000-000000000000',
            closedAt: null,
            documents: [theorySchedule, copiedCertificate],
        };
        const archive = buildBulkExportArchive({
            fileName: 'dokumenty-osk-2026-06-01-2026-06-30',
            courses: [
                { ...course, studentName: 'Anna Nowak' },
                { ...second, studentName: 'Jan Kowalski' },
            ],
            skippedCourses: [
                {
                    studentName: 'Ewa Zielińska',
                    reason: 'Kurs nie ma ani jednego gotowego dokumentu.',
                },
            ],
            pdfs: new Map([
                [certificate, pdf],
                [trainingRecord, pdf],
                [copiedCertificate, null],
            ]),
        });

        assert.ok(archive);
        assert.equal(
            archive.fileName,
            'dokumenty-osk-2026-06-01-2026-06-30.zip',
        );
        assert.equal(archive.documentCount, 2);
        assert.equal(archive.failedCount, 1);

        const entries = unzipSync(archive.body);
        assert.deepEqual(Object.keys(entries).sort(), [
            '2026-06-30-01d7c091/01-zaswiadczenie.pdf',
            '2026-06-30-01d7c091/02-dokumentacja.pdf',
            'spis.txt',
        ]);
        const manifestFile = entries['spis.txt'];
        assert.ok(manifestFile);
        const manifest = strFromU8(manifestFile);
        assert.match(manifest, /2026-06-30-01d7c091 {2}Anna Nowak/);
        assert.match(manifest, /w-toku-a2b3c4d5 {2}Jan Kowalski/);
        assert.match(manifest, /Ewa Zielińska: Kurs nie ma ani jednego/);
    });

    it('refuses a bulk archive in which nothing rendered', () => {
        assert.equal(
            buildBulkExportArchive({
                fileName: 'dokumenty-osk',
                courses: [{ ...course, studentName: 'Anna Nowak' }],
                skippedCourses: [],
                pdfs: new Map(),
            }),
            null,
        );
    });
});
