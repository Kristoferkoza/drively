'use client';

import { useTransition } from 'react';
import Link from 'next/link';

import { ArrowRight, Building2, Power } from 'lucide-react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';

import { deactivateSchoolBranchAction } from '../../lib/branches/actions';
import type { SchoolBranches } from '../../lib/branches/schemas';

interface SchoolBranchListProps {
    schoolSlug: string;
    branches: SchoolBranches;
    canEdit: boolean;
}

const formatAddress = (branch: SchoolBranches[number]) =>
    [branch.street, [branch.postalCode, branch.city].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join(', ');

export const SchoolBranchList = ({
    schoolSlug,
    branches,
    canEdit,
}: SchoolBranchListProps) => {
    const [pending, startTransition] = useTransition();

    const handleDeactivate = (branchUuid: string) => {
        startTransition(async () => {
            const result = await deactivateSchoolBranchAction(
                schoolSlug,
                branchUuid,
            );
            if (result.success) toast.success(result.message);
            else
                toast.error(
                    result.message ?? 'Nie udało się wyłączyć oddziału.',
                );
        });
    };

    if (branches.length === 0) {
        return (
            <EmptyState
                icon={Building2}
                title="Brak oddziałów"
                description="Każda szkoła ma oddział główny. Jeśli go tu nie widzisz, odśwież stronę."
                variant="compact"
            />
        );
    }

    return (
        <ul className="space-y-3">
            {branches.map((branch) => (
                <li key={branch.uuid}>
                    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold">{branch.name}</span>

                                {branch.isDefault && (
                                    <Badge variant="pending" showIcon={false}>
                                        Główny
                                    </Badge>
                                )}

                                {!branch.isActive && (
                                    <Badge variant="default">Wyłączony</Badge>
                                )}
                            </div>

                            <p className="text-muted-foreground text-sm">
                                {formatAddress(branch) || 'Brak adresu'}
                            </p>

                            <p className="text-muted-foreground text-xs">
                                {branch.staffCount === 0
                                    ? 'Nikt nie jest przypisany wyłącznie do tego oddziału'
                                    : `Przypisani wyłącznie tutaj: ${branch.staffCount}`}
                            </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                asChild
                                icon={ArrowRight}
                                iconPosition="end"
                            >
                                <Link
                                    href={schoolRoutes.schoolBranch.format({
                                        schoolSlug,
                                        branchUuid: branch.uuid,
                                    })}
                                >
                                    Szczegóły
                                </Link>
                            </Button>

                            {canEdit &&
                                branch.isActive &&
                                !branch.isDefault && (
                                    <ConfirmDialog
                                        variant="destructive"
                                        trigger={
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                icon={Power}
                                                disabled={pending}
                                            >
                                                Wyłącz oddział
                                            </Button>
                                        }
                                        title={`Wyłączyć oddział ${branch.name}?`}
                                        description="Historia oddziału zostaje, lekcje, pojazdy i zapisy nadal będą do niego przypisane. Oddział przestanie się pojawiać przy nowych przypisaniach."
                                        confirmLabel="Wyłącz oddział"
                                        onConfirm={() =>
                                            handleDeactivate(branch.uuid)
                                        }
                                    />
                                )}
                        </div>
                    </Card>
                </li>
            ))}
        </ul>
    );
};
