import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/formatters/date';

interface PricingSectionProps {
    id: string;
    title: string;
    description: string;
    icon: LucideIcon;
    isActive?: boolean;
    /** When the running period ends; null for no access or for lifetime access. */
    activeUntil?: Date | null;
    children: ReactNode;
    className?: string;
}

export const PricingSection = ({
    id,
    title,
    description,
    icon,
    isActive = false,
    activeUntil = null,
    children,
    className,
}: PricingSectionProps) => (
    <section id={id} className={cn('scroll-mt-24', className)}>
        <Card>
            <CardHeader className="gap-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <CardTitle>
                            <IconText icon={icon} iconTone="primary">
                                {title}
                            </IconText>
                        </CardTitle>
                        <p className="text-muted-foreground text-sm">
                            {description}
                        </p>
                        {/*
                         * A learner with time left used to see a buy button and
                         * not one word about the period already running. Saying
                         * that the next period is added is the whole point of
                         * counting it from the current expiry.
                         */}
                        {isActive && activeUntil && (
                            <p className="text-muted-foreground text-sm">
                                Kolejny zakup <strong>doliczy się</strong> do
                                bieżącego okresu, licząc od{' '}
                                {formatDate(activeUntil)}. Nie tracisz
                                opłaconych dni.
                            </p>
                        )}
                    </div>

                    {isActive && (
                        <Badge variant="success" className="self-start">
                            {activeUntil
                                ? `Masz dostęp do ${formatDate(activeUntil)}`
                                : 'Masz już dostęp'}
                        </Badge>
                    )}
                </div>
            </CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    </section>
);
