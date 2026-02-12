'use client';

import type { LucideIcon } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';

import { cn } from '@/lib/cn';

interface PermissionPillProps {
    icon: LucideIcon;
    label: string;
}

export const PermissionPill = ({ icon, label }: PermissionPillProps) => (
    <span
        className={cn(
            'inline-flex items-center rounded-md',
            'border-border bg-card border px-2 py-1',
            'text-xs',
        )}
    >
        <BgIcon
            icon={icon}
            color="blue"
            size="default"
            className="me-2 rounded-md p-1"
            iconClassName="size-4"
        />
        {label}
    </span>
);
