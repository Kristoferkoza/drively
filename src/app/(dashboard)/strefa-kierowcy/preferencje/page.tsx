import type { Metadata } from 'next';

import { SlidersHorizontal } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { getLicenseCategoryShortOptions } from '@/lib/category';
import { getLicenseCategories } from '@/lib/category/api';
import { driverZoneRoutes } from '@/lib/routes';

import { updateDriverZoneUserPreferences } from '../lib/actions';
import {
    getDriverZonePostFilterOptions,
    getDriverZoneUserPreferences,
} from '../lib/api';
import type { DriverZoneUserPreferences } from '../lib/schemas';

import { JobOfferPreferencesSection } from './JobOfferPreferencesSection';

export const metadata: Metadata = {
    title: 'Preferencje - Strefa kierowcy',
};

const topicOptions: SelectOption[] = [
    { value: 'EDUCATIONAL_MATERIALS', label: 'Materiały edukacyjne' },
    { value: 'LEGAL_UPDATES', label: 'Zmiany prawne' },
    { value: 'JOB_OFFERS', label: 'Oferty pracy' },
    { value: 'EXAM_PREPARATION', label: 'Egzamin' },
    { value: 'FORMALITIES', label: 'Formalności' },
    { value: 'AFTER_PASSING', label: 'Po zdaniu' },
    { value: 'DRIVER_CAREER', label: 'Kariera kierowcy' },
];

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

const getPreferencesStatusMessage = (status: string | undefined) => {
    switch (status) {
        case 'saved':
            return {
                tone: 'success' as const,
                title: 'Preferencje zapisane',
                description:
                    'Twoje ustawienia Strefy kierowcy zostały zapisane.',
            };
        case 'job-interest-conflict':
            return {
                tone: 'error' as const,
                title: 'Popraw preferencje ofert pracy',
                description:
                    'Nie można jednocześnie wybrać typów ofert pracy i oznaczyć, ' +
                    'że oferty pracy Cię nie interesują.',
            };
        case 'error':
            return {
                tone: 'error' as const,
                title: 'Nie udało się zapisać preferencji',
                description:
                    'Sprawdź formularz i spróbuj ponownie. Jeżeli problem wróci, odśwież stronę.',
            };
        case undefined:
            return null;
        default:
            return null;
    }
};

interface DriverZonePreferencesPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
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

export default async function DriverZonePreferencesPage({
    searchParams,
}: DriverZonePreferencesPageProps) {
    const [preferences, categories, materialOptions, jobOptions, params] =
        await Promise.all([
            getDriverZoneUserPreferences(),
            getLicenseCategories(),
            getDriverZonePostFilterOptions('EDUCATIONAL_MATERIAL'),
            getDriverZonePostFilterOptions('JOB_OFFER'),
            searchParams,
        ]);
    const preferencesStatus = params.preferencesStatus;
    const statusMessage = getPreferencesStatusMessage(
        typeof preferencesStatus === 'string' ? preferencesStatus : undefined,
    );

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={SlidersHorizontal}
                title="Preferencje Strefy kierowcy"
                description={
                    'Wybierz kategorie, etap kursu i tematy, które mają być podstawą ' +
                    'przyszłych rekomendacji materiałów, zmian prawnych i ofert pracy.'
                }
                iconColor="green"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            />

            {statusMessage && (
                <div
                    className={
                        statusMessage.tone === 'success'
                            ? 'border-primary/30 bg-primary/5 rounded-lg border p-4'
                            : 'border-destructive/30 bg-destructive/5 rounded-lg border p-4'
                    }
                >
                    <p className="text-sm font-bold">{statusMessage.title}</p>
                    <p className="text-muted-foreground mt-1 text-sm">
                        {statusMessage.description}
                    </p>
                </div>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Moje ustawienia</CardTitle>
                </CardHeader>
                <CardContent>
                    <form
                        action={updateDriverZoneUserPreferences}
                        className="space-y-8"
                    >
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
                                options={materialOptions.courseStages}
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
                            options={materialOptions.learningCategories}
                            selectedValues={preferences.learningCategories}
                        />

                        <JobOfferPreferencesSection
                            options={jobOptions.jobOfferTypes}
                            selectedValues={preferences.jobOfferTypes}
                            interestedInJobOffers={
                                preferences.interestedInJobOffers
                            }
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
                                defaultChecked={
                                    preferences.notifyAboutRecommendations
                                }
                                className="mt-0.5"
                            />
                            <span>
                                Chcę otrzymywać powiadomienia, gdy Drively
                                zacznie generować rekomendacje zgodne z moimi
                                preferencjami.
                            </span>
                        </Label>

                        <div className="flex justify-end">
                            <Button type="submit">Zapisz preferencje</Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
