import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface PaymentSectionCardProps {
    icon: LucideIcon;
    title: string;
    description: string;
    children: ReactNode;
    className?: string;
    contentClassName?: string;
}

export const PaymentSectionCard = ({
    icon: Icon,
    title,
    description,
    children,
    className,
    contentClassName,
}: PaymentSectionCardProps) => (
    <Card className={cn('bg-muted/30', className)}>
        <CardHeader>
            <CardTitle className="text-base">
                <IconText as="span" icon={Icon} size="sm" iconTone="default">
                    {title}
                </IconText>
            </CardTitle>
            <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className={cn('space-y-3', contentClassName)}>
            {children}
        </CardContent>
    </Card>
);
