'use client';

import { UserAvatar } from '@/components/UserAvatar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import { LogoutButton } from '@/app/(auth)/wyloguj/components/LogoutButton';
import { cn } from '@/lib/cn';

export interface DashboardAccount {
    fullName: string;
    email: string;
    avatarUrl: string | null;
}

export const AccountIdentity = ({
    account,
    className,
}: {
    account: DashboardAccount;
    className?: string;
}) => (
    <span className={cn('flex min-w-0 items-center gap-3', className)}>
        <UserAvatar
            avatarUrl={account.avatarUrl}
            fullName={account.fullName}
            className="size-8"
        />
        <span className="min-w-0 flex-1">
            <span className="text-foreground block truncate text-sm">
                {account.fullName}
            </span>
            <span className="text-muted-foreground block truncate text-xs">
                {account.email}
            </span>
        </span>
    </span>
);

// A popover rather than a dropdown menu: a menu keeps Tab from reaching a
// plain button, and the sign-out stays the one `LogoutButton`.
export const AccountMenu = ({
    account,
    collapsed,
}: {
    account: DashboardAccount;
    collapsed: boolean;
}) => (
    <Popover>
        <PopoverTrigger asChild>
            <button
                type="button"
                aria-label={collapsed ? account.fullName : undefined}
                title={collapsed ? account.fullName : undefined}
                className={cn(
                    'hover:bg-muted focus-visible:focus-ring flex min-h-11 w-full items-center rounded-md text-left transition-colors',
                    collapsed ? 'justify-center' : 'px-3 py-2',
                )}
            >
                {collapsed ? (
                    <UserAvatar
                        avatarUrl={account.avatarUrl}
                        fullName={account.fullName}
                        className="size-8"
                    />
                ) : (
                    <AccountIdentity account={account} />
                )}
            </button>
        </PopoverTrigger>
        <PopoverContent side="top" align="start" className="w-64 space-y-3">
            <AccountIdentity account={account} />
            <LogoutButton variant="ghost" className="w-full" />
        </PopoverContent>
    </Popover>
);
