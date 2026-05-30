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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import type { FormState } from '@/types/formState';

import { updateSchoolSettingsAction } from '../lib/actions';
import type { SchoolSettingsData } from '../lib/schemas';
import { SettingsFormNotice } from './SettingsFormNotice';

const INITIAL_STATE: FormState = { success: false };

interface SchoolDataSettingsFormProps {
    schoolUuid: string;
    settings: SchoolSettingsData;
    canEdit: boolean;
}

export const SchoolDataSettingsForm = ({
    schoolUuid,
    settings,
    canEdit,
}: SchoolDataSettingsFormProps) => {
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
                <CardTitle>Dane szkoły</CardTitle>
                <CardDescription>
                    Aktualizuj dane publiczne, adresowe i kontaktowe widoczne w
                    profilu szkoły oraz używane w panelu pracy.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form action={formAction} className="space-y-6">
                    <input type="hidden" name="schoolUuid" value={schoolUuid} />
                    <input type="hidden" name="section" value="data" />

                    <SettingsFormNotice canEdit={canEdit} />

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2 sm:col-span-2">
                            <Label htmlFor="name">Nazwa szkoły</Label>
                            <Input
                                id="name"
                                name="name"
                                defaultValue={settings.name}
                                disabled={!canEdit || pending}
                                required
                            />
                        </div>

                        <div className="space-y-2 sm:col-span-2">
                            <Label htmlFor="description">Opis szkoły</Label>
                            <Textarea
                                id="description"
                                name="description"
                                defaultValue={settings.description}
                                disabled={!canEdit || pending}
                                placeholder="Krótki opis oferty, zespołu i sposobu prowadzenia kursów."
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="city">Miasto</Label>
                            <Input
                                id="city"
                                name="city"
                                defaultValue={settings.city}
                                disabled={!canEdit || pending}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="street">Ulica i numer</Label>
                            <Input
                                id="street"
                                name="street"
                                defaultValue={settings.street}
                                disabled={!canEdit || pending}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="postalCode">Kod pocztowy</Label>
                            <Input
                                id="postalCode"
                                name="postalCode"
                                defaultValue={settings.postalCode}
                                disabled={!canEdit || pending}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="phone">Telefon</Label>
                            <Input
                                id="phone"
                                name="phone"
                                defaultValue={settings.phone}
                                disabled={!canEdit || pending}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">E-mail</Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                defaultValue={settings.email}
                                disabled={!canEdit || pending}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="website">Strona internetowa</Label>
                            <Input
                                id="website"
                                name="website"
                                type="url"
                                defaultValue={settings.website}
                                disabled={!canEdit || pending}
                                placeholder="https://"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="imageUrl">Adres zdjęcia</Label>
                            <Input
                                id="imageUrl"
                                name="imageUrl"
                                type="url"
                                defaultValue={settings.imageUrl}
                                disabled={!canEdit || pending}
                                placeholder="https://"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="openingHours">
                                Godziny otwarcia
                            </Label>
                            <Input
                                id="openingHours"
                                name="openingHours"
                                defaultValue={settings.openingHours}
                                disabled={!canEdit || pending}
                                placeholder="np. Pon-Pt 8:00-18:00"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={!canEdit || pending}>
                            {pending ? (
                                <Spinner />
                            ) : (
                                <Save className="size-4" aria-hidden="true" />
                            )}
                            Zapisz dane
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};
