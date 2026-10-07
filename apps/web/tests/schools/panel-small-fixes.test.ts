import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getBookableSlotAvailabilityStatus } from '@/app/(dashboard)/szkoly/[slug]/calendar/components/bookable-slot-availability';
import { studentEnrollmentCreateFormSchema } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/enrollment';

// Literal paths relative to the runner's cwd (`apps/web`).
const historyPage = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/lekcje/przeszle/page.tsx',
    'utf8',
);
const lessonFilters = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/UpcomingLessonsFilters.tsx',
    'utf8',
);
const waitingCard = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/operacje/components/WaitingInstructorDashboardCard.tsx',
    'utf8',
);
const documentationReport = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/analityka/DocumentationReportSection.tsx',
    'utf8',
);
const announcementDialog = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/szkola/ogloszenia/components/AnnouncementCreateDialog.tsx',
    'utf8',
);
const pricingColumns = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/finanse/cennik/components/columns.tsx',
    'utf8',
);
const outstandingColumns = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/lekcje/do-uzupelnienia/components/columns.tsx',
    'utf8',
);

const emailMessage = (email: string) =>
    studentEnrollmentCreateFormSchema
        .safeParse({ email })
        .error?.issues.find((issue) => issue.path[0] === 'email')?.message;

describe('school panel small fixes', () => {
    it('(1) tells an empty e-mail apart from a malformed one', () => {
        assert.equal(emailMessage(''), 'Podaj adres e-mail kursanta.');
        assert.equal(
            emailMessage('jan.kowalski'),
            'Podaj poprawny adres e-mail kursanta.',
        );
        assert.equal(emailMessage('jan@example.com'), undefined);
    });

    it('(2) gives the lesson history search and category, without the forward-looking term', () => {
        assert.match(historyPage, /search: filters\.szukaj/);
        assert.match(historyPage, /category: filters\.kategoria/);
        assert.match(historyPage, /showTermFilter=\{false\}/);
        assert.doesNotMatch(historyPage, /showFilters=\{false\}/);
        assert.match(lessonFilters, /\{showTermFilter && \(/);
    });

    it('(3) names where the waiting-students link leads', () => {
        assert.match(waitingCard, /Pełna lista oczekujących/);
        assert.doesNotMatch(waitingCard, />\s*Kolejka\s*</);
    });

    it('(4) counts per instructor the entries without the instructor signature', () => {
        assert.match(documentationReport, /bez\s+podpisu instruktora/);
    });

    it('(5) names learners among the announcement audience, as the page does', () => {
        assert.match(announcementDialog, /kursantom i pracownikom szkoły/);
        assert.doesNotMatch(announcementDialog, /współpracowników/);
    });

    it('(6) opens the course variants beyond the fourth on click', () => {
        assert.match(
            pricingColumns,
            /<details[\s\S]*?<summary[\s\S]*?Pokaż jeszcze/,
        );
        assert.match(
            pricingColumns,
            /variants\.slice\(4\)\.map\(renderVariant\)/,
        );
        assert.doesNotMatch(pricingColumns, /więcej/);
    });

    it('(7) gives a past day as the reason a slot cannot be added', () => {
        const input = {
            calendarEvents: [],
            startTime: '10:00',
            endTime: '11:00',
            today: '2026-09-27',
        };
        assert.equal(
            getBookableSlotAvailabilityStatus({ ...input, date: '2026-09-26' })
                .title,
            'Ten dzień już minął',
        );
        assert.notEqual(
            getBookableSlotAvailabilityStatus({ ...input, date: '2026-09-27' })
                .title,
            'Ten dzień już minął',
        );
    });

    it('(8) marks an empty "Od jazdy" cell as having no value', () => {
        const waiting = outstandingColumns.slice(
            outstandingColumns.indexOf("header: 'Od jazdy'"),
            outstandingColumns.indexOf("header: 'Czeka na'"),
        );
        assert.match(waiting, /aria-hidden="true">-</);
        assert.match(waiting, /className="sr-only">brak</);
        assert.doesNotMatch(waiting, /\) : null,/);
    });
});
