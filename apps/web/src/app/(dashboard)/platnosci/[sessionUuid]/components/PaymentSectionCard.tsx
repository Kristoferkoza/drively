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
    contentClassName?: string;
}

export const PaymentSectionCard = ({
    icon: Icon,
    title,
    description,
    children,
    contentClassName,
}: PaymentSectionCardProps) => (
    <Card>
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
