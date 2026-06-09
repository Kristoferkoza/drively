import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import type { DriverZoneTopicDefinition } from '../lib/utils';

interface DriverZoneTopicCardProps {
    topic: DriverZoneTopicDefinition;
}

export const DriverZoneTopicCard = ({ topic }: DriverZoneTopicCardProps) => (
    <Link href={topic.href} className="group block h-full rounded-xl">
        <Card className="group-hover:border-primary/40 h-full transition-colors">
            <CardHeader className="space-y-4">
                <BgIcon icon={topic.icon} color={topic.color} size="lg" />

                <div className="space-y-2">
                    <h2 className="text-xl font-bold">{topic.title}</h2>
                    <p className="text-muted-foreground text-sm text-balance">
                        {topic.description}
                    </p>
                </div>
            </CardHeader>

            <CardContent>
                <span className="text-primary inline-flex items-center gap-2 text-sm font-bold">
                    {topic.actionLabel}
                    <ArrowRight
                        className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                    />
                </span>
            </CardContent>
        </Card>
    </Link>
);
