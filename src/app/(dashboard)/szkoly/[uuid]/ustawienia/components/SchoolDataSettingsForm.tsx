'use client';

import { useEffect } from 'react';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import { InputFormField, TextareaFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { updateSchoolSettingsAction } from '../lib/actions';
import {
    schoolSettingsDataUpdateSchema,
    type SchoolSettingsData,
} from '../lib/schemas';
import { SettingsFormNotice } from './SettingsFormNotice';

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
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateSchoolSettingsAction,
            schema: schoolSettingsDataUpdateSchema,
            defaultFormValues: {
                schoolUuid,
                section: 'data',
                name: settings.name,
                description: settings.description,
                city: settings.city,
                street: settings.street,
                postalCode: settings.postalCode,
                latitude: settings.latitude?.toString() ?? '',
                longitude: settings.longitude?.toString() ?? '',
                phone: settings.phone,
                email: settings.email,
                website: settings.website,
                imageUrl: settings.imageUrl,
                openingHours: settings.openingHours,
            },
        });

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
                <Form {...form}>
                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-6"
                        noValidate
                    >
                        <input
                            type="hidden"
                            value={schoolUuid}
                            {...form.register('schoolUuid')}
                        />
                        <input
                            type="hidden"
                            value="data"
                            {...form.register('section')}
                        />

                        <SettingsFormNotice canEdit={canEdit} />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <InputFormField
                                control={form.control}
                                name="name"
                                label="Nazwa szkoły"
                                className="sm:col-span-2"
                                disabled={!canEdit || pending}
                                required
                            />

                            <TextareaFormField
                                control={form.control}
                                name="description"
                                label="Opis szkoły"
                                className="sm:col-span-2"
                                disabled={!canEdit || pending}
                                placeholder="Krótki opis oferty, zespołu i sposobu prowadzenia kursów."
                            />

                            <InputFormField
                                control={form.control}
                                name="city"
                                label="Miasto"
                                disabled={!canEdit || pending}
                                required
                            />

                            <InputFormField
                                control={form.control}
                                name="street"
                                label="Ulica i numer"
                                disabled={!canEdit || pending}
                            />

                            <InputFormField
                                control={form.control}
                                name="postalCode"
                                label="Kod pocztowy"
                                disabled={!canEdit || pending}
                            />

                            <InputFormField
                                control={form.control}
                                name="latitude"
                                label="Szerokość geograficzna"
                                type="number"
                                step="0.000001"
                                inputMode="decimal"
                                disabled={!canEdit || pending}
                                placeholder="np. 52.229700"
                                description="Uzupełnij razem z długością, aby pokazać link Google Maps i filtrować szkoły po odległości."
                            />

                            <InputFormField
                                control={form.control}
                                name="longitude"
                                label="Długość geograficzna"
                                type="number"
                                step="0.000001"
                                inputMode="decimal"
                                disabled={!canEdit || pending}
                                placeholder="np. 21.013200"
                                description="Wartość możesz skopiować z dokładnej lokalizacji szkoły w Google Maps."
                            />

                            <InputFormField
                                control={form.control}
                                name="phone"
                                label="Telefon"
                                disabled={!canEdit || pending}
                            />

                            <InputFormField
                                control={form.control}
                                name="email"
                                label="E-mail"
                                type="email"
                                disabled={!canEdit || pending}
                            />

                            <InputFormField
                                control={form.control}
                                name="website"
                                label="Strona internetowa"
                                type="url"
                                disabled={!canEdit || pending}
                                placeholder="https://"
                            />

                            <InputFormField
                                control={form.control}
                                name="imageUrl"
                                label="Adres zdjęcia"
                                type="url"
                                disabled={!canEdit || pending}
                                placeholder="https://"
                            />

                            <InputFormField
                                control={form.control}
                                name="openingHours"
                                label="Godziny otwarcia"
                                disabled={!canEdit || pending}
                                placeholder="np. Pon-Pt 8:00-18:00"
                            />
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
                                Zapisz dane
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
