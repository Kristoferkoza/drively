'use client';

import { useActionState, useEffect } from 'react';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import type { FormState } from '@/types/formState';

import { updateSchoolSettingsAction } from '../lib/actions';
import type { SchoolSettingsPreferences } from '../lib/schemas';
import { SettingsFormNotice } from './SettingsFormNotice';

const INITIAL_STATE: FormState = { success: false };

interface SchoolPreferencesSettingsFormProps {
    schoolUuid: string;
    preferences: SchoolSettingsPreferences;
    canEdit: boolean;
}

export const SchoolPreferencesSettingsForm = ({
    schoolUuid,
    preferences,
    canEdit,
}: SchoolPreferencesSettingsFormProps) => {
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
        <Card>
            <CardHeader>
                <CardTitle>Preferencje szkoły</CardTitle>
                <CardDescription>
                    Kontroluj podstawowe zachowanie profilu szkoły i widoczność w
                    publicznych częściach aplikacji.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form action={formAction} className="space-y-6">
                    <input type="hidden" name="schoolUuid" value={schoolUuid} />
                    <input type="hidden" name="section" value="preferences" />

                    <SettingsFormNotice canEdit={canEdit} />

                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-4">
                        <input
                            type="checkbox"
                            name="isActive"
                            defaultChecked={preferences.isActive}
                            disabled={!canEdit || pending}
                            className="border-input mt-1 size-4 rounded"
                        />
                        <span>
                            <span className="block font-bold">
                                Szkoła aktywna w systemie
                            </span>
                            <span className="text-muted-foreground mt-1 block text-sm">
                                Aktywna szkoła jest dostępna w publicznej wyszukiwarce i
                                może obsługiwać bieżące przepływy zapisów oraz panelu pracy.
                                Wyłączenie tej opcji ukrywa ją z publicznych wyników.
                            </span>
                        </span>
                    </label>

                    <div className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
                        Bardziej szczegółowe preferencje, takie jak automatyczne zapisy,
                        domyślne reguły planowania lekcji czy polityka widoczności opinii,
                        powinny trafić tutaj jako osobne pola po dodaniu ich do modelu
                        backendowego.
                    </div>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={!canEdit || pending}>
                            {pending ? (
                                <Spinner className="size-4" />
                            ) : (
                                <Save className="size-4" aria-hidden="true" />
                            )}
                            Zapisz preferencje
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};
