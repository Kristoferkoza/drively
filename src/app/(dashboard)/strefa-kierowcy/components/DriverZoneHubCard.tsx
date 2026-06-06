import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import type { DriverZoneSectionDefinition } from '../lib/utils';

interface DriverZoneHubCardProps {
    section: DriverZoneSectionDefinition;
}

export const DriverZoneHubCard = ({ section }: DriverZoneHubCardProps) => (
    <Link href={section.href} className="group block h-full rounded-xl">
        <Card className="group-hover:border-primary/40 h-full transition-colors">
            <CardHeader className="space-y-4">
                <BgIcon icon={section.icon} color={section.color} size="lg" />

                <div className="space-y-2">
                    <h2 className="text-xl font-bold">{section.title}</h2>
                    <p className="text-muted-foreground text-sm text-balance">
                        {section.description}
                    </p>
                </div>
            </CardHeader>

            <CardContent>
                <span className="text-primary inline-flex items-center gap-2 text-sm font-bold">
                    {section.actionLabel}
                    <ArrowRight
                        className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                    />
                </span>
            </CardContent>
        </Card>
    </Link>
);
