import Link from 'next/link';

import {
    CalendarCheck,
    CalendarClock,
    CalendarDays,
    FileWarning,
    History,
    ListChecks,
    WalletCards,
    type LucideIcon,
} from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity/EntitySummaryCards';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { appendQueryString, schoolRoutes } from '@/lib/routes';
import { formatCountPl } from '@/utils/pluralize-pl';

interface LessonsOverviewCounts {
    upcoming: number;
    today: number;
    tomorrow: number;
    settlements: number;
    history: number;
}

interface LessonsOverviewProps {
    schoolSlug: string;
    counts: LessonsOverviewCounts;
    showSettlements: boolean;
    /** Absent for a member who cannot see the documentation queue. */
    documentation: { outstanding: number; overdue: number } | null;
}

const getLessonCountLabel = (count: number) =>
    formatCountPl(count, { one: 'lekcja', few: 'lekcje', many: 'lekcji' });

const getEntryCountLabel = (count: number) =>
    formatCountPl(count, { one: 'wpis', few: 'wpisy', many: 'wpisów' });

export const LessonsOverview = ({
    schoolSlug,
    counts,
    showSettlements,
    documentation,
}: LessonsOverviewProps) => {
    const summaryItems = [
        {
            label: 'Nadchodzące',
            value: counts.upcoming,
            helper: 'Zaplanowane jazdy od teraz',
            icon: CalendarDays,
        },
        {
            label: 'Dzisiaj',
            value: counts.today,
            helper: 'Dzisiejsze jazdy, które jeszcze trwają albo są przed nami',
            icon: CalendarClock,
        },
        {
            label: 'Jutro',
            value: counts.tomorrow,
            helper: 'Plan na kolejny dzień',
            icon: CalendarCheck,
        },
        ...(showSettlements
            ? [
                  {
                      label: 'Do potwierdzenia',
                      value: counts.settlements,
                      helper: 'Przeszłe jazdy bez rozstrzygnięcia',
                      icon: WalletCards,
                  },
              ]
            : []),
    ];

    return (
        <div className="space-y-6">
            <EntitySummaryCards items={summaryItems} tileVariant="bordered" />

            <div className="grid gap-4 lg:grid-cols-2">
                {/* What waits for action comes first, the archive last. */}
                {showSettlements && (
                    <LessonsOverviewCard
                        title="Jazdy do potwierdzenia"
                        description="Przeszłe zaplanowane lekcje, które trzeba oznaczyć jako odbyte albo nieobecność."
                        countLabel={getLessonCountLabel(counts.settlements)}
                        href={schoolRoutes.lessonTab.format({
                            schoolSlug,
                            tab: 'rozliczenia',
                        })}
                        icon={WalletCards}
                    />
                )}
                {documentation && (
                    <LessonsOverviewCard
                        title="Dokumentacja do uzupełnienia"
                        description="Wpisy z odbytych jazd, które czekają na uzupełnienie albo podpis. Po terminie to te, które minęły próg przypomnienia szkoły."
                        countLabel={`${getEntryCountLabel(documentation.outstanding)} · ${documentation.overdue} po terminie`}
                        href={schoolRoutes.lessonTab.format({
                            schoolSlug,
                            tab: 'do-uzupelnienia',
                        })}
                        icon={FileWarning}
                    />
                )}
                <LessonsOverviewCard
                    title="Nadchodzące jazdy"
                    description="Pełna lista zaplanowanych jazd z wyszukiwarką, filtrami i akcjami przełożenia albo odwołania zajęć."
                    countLabel={getLessonCountLabel(counts.upcoming)}
                    href={schoolRoutes.lessonTab.format({
                        schoolSlug,
                        tab: 'nadchodzace',
                    })}
                    icon={CalendarDays}
                />
                {/* The number and the list it opens count the same rides: today's, from now on. */}
                <LessonsOverviewCard
                    title="Dzisiejsze jazdy"
                    description="Jazdy, które dziś jeszcze trwają albo są przed nami, na liście z wyszukiwarką i filtrami. Kalendarz instruktora ma własną zakładkę."
                    countLabel={`${getLessonCountLabel(counts.today)} dzisiaj`}
                    href={appendQueryString(
                        schoolRoutes.lessonTab.format({
                            schoolSlug,
                            tab: 'nadchodzace',
                        }),
                        'termin=today',
                    )}
                    icon={CalendarClock}
                />
                <LessonsOverviewCard
                    title="Historia jazd"
                    description="Archiwum odbytych, odwołanych, nieodbytych i starszych zaplanowanych zajęć."
                    countLabel={getLessonCountLabel(counts.history)}
                    href={schoolRoutes.lessonTab.format({
                        schoolSlug,
                        tab: 'przeszle',
                    })}
                    icon={History}
                />
            </div>
        </div>
    );
};

interface LessonsOverviewCardProps {
    title: string;
    description: string;
    countLabel: string;
    href: string;
    icon: LucideIcon;
}

const LessonsOverviewCard = ({
    title,
    description,
    countLabel,
    href,
    icon: Icon,
}: LessonsOverviewCardProps) => (
    <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
            <div className="space-y-1">
                <CardTitle className="text-base">{title}</CardTitle>
                <p className="text-muted-foreground text-sm leading-relaxed">
                    {description}
                </p>
            </div>
            <div className="bg-muted text-muted-foreground rounded-full p-2">
                <Icon className="size-4" aria-hidden="true" />
            </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm font-bold">
                <ListChecks className="text-muted-foreground size-4" />
                {countLabel}
            </div>
            <Button variant="outline" size="sm" asChild>
                <Link href={href}>Otwórz</Link>
            </Button>
        </CardContent>
    </Card>
);
