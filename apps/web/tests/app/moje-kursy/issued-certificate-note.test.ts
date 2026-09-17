import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { describeIssuedCertificate } from '@/app/(dashboard)/moje-kursy/lib/utils';

// Literal path relative to the runner's cwd (`apps/web`).
const noteSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/components/CourseClosureNote.tsx',
    'utf8',
);

const course = (completionCertificateIssuedAt: Date | null): MyCourse =>
    ({ completionCertificateIssuedAt }) as MyCourse;

describe('issued certificate note', () => {
    it('tells the learner the date and where to collect the paper copy', () => {
        assert.equal(
            describeIssuedCertificate(course(new Date('2026-09-12T10:00:00Z'))),
            'Zaświadczenie o ukończeniu szkolenia wydane 12.09.2026. Dokument otrzymujesz w szkole.',
        );
    });

    it('says nothing about a course without a certificate', () => {
        assert.equal(describeIssuedCertificate(course(null)), null);
    });

    it('is rendered by the closure note shown on the course card and the course header', () => {
        assert.match(
            noteSource,
            /const certificate = describeIssuedCertificate\(course\);/,
        );
        assert.match(
            noteSource,
            /\{certificate && <span className="w-full">\{certificate\}<\/span>\}/,
        );
    });
});
