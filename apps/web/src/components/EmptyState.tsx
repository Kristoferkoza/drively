import type { ComponentProps, ReactNode } from 'react';
import Link from 'next/link';

import { Inbox, type LucideIcon } from 'lucide-react';

import { StateFrame, type StateFrameProps } from '@/components/StateFrame';
import { Button } from '@/components/ui/button';

type EmptyStateActionProps = Omit<
    ComponentProps<typeof Button>,
    'asChild' | 'children'
> & {
    children: ReactNode;
    href?: string;
    icon?: LucideIcon;
};

export const EmptyStateAction = ({
    children,
    href,
    icon: Icon,
    ...buttonProps
}: EmptyStateActionProps) => {
    if (href) {
        return (
            <Button asChild {...buttonProps}>
                <Link href={href}>
                    <span>{children}</span>
                    {Icon && (
                        <Icon className="size-5 shrink-0" aria-hidden="true" />
                    )}
                </Link>
            </Button>
        );
    }

    return (
        <Button type="button" {...buttonProps}>
            <span>{children}</span>
            {Icon && <Icon className="size-5 shrink-0" aria-hidden="true" />}
        </Button>
    );
};

// An empty state explains and leads to an action, in the sign's own blue.
// A list a search or filter emptied passes SearchX itself; the default says nothing is here yet.
export const EmptyState = ({
    icon = Inbox,
    ...props
}: StateFrameProps & { icon?: LucideIcon }) => (
    <StateFrame icon={icon} {...props} />
);
