import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface PricingSectionProps {
    id: string;
    title: string;
    description: string;
    icon: LucideIcon;
    isActive?: boolean;
    children: ReactNode;
    className?: string;
}

export const PricingSection = ({
    id,
    title,
    description,
    icon,
    isActive = false,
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
                    </div>

                    {isActive && (
                        <Badge variant="success" className="self-start">
                            Masz już dostęp
                        </Badge>
                    )}
                </div>
            </CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    </section>
);
