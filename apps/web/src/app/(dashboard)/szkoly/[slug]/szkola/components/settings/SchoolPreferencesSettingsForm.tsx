'use client';

import { CheckboxFormField, InputFormField } from '@/components/form-fields';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { updateSchoolSettingsAction } from '../../lib/settings/actions';
import {
    schoolSettingsPreferencesUpdateSchema,
    type SchoolSettingsPreferences,
} from '../../lib/settings/schemas';
import { SchoolSettingsFormCard } from './SchoolSettingsFormCard';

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
        <SchoolSettingsFormCard
            title="Preferencje szkoły"
            description="Kontroluj podstawowe zachowanie profilu szkoły i widoczność w publicznych częściach aplikacji."
            schoolSlug={schoolSlug}
            section="preferences"
            canEdit={canEdit}
            pending={pending}
            submitLabel="Zapisz preferencje"
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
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

            {/* The box used to describe a backlog item to the school ("should
                land here once added to the backend model"): a note for
                developers, in developer words, on a screen for driving-school
                staff. What a user needs here is where the rest of the settings
                are, not what has not been built. */}
            <div className="bg-muted/40 text-muted-foreground rounded-md border p-4 text-sm">
                To wszystkie preferencje, które ustawia się w tym miejscu.
                Godziny pracy, oddziały i dane szkoły mają własne zakładki
                powyżej.
            </div>
        </SchoolSettingsFormCard>
    );
};
