import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { driverZoneRoutes } from '@/lib/routes';

const LIBRARY_LINKS = [
    {
        label: 'Materiały edukacyjne',
        description:
            'Nagrania, poradniki i checklisty od instruktorów oraz twórców.',
        href: driverZoneRoutes.educationalMaterials.format(),
    },
    {
        label: 'Aktualności prawne',
        description:
            'Zmiany w przepisach, egzaminach i formalnościach, opisane po ludzku.',
        href: driverZoneRoutes.legalUpdates.format(),
    },
];

/**
 * The way to the reading material, without the tile grid that used to stand
 * here. Two rows, no colours per module, no counters showing zero: this is
 * navigation, and navigation is not a dashboard.
 */
export const DriverZoneLibraryLinks = () => (
    <Card>
        <CardHeader>
            <CardTitle>Do poczytania</CardTitle>
        </CardHeader>
        <CardContent className="divide-border divide-y p-0">
            {LIBRARY_LINKS.map((link) => (
                <div
                    key={link.href}
                    className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                    <div className="min-w-0 space-y-1">
                        <p className="font-bold">{link.label}</p>
                        <p className="text-muted-foreground text-sm">
                            {link.description}
                        </p>
                    </div>

                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        icon={ArrowRight}
                        iconPosition="end"
                        className="w-full shrink-0 max-sm:min-h-11 sm:w-auto"
                    >
                        <Link href={link.href}>Otwórz</Link>
                    </Button>
                </div>
            ))}
        </CardContent>
    </Card>
);
