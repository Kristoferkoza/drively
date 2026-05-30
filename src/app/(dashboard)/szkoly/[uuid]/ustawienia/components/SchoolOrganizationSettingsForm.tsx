'use client';

import { useActionState, useEffect } from 'react';
import Link from 'next/link';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import type { FormState } from '@/types/formState';

import { updateSchoolSettingsAction } from '../lib/actions';
import type { SchoolSettingsOrganization } from '../lib/schemas';
import { SettingsFormNotice } from './SettingsFormNotice';

const INITIAL_STATE: FormState = { success: false };

const formatDateTime = (value: string | null): string => {
    if (!value) return 'Brak daty weryfikacji';
    return new Intl.DateTimeFormat('pl-PL', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value));
};

interface StatTileProps {
    label: string;
    value: number | string;
    href?: string;
}

const StatTile = ({ label, value, href }: StatTileProps) => {
    const content = (
        <div className="bg-muted/40 hover:bg-muted/70 rounded-xl border p-4 transition-colors">
            <p className="text-muted-foreground text-sm">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
        </div>
    );

    if (!href) return content;

    return (
        <Link href={href} className="block">
            {content}
        </Link>
    );
};

interface SchoolOrganizationSettingsFormProps {
    schoolUuid: string;
    organization: SchoolSettingsOrganization;
    canEdit: boolean;
}

export const SchoolOrganizationSettingsForm = ({
    schoolUuid,
    organization,
    canEdit,
}: SchoolOrganizationSettingsFormProps) => {
    const [state, formAction, pending] = useActionState(
        updateSchoolSettingsAction,
        INITIAL_STATE,
    );

    useEffect(() => {
        if (!state.message) return;
        if (state.success) toast.success(state.message);
        else toast.error(state.message);
    }, [state.message, state.success]);

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Organizacja szkoły</CardTitle>
                    <CardDescription>
                        Zarządzaj danymi rejestrowymi szkoły i sprawdzaj
                        podstawowe liczniki operacyjne.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form action={formAction} className="space-y-6">
                        <input
                            type="hidden"
                            name="schoolUuid"
                            value={schoolUuid}
                        />
                        <input
                            type="hidden"
                            name="section"
                            value="organization"
                        />

                        <SettingsFormNotice canEdit={canEdit} />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="joinCode">Kod dołączenia</Label>
                                <Input
                                    id="joinCode"
                                    value={organization.joinCode}
                                    readOnly
                                    aria-describedby="joinCode-help"
                                />
                                <p
                                    id="joinCode-help"
                                    className="text-muted-foreground text-xs"
                                >
                                    Kod służy do wysyłania próśb o dołączenie do
                                    kadry szkoły.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label>Status rejestru</Label>
                                <div className="bg-muted/40 flex min-h-12 items-center gap-2 rounded-md border px-3 py-2">
                                    <Badge
                                        variant={
                                            organization.isRegistryVerified
                                                ? 'default'
                                                : 'secondary'
                                        }
                                    >
                                        {organization.isRegistryVerified
                                            ? 'Zweryfikowana'
                                            : 'Niezweryfikowana'}
                                    </Badge>
                                    <span className="text-muted-foreground text-sm">
                                        {formatDateTime(
                                            organization.registryVerifiedAt,
                                        )}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="registryNumber">
                                    Numer w rejestrze
                                </Label>
                                <Input
                                    id="registryNumber"
                                    name="registryNumber"
                                    defaultValue={organization.registryNumber}
                                    disabled={!canEdit || pending}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="registryAuthority">
                                    Organ prowadzący rejestr
                                </Label>
                                <Input
                                    id="registryAuthority"
                                    name="registryAuthority"
                                    defaultValue={
                                        organization.registryAuthority
                                    }
                                    disabled={!canEdit || pending}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={!canEdit || pending}
                            >
                                {pending ? (
                                    <Spinner />
                                ) : (
                                    <Save
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                                Zapisz organizację
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile
                    label="Aktywni pracownicy"
                    value={organization.activeStaffCount}
                    href={`/szkoly/${schoolUuid}/pracownicy`}
                />
                <StatTile
                    label="Aktywne pojazdy"
                    value={organization.activeVehiclesCount}
                    href={`/szkoly/${schoolUuid}/pojazdy`}
                />
                <StatTile
                    label="Aktywne oferty kursów"
                    value={organization.activeCourseOffersCount}
                    href={`/szkoly/${schoolUuid}/cennik`}
                />
                <StatTile
                    label="Aktywni kursanci"
                    value={organization.activeStudentsCount}
                    href={`/szkoly/${schoolUuid}/kursanci`}
                />
            </div>
        </div>
    );
};
