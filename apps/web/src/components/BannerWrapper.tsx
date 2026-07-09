import type { ReactNode } from 'react';

import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface GradientStatCardProps {
    children: ReactNode;
    className?: string;
    contentClassName?: string;
}

export const BannerWrapper = ({
    children,
    className,
    contentClassName,
}: GradientStatCardProps) => (
    <Card
        className={cn(
            'from-primary to-primary/80 text-primary-foreground relative overflow-hidden rounded-lg border-0 bg-linear-to-br',
            className,
        )}
    >
        <div className="absolute -top-8 -right-8 size-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -right-4 -bottom-12 size-32 rounded-full bg-white/5 blur-xl" />

        <CardContent
            className={cn('relative space-y-4 p-4 sm:p-6', contentClassName)}
        >
            {children}
        </CardContent>
    </Card>
);
