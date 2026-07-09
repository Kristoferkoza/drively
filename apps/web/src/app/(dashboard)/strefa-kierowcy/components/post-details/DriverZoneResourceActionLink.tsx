import type { ReactNode } from 'react';
import Link from 'next/link';

import type { LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface DriverZoneResourceActionLinkProps {
    href: string;
    label: ReactNode;
    icon: LucideIcon;
    variant?: 'default' | 'outline';
    isExternal?: boolean;
}

export const DriverZoneResourceActionLink = ({
    href,
    label,
    icon: Icon,
    variant = 'outline',
    isExternal = false,
}: DriverZoneResourceActionLinkProps) => (
    <Button
        asChild
        variant={variant}
        className="h-auto min-h-10 w-full justify-start text-left whitespace-normal sm:w-auto"
    >
        <Link
            href={href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noreferrer' : undefined}
        >
            <span className="min-w-0 wrap-break-word">{label}</span>
            <Icon className="size-4 shrink-0" aria-hidden="true" />
        </Link>
    </Button>
);
