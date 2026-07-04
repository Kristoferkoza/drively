'use client';

import Link from 'next/link';

import { BellRing, MoreHorizontal, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePostKind } from '../../lib/schemas';
import {
    getDriverZoneHeaderPrimaryAction,
    getDriverZoneHeaderSecondaryActions,
} from './headerActions';

interface DriverZoneKindPageHeaderActionsProps {
    kind: DriverZonePostKind;
}

export const DriverZoneKindPageHeaderActions = ({
    kind,
}: DriverZoneKindPageHeaderActionsProps) => {
    const secondaryActions = getDriverZoneHeaderSecondaryActions(kind);
    const primaryAction = getDriverZoneHeaderPrimaryAction(kind);

    if (kind === 'LEGAL_UPDATE') {
        return (
            <div className="flex">
                <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="w-full sm:w-auto"
                >
                    <Link
                        href={driverZoneRoutes.legalUpdateSubscriptions.format()}
                    >
                        <BellRing
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Powiadomienia
                    </Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {/* Desktop: pelen zestaw przyciskow */}
            <div className="hidden gap-2 sm:flex sm:flex-wrap">
                {secondaryActions.map(({ href, label, icon: Icon }) => (
                    <Button key={href} asChild size="sm" variant="outline">
                        <Link href={href}>
                            <Icon
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {label}
                        </Link>
                    </Button>
                ))}

                {primaryAction && (
                    <Button asChild size="sm">
                        <Link href={primaryAction.href}>
                            <Plus
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {primaryAction.label}
                        </Link>
                    </Button>
                )}
            </div>

            {/* Mobile: primary + menu "Wiecej" */}
            <div className="flex gap-2 sm:hidden">
                {primaryAction && (
                    <Button asChild size="sm" className="flex-1">
                        <Link href={primaryAction.href}>
                            <Plus
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {primaryAction.label}
                        </Link>
                    </Button>
                )}

                {secondaryActions.length > 0 && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button type="button" size="sm" variant="outline">
                                <MoreHorizontal
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                Wiecej
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            {secondaryActions.map(
                                ({ href, label, icon: Icon }) => (
                                    <DropdownMenuItem key={href} asChild>
                                        <Link href={href}>
                                            <Icon
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            {label}
                                        </Link>
                                    </DropdownMenuItem>
                                ),
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
        </div>
    );
};
