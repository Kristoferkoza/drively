'use client';

import { Save } from 'lucide-react';

import { CheckboxFormField, InputFormField } from '@/components/form-fields';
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

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { updateSchoolSettingsAction } from '../../lib/settings/actions';
import {
    schoolSettingsPreferencesUpdateSchema,
    type SchoolSettingsPreferences,
} from '../../lib/settings/schemas';
import { SettingsFormNotice } from './SettingsFormNotice';

interface SchoolPreferencesSettingsFormProps {
    schoolSlug: string;
    preferences: SchoolSettingsPreferences;
    canEdit: boolean;
}

export const SchoolPreferencesSettingsForm = ({
    schoolSlug,
    preferences,
    canEdit,
}: SchoolPreferencesSettingsFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateSchoolSettingsAction,
            schema: schoolSettingsPreferencesUpdateSchema,
            defaultFormValues: {
                schoolSlug,
                section: 'preferences',
                isActive: preferences.isActive,
                cancellationPolicyHours: String(
                    preferences.cancellationPolicyHours,
                ),
            },
        });

    useFormStateToast(state);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Preferencje szkoły</CardTitle>
                <CardDescription>
                    Kontroluj podstawowe zachowanie profilu szkoły i widoczność
                    w publicznych częściach aplikacji.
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
                            value={schoolSlug}
                            {...form.register('schoolSlug')}
                        />
                        <input
                            type="hidden"
                            value="preferences"
                            {...form.register('section')}
                        />

                        <SettingsFormNotice canEdit={canEdit} />

                        <CheckboxFormField
                            control={form.control}
                            name="isActive"
                            label="Szkoła aktywna w systemie"
                            description="Aktywna szkoła jest dostępna w publicznej wyszukiwarce i może obsługiwać bieżące przepływy zapisów oraz panelu pracy. Wyłączenie tej opcji ukrywa ją z publicznych wyników."
                            disabled={!canEdit || pending}
                            labelClassName="cursor-pointer font-bold"
                        />

                        <InputFormField
                            control={form.control}
                            name="cancellationPolicyHours"
                            label="Minimalne wyprzedzenie zmian rezerwacji przez kursanta (h)"
                            description="Kursant może samodzielnie odwołać lub przełożyć jazdę najpóźniej tyle godzin przed jej startem. 0 oznacza możliwość zmian do samego startu."
                            inputMode="numeric"
                            placeholder="24"
                            disabled={!canEdit || pending}
                        />

                        {/* The box used to describe a backlog item to the
                            school ("should land here once added to the backend
                            model"): a note for developers, in developer words,
                            on a screen for driving-school staff. What a user
                            needs here is where the rest of the settings are,
                            not what has not been built. */}
                        <div className="bg-muted/40 text-muted-foreground rounded-lg border p-4 text-sm">
                            To wszystkie preferencje, które ustawia się w tym
                            miejscu. Godziny pracy, oddziały i dane szkoły mają
                            własne zakładki powyżej.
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
                                Zapisz preferencje
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
