import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildAnalyticsAnswers } from '@/app/(dashboard)/szkoly/[slug]/analityka/analytics-answers';
import type {
    CapacityPlan,
    ReceivablesAging,
    SchoolSla,
} from '@/app/(dashboard)/szkoly/[slug]/analityka/analytics-schemas';
import { formatMoney } from '@/lib/formatters/money';

const capacity = (balanceHours: number): CapacityPlan => ({
    horizonWeeks: 4,
    windowFrom: new Date('2026-10-15'),
    windowTo: new Date('2026-11-12'),
    cancellationRate: 0.1,
    weeks: [],
    outstandingHours: 120,
    effectiveSupplyHours: 120 + balanceHours,
    balanceHours,
    weeksToClearBacklog: null,
    categoryQueues: [],
    categoriesWithoutVehicle: [],
    instructorsNeedingRelief: [],
    estimatedDaysToFirstLesson: null,
});

const slaMetric = (metric: string, openOverdueCount: number) => ({
    metric,
    label: metric,
    startLabel: 'start',
    endLabel: 'end',
    isMeasurable: true,
    targetHours: 24,
    closedCount: 0,
    medianHours: null,
    p90Hours: null,
    overTargetCount: 0,
    openCount: openOverdueCount,
    openOverdueCount,
});

const sla: SchoolSla = {
    windowDays: 90,
    metrics: [slaMetric('CHAT_REPLY', 4), slaMetric('LESSON_DOCUMENTATION', 7)],
    isMeasured: true,
};

const aging: ReceivablesAging = {
    asOf: new Date('2026-10-15'),
    buckets: [],
    totalAmount: 9000,
    overdueAmount: 2400,
    overdueStudentCount: 3,
};

const shown = (answers: ReturnType<typeof buildAnalyticsAnswers>) =>
    answers.map(({ label, value, helper, href }) => ({
        label,
        value,
        helper,
        href,
    }));

describe('analytics answer tiles', () => {
    it('answers the shortfall, the late entries and the overdue money in that order, each opening its report', () => {
        assert.deepEqual(
            shown(
                buildAnalyticsAnswers({
                    capacity: capacity(-12.4),
                    sla,
                    aging,
                }),
            ),
            [
                {
                    label: 'Niedobór godzin',
                    value: '12 godz.',
                    helper: 'Na najbliższe 4 tyg.',
                    href: '#pojemnosc',
                },
                {
                    label: 'Wpisy po terminie',
                    value: '7',
                    helper: 'Wpisy z ostatnich 90 dni, wciąż niezamknięte po terminie',
                    href: '#czas-obslugi',
                },
                {
                    label: 'Należności po terminie',
                    value: formatMoney(2400),
                    helper: 'U 3 kursantów',
                    href: '#naleznosci',
                },
            ],
        );
    });

    it('reads a surplus as no shortfall rather than a negative one', () => {
        const [tile] = buildAnalyticsAnswers({
            capacity: capacity(30),
            sla: null,
            aging: null,
        });

        assert.equal(tile?.value, '0 godz.');
    });

    it('gives no tile for a report the reader cannot see', () => {
        assert.deepEqual(
            buildAnalyticsAnswers({ capacity: null, sla: null, aging: null }),
            [],
        );
        assert.deepEqual(
            buildAnalyticsAnswers({
                capacity: null,
                sla: { ...sla, metrics: [slaMetric('CHAT_REPLY', 4)] },
                aging: null,
            }),
            [],
        );
    });
});
