import { Building2 } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge, type BadgeVariant } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

interface CourseCardHeaderProps {
    category: string;
    title: string;
    isActive: boolean;
    badgeVariant: BadgeVariant;
    label: string;
    schoolName: string;
}

export const CourseCardHeader = ({
    category,
    title,
    isActive,
    badgeVariant,
    label,
    schoolName,
}: CourseCardHeaderProps) => (
    <div className="flex items-start gap-3">
        <div
            className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-full text-lg font-bold',
                isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground',
            )}
            aria-hidden="true"
        >
            {category}
        </div>

        <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="font-bold">{title}</h3>

                <Badge
                    variant={badgeVariant}
                    className="text-xxs"
                    showIcon={false}
                >
                    {label}
                </Badge>
            </div>

            <IconText
                icon={Building2}
                className="text-muted-foreground gap-1 text-xs"
                iconClassName="size-3"
            >
                {schoolName}
            </IconText>
        </div>
    </div>
);
