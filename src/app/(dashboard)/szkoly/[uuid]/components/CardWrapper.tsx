import { ChevronRightIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface CardWrapperProps {
    title: string;
    children: React.ReactNode;
    contentClassName?: string;
}

export const CardWrapper = ({
    title,
    children,
    contentClassName,
}: CardWrapperProps) => (
    <Card>
        <CardHeader>
            <div className="flex items-center justify-between gap-2">
                <CardTitle>{title}</CardTitle>
                <Button size="sm" variant="link">
                    Szczegóły{' '}
                    <ChevronRightIcon
                        className="size-4 shrink-0 text-inherit"
                        aria-hidden="true"
                    />
                </Button>
            </div>
        </CardHeader>

        <CardContent className={cn('pt-0', contentClassName)}>
            {children}
        </CardContent>
    </Card>
);
