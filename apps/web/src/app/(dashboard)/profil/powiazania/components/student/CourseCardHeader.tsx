import Link from 'next/link';

import { Building2 } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';
import { Badge, type BadgeVariant } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

interface CourseCardHeaderProps {
    category: string;
    title: string;
    href: string;
    isActive: boolean;
    badgeVariant: BadgeVariant;
    label: string;
    schoolName: string;
}

export const CourseCardHeader = ({
    category,
    title,
    href,
    isActive,
    badgeVariant,
    label,
    schoolName,
}: CourseCardHeaderProps) => (
    <div className="flex items-start gap-3">
        <div
            className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-md text-lg font-bold',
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
                {/* The link covers the card through its pseudo element: the whole card is clickable and
                    assistive technology gets one link named by the course. Same recipe as the search card. */}
                <Heading level={3}>
                    <Link
                        href={href}
                        className="focus-visible:focus-ring rounded-md after:absolute after:inset-0"
                    >
                        {title}
                    </Link>
                </Heading>

                <Badge variant={badgeVariant}>{label}</Badge>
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
