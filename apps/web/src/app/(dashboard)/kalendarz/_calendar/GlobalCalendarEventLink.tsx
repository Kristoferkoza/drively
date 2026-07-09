import Link from 'next/link';

import { ArrowUpRight } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { buttonVariants } from '@/components/ui/button';

interface GlobalCalendarEventLinkProps {
    href: string;
    label: string;
}

export const GlobalCalendarEventLink = ({
    href,
    label,
}: GlobalCalendarEventLinkProps) => (
    <Link
        href={href}
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
    >
        <IconText icon={ArrowUpRight}>{label}</IconText>
    </Link>
);
