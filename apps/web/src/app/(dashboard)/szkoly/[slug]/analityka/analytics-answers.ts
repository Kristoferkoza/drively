import { CalendarClock, FilePen, Wallet, type LucideIcon } from 'lucide-react';

import { formatMoney } from '@/lib/formatters/money';
import { formatPracticeHours } from '@/lib/formatters/number';
import { formatCountPl } from '@/utils/pluralize-pl';

import type {
    CapacityPlan,
    ReceivablesAging,
    SchoolSla,
} from './analytics-schemas';

/** In-page addresses of the reports an answer tile opens. */
export const ANALYTICS_SECTION_ID = {
    capacity: 'pojemnosc',
    sla: 'czas-obslugi',
    receivables: 'naleznosci',
} as const;

interface AnalyticsAnswer {
    label: string;
    value: string;
    helper: string;
    icon: LucideIcon;
    href: string;
}

// Its open cases past the target are driven lessons still waiting for an entry.
const DOCUMENTATION_METRIC = 'LESSON_DOCUMENTATION';

/** The numbers the owner asks about first, each copied from the report it opens; a report the reader cannot see gives no tile. */
export const buildAnalyticsAnswers = ({
    capacity,
    sla,
    aging,
}: {
    capacity: CapacityPlan | null;
    sla: SchoolSla | null;
    aging: ReceivablesAging | null;
}): AnalyticsAnswer[] => {
    const answers: AnalyticsAnswer[] = [];

    if (capacity) {
        answers.push({
            label: 'Niedobór godzin',
            value: formatPracticeHours(
                Math.round(Math.max(0, -capacity.balanceHours)),
            ),
            helper: `Na najbliższe ${capacity.horizonWeeks} tyg.`,
            icon: CalendarClock,
            href: `#${ANALYTICS_SECTION_ID.capacity}`,
        });
    }

    const documentation = sla?.metrics.find(
        (metric) => metric.metric === DOCUMENTATION_METRIC,
    );
    if (sla && documentation) {
        answers.push({
            label: 'Wpisy po terminie',
            value: String(documentation.openOverdueCount),
            helper: `Wpisy z ostatnich ${sla.windowDays} dni, wciąż niezamknięte po terminie`,
            icon: FilePen,
            href: `#${ANALYTICS_SECTION_ID.sla}`,
        });
    }

    if (aging) {
        answers.push({
            label: 'Należności po terminie',
            value: formatMoney(aging.overdueAmount),
            helper: `U ${formatCountPl(aging.overdueStudentCount, {
                one: 'kursanta',
                few: 'kursantów',
                many: 'kursantów',
            })}`,
            icon: Wallet,
            href: `#${ANALYTICS_SECTION_ID.receivables}`,
        });
    }

    return answers;
};
