'use client';

import { useTransition } from 'react';

import { Building2, Power } from 'lucide-react';
import { toast } from 'sonner';

import { EmptyState } from '@/components/EmptyState';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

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
                                    <Badge variant="secondary">Główny</Badge>
                                )}

                                {!branch.isActive && (
                                    <Badge variant="secondary">Wyłączony</Badge>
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

                        {canEdit && branch.isActive && !branch.isDefault && (
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={pending}
                                    >
                                        <Power
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Wyłącz oddział
                                    </Button>
                                </AlertDialogTrigger>

                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>
                                            Wyłączyć oddział {branch.name}?
                                        </AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Historia oddziału zostaje — lekcje,
                                            pojazdy i zapisy nadal będą do niego
                                            przypisane. Oddział przestanie się
                                            pojawiać przy nowych przypisaniach.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>

                                    <AlertDialogFooter>
                                        <AlertDialogCancel>
                                            Anuluj
                                        </AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={() =>
                                                handleDeactivate(branch.uuid)
                                            }
                                        >
                                            Wyłącz oddział
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        )}
                    </Card>
                </li>
            ))}
        </ul>
    );
};
