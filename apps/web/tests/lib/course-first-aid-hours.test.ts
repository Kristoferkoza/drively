import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    formatTheoryAndFirstAidHours,
    formatTheoryHoursWithFirstAid,
} from '@/lib/course-first-aid-hours';

describe('formatTheoryHoursWithFirstAid', () => {
    // The offer and checkout name the first aid hours inside the theory total
    // (§ 9 ust. 1 pkt 1), so a buyer sees the full scope before paying.
    it('names the first aid hours folded into the theory total', () => {
        assert.equal(
            formatTheoryHoursWithFirstAid(30, 4),
            '30 godz. teorii (w tym 4 godz. pierwszej pomocy)',
        );
    });

    it('omits the breakdown when the category has no legal first aid minimum', () => {
        // Cat. C/D (recognised from cat. B) and trailer categories (no
        // statutory theory minimum at all) both carry 0.
        assert.equal(formatTheoryHoursWithFirstAid(20, 0), '20 godz. teorii');
    });
});

describe('formatTheoryAndFirstAidHours', () => {
    it('states a course plan as theory plus first aid', () => {
        assert.equal(
            formatTheoryAndFirstAidHours(26, 4),
            '26 godz. teorii + 4 godz. pierwszej pomocy',
        );
    });

    it('states progress against each part of the plan', () => {
        assert.equal(
            formatTheoryAndFirstAidHours(
                { done: 12, required: 26 },
                { done: 0, required: 4 },
            ),
            '12/26 godz. teorii + 0/4 godz. pierwszej pomocy',
        );
    });

    it('is the one sentence on the cards, the contract and the certificate', () => {
        // Literal paths relative to the runner's cwd (`apps/web`).
        const surfaces = [
            'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentCourseProgressCard.tsx',
            'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentCompletionCertificateCard.tsx',
            'src/app/(dashboard)/szkoly/[slug]/kursanci/[courseuuid]/umowa/ContractDocument.tsx',
            'src/app/(dashboard)/szkoly/[slug]/kursanci/[courseuuid]/zaswiadczenie/CertificateDocument.tsx',
            'src/app/(dashboard)/moje-kursy/components/CourseCard.tsx',
            'src/app/(dashboard)/moje-kursy/components/CourseProgressCard.tsx',
            'src/app/(dashboard)/profil/powiazania/components/student/CourseCard.tsx',
        ];

        for (const path of surfaces) {
            const source = readFileSync(path, 'utf8');
            assert.match(source, /formatTheoryAndFirstAidHours\(/, path);
            assert.doesNotMatch(
                source,
                /w tym pierwsza pomoc|godzin zajęć teoretycznych/,
                path,
            );
        }
    });

    it('leaves first aid out when the category requires none', () => {
        assert.equal(formatTheoryAndFirstAidHours(20, 0), '20 godz. teorii');
        assert.equal(
            formatTheoryAndFirstAidHours(
                { done: 5, required: 20 },
                { done: 0, required: 0 },
            ),
            '5/20 godz. teorii',
        );
    });
});
