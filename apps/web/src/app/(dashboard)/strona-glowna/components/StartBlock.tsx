import Link from 'next/link';

import { BookOpen, FileText, Search, type LucideIcon } from 'lucide-react';

import { SignTile } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { isRouteDisabled } from '@/lib/feature-flags';
import { driverZoneRoutes, searchRoutes, theoryRoutes } from '@/lib/routes';

interface StartEntry {
    icon: LucideIcon;
    title: string;
    description: string;
    href: string;
    actionLabel: string;
    primary?: boolean;
}

/**
 * The official learner cycle from PRODUCT.md, in order.
 *
 * The order describes the road; it does not gate it. Whoever already holds a
 * PKK starts at the second entry, and whoever passed the state theory exam
 * starts there too, because the law leaves them no theory hours to sit through
 * in a school. A wizard that made them walk through step one would be lying to
 * them, so every entry is reachable from the moment the screen loads.
 */
const START_ENTRIES: StartEntry[] = [
    {
        icon: FileText,
        title: 'PKK i dokumenty',
        description:
            'Badanie lekarskie, zdjęcie i wniosek o profil kandydata na kierowcę.',
        href: driverZoneRoutes.learnerJourney.format(),
        actionLabel: 'Sprawdź, co jest potrzebne',
    },
    {
        icon: Search,
        title: 'Kurs w szkole jazdy',
        description:
            'Porównaj oferty w swoim mieście: cenę, zakres godzin i terminy.',
        href: searchRoutes.categoryPicker.format(),
        actionLabel: 'Znajdź kurs',
        primary: true,
    },
    {
        icon: BookOpen,
        title: 'Teoria',
        description:
            'Ucz się z oficjalnej bazy pytań. Nie musisz być zapisany na kurs.',
        href: theoryRoutes.dashboard.format(),
        actionLabel: 'Zacznij naukę',
    },
];

// The pilot switches the search and the driver zone off (SCOPE-01), and an
// entry that opens on a 404 is worse than no entry, so those go with them.
const startEntries = START_ENTRIES.filter(
    (entry) => !isRouteDisabled(entry.href),
);

/**
 * What the screen owes somebody who has just registered.
 *
 * Not the empty state of the other blocks: an account with no course and no
 * answered questions is not a dashboard with zeros in it, it is a person who
 * needs a way in.
 */
export const StartBlock = ({ marker = false }: { marker?: boolean }) => (
    <Card marker={marker}>
        <CardHeader>
            <CardTitle>Od czego zaczniemy?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            {startEntries.map((entry) => (
                <div
                    key={entry.href}
                    className="border-border flex flex-col gap-3 border-b pb-4 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                    <div className="flex min-w-0 items-start gap-3">
                        <SignTile icon={entry.icon} variant="soft" size="sm" />
                        <div className="min-w-0 space-y-1">
                            <h3 className="font-bold">{entry.title}</h3>
                            <p className="text-muted-foreground text-sm">
                                {entry.description}
                            </p>
                        </div>
                    </div>

                    <Button
                        asChild
                        variant={entry.primary ? 'default' : 'outline'}
                        size="sm"
                        className="shrink-0"
                    >
                        <Link href={entry.href}>{entry.actionLabel}</Link>
                    </Button>
                </div>
            ))}
        </CardContent>
    </Card>
);
