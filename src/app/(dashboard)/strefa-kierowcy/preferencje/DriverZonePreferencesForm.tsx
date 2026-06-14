'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { SingleSelect, type SelectOption } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { getLicenseCategoryShortOptions } from '@/lib/category';
import type { LicenseCategory } from '@/lib/category/schemas';
import { driverZoneRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import { updateDriverZoneUserPreferences } from '../lib/actions';
import type { DriverZoneUserPreferences } from '../lib/schemas';

import { JobOfferPreferencesSection } from './JobOfferPreferencesSection';

const INITIAL_STATE: FormState = { success: false };

const topicOptions: SelectOption[] = [
    { value: 'EDUCATIONAL_MATERIALS', label: 'Materiały edukacyjne' },
    { value: 'LEGAL_UPDATES', label: 'Zmiany prawne' },
    { value: 'JOB_OFFERS', label: 'Oferty pracy' },
    { value: 'EXAM_PREPARATION', label: 'Egzamin' },
    { value: 'FORMALITIES', label: 'Formalności' },
    { value: 'AFTER_PASSING', label: 'Po zdaniu' },
    { value: 'DRIVER_CAREER', label: 'Kariera kierowcy' },
];

interface DriverZonePreferencesFormProps {
    categories: LicenseCategory[];
    jobOfferTypeOptions: SelectOption[];
    learningCategoryOptions: SelectOption[];
    preferences: DriverZoneUserPreferences;
    courseStageOptions: SelectOption[];
}

interface PreferenceCheckboxGridProps {
    title: string;
    description: string;
    name: keyof Pick<
        DriverZoneUserPreferences,
        'licenseCategories' | 'topics' | 'learningCategories'
    >;
    options: SelectOption[];
    selectedValues: string[];
}

const PreferenceCheckboxGrid = ({
    title,
    description,
    name,
    options,
    selectedValues,
}: PreferenceCheckboxGridProps) => (
    <section className="space-y-3">
        <div className="space-y-1">
            <h2 className="text-base font-bold">{title}</h2>
            <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {options.map((option) => {
                const id = `${name}-${option.value}`;

                return (
                    <Label
                        key={option.value}
                        htmlFor={id}
                        className="flex items-start gap-3 rounded-lg border p-4 text-sm leading-relaxed"
                    >
                        <Checkbox
                            id={id}
                            name={name}
                            value={option.value}
                            defaultChecked={selectedValues.includes(
                                option.value,
                            )}
                            className="mt-0.5"
                        />
                        <span>{option.label}</span>
                    </Label>
                );
            })}
        </div>
    </section>
);

export const DriverZonePreferencesForm = ({
    categories,
    courseStageOptions,
    jobOfferTypeOptions,
    learningCategoryOptions,
    preferences,
}: DriverZonePreferencesFormProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        updateDriverZoneUserPreferences,
        INITIAL_STATE,
    );

    useFormStateToast(state, {
        successDescription:
            'Za chwilę wrócisz do Strefy kierowcy z odświeżonymi rekomendacjami.',
        onSuccess: () => {
            router.push(driverZoneRoutes.hub.format());
        },
    });

    return (
        <form action={formAction} className="space-y-8">
            <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="city">Miasto</Label>
                    <Input
                        id="city"
                        name="city"
                        defaultValue={preferences.city}
                        placeholder="np. Warszawa"
                        maxLength={120}
                    />
                </div>
                <SingleSelect
                    id="courseStage"
                    name="courseStage"
                    label="Etap kursu"
                    options={courseStageOptions}
                    defaultValue={preferences.courseStage}
                    placeholder="Wybierz etap"
                    clearOptionText="Brak wybranego etapu"
                />
            </div>

            <PreferenceCheckboxGrid
                title="Kategorie prawa jazdy"
                description={
                    'Na tej podstawie łatwiej będzie pokazywać lokalne ' +
                    'treści i oferty dopasowane do Twojego celu.'
                }
                name="licenseCategories"
                options={getLicenseCategoryShortOptions(categories)}
                selectedValues={preferences.licenseCategories}
            />

            <PreferenceCheckboxGrid
                title="Interesujące tematy"
                description={
                    'Zaznacz obszary Strefy kierowcy, do których ' +
                    'chcesz najczęściej wracać.'
                }
                name="topics"
                options={topicOptions}
                selectedValues={preferences.topics}
            />

            <PreferenceCheckboxGrid
                title="Obszary nauki"
                description={
                    'Te preferencje będą przydatne przy rekomendowaniu ' +
                    'materiałów edukacyjnych.'
                }
                name="learningCategories"
                options={learningCategoryOptions}
                selectedValues={preferences.learningCategories}
            />

            <JobOfferPreferencesSection
                options={jobOfferTypeOptions}
                selectedValues={preferences.jobOfferTypes}
                interestedInJobOffers={preferences.interestedInJobOffers}
            />

            <input
                type="hidden"
                name="notifyAboutRecommendations"
                value="false"
            />
            <Label
                htmlFor="notifyAboutRecommendations"
                className="flex items-start gap-3 rounded-lg border p-4 text-sm leading-relaxed"
            >
                <Checkbox
                    id="notifyAboutRecommendations"
                    name="notifyAboutRecommendations"
                    value="true"
                    defaultChecked={preferences.notifyAboutRecommendations}
                    className="mt-0.5"
                />
                <span>
                    Chcę otrzymywać powiadomienia, gdy Drively zacznie generować
                    rekomendacje zgodne z moimi preferencjami.
                </span>
            </Label>

            <div className="flex justify-end">
                <Button type="submit" disabled={pending}>
                    {pending && <Spinner />}
                    Zapisz preferencje
                </Button>
            </div>
        </form>
    );
};
