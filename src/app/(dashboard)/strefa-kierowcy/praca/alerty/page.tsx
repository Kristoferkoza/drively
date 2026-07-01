import type { Metadata } from 'next';

import { BellRing, PauseCircle, PlayCircle, Trash2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState } from '@/components/EmptyState';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { getLicenseCategoryShortOptions } from '@/lib/category';
import { getLicenseCategories } from '@/lib/category/api';
import { driverZoneRoutes } from '@/lib/routes';

import {
    createJobAlert,
    deleteJobAlert,
    toggleJobAlert,
} from '../../lib/actions';
import {
    getDriverZoneJobAlerts,
    getDriverZonePostFilterOptions,
} from '../../lib/api';
import type {
    DriverZoneJobAlert,
    DriverZonePostFilterOptions,
} from '../../lib/schemas';

export const metadata: Metadata = {
    title: 'Alerty ofert pracy - Strefa kierowcy',
};

const ALL_OPTION_VALUE = '';

interface AlertSelectProps {
    label: string;
    name: string;
    options: SelectOption[];
}

const AlertSelect = ({ label, name, options }: AlertSelectProps) => (
    <SingleSelect
        id={name}
        name={name}
        label={label}
        options={options}
        placeholder="Dowolnie"
        defaultValue={ALL_OPTION_VALUE}
        clearOptionText="Dowolnie"
    />
);

const getOptionLabel = (options: SelectOption[], value: string): string => {
    if (!value) return '';
    return options.find((option) => option.value === value)?.label ?? value;
};

const getAlertCriteria = (
    alert: DriverZoneJobAlert,
    options: DriverZonePostFilterOptions,
): string[] =>
    [
        alert.city,
        alert.licenseCategory,
        getOptionLabel(options.jobOfferTypes, alert.jobOfferType),
        getOptionLabel(options.jobContractTypes, alert.jobContractType),
        getOptionLabel(options.jobWorkModes, alert.jobWorkMode),
        getOptionLabel(options.jobExperienceLevels, alert.jobExperienceLevel),
    ].filter(Boolean);

const JobAlertCard = ({
    alert,
    options,
}: {
    alert: DriverZoneJobAlert;
    options: DriverZonePostFilterOptions;
}) => {
    const toggleAction = toggleJobAlert.bind(null, alert.uuid, !alert.isActive);
    const deleteAction = deleteJobAlert.bind(null, alert.uuid);
    const criteria = getAlertCriteria(alert, options);

    return (
        <Card>
            <CardHeader className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                        <CardTitle>{alert.name}</CardTitle>
                        <div className="flex flex-wrap gap-2">
                            {criteria.map((item) => (
                                <Badge key={item} variant="default">
                                    {item}
                                </Badge>
                            ))}
                        </div>
                    </div>
                    <Badge variant={alert.isActive ? 'success' : 'default'}>
                        {alert.isActive ? 'Aktywny' : 'Wstrzymany'}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <form action={toggleAction}>
                    <Button
                        type="submit"
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        {alert.isActive ? (
                            <PauseCircle
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        ) : (
                            <PlayCircle
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                        {alert.isActive ? 'Wstrzymaj' : 'Wznów'}
                    </Button>
                </form>
                <form action={deleteAction}>
                    <Button
                        type="submit"
                        variant="ghost"
                        className="w-full sm:w-auto"
                    >
                        <Trash2
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Usuń
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
};

const JobAlertCreateForm = ({
    licenseCategoryOptions,
    options,
}: {
    licenseCategoryOptions: SelectOption[];
    options: DriverZonePostFilterOptions;
}) => (
    <Card>
        <CardHeader>
            <CardTitle>Nowy alert</CardTitle>
        </CardHeader>
        <CardContent>
            <form action={createJobAlert} className="space-y-6">
                <div className="grid gap-4 lg:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="name">Nazwa alertu</Label>
                        <Input
                            id="name"
                            name="name"
                            placeholder="np. Kat. B w Warszawie"
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="city">Miasto</Label>
                        <Input
                            id="city"
                            name="city"
                            placeholder="np. Warszawa"
                        />
                    </div>
                    <AlertSelect
                        label="Kategoria prawa jazdy"
                        name="licenseCategory"
                        options={licenseCategoryOptions}
                    />
                    <AlertSelect
                        label="Typ pracy"
                        name="jobOfferType"
                        options={options.jobOfferTypes}
                    />
                    <AlertSelect
                        label="Typ umowy"
                        name="jobContractType"
                        options={options.jobContractTypes}
                    />
                    <AlertSelect
                        label="Tryb pracy"
                        name="jobWorkMode"
                        options={options.jobWorkModes}
                    />
                    <AlertSelect
                        label="Doświadczenie"
                        name="jobExperienceLevel"
                        options={options.jobExperienceLevels}
                    />
                </div>
                <div className="flex justify-end">
                    <Button type="submit">Utwórz alert</Button>
                </div>
            </form>
        </CardContent>
    </Card>
);

export default async function DriverZoneJobAlertsPage() {
    const [alerts, filterOptions, categories] = await Promise.all([
        getDriverZoneJobAlerts(),
        getDriverZonePostFilterOptions('JOB_OFFER'),
        getLicenseCategories(),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={BellRing}
                title="Alerty ofert pracy"
                description={
                    'Zapisz kryteria, a Drivingo przypomni Ci o nowych ofertach pracy ' +
                    'pasujących do wybranej kategorii, miasta albo trybu pracy.'
                }
                iconColor="green"
                backLinkHref={driverZoneRoutes.jobOffers.format()}
                backLinkText="Wróć do ofert pracy"
            />

            <JobAlertCreateForm
                licenseCategoryOptions={getLicenseCategoryShortOptions(
                    categories,
                )}
                options={filterOptions}
            />

            <section className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">Moje alerty</h2>
                    <p className="text-muted-foreground text-sm">
                        Alerty działają na nowych, opublikowanych ofertach pracy
                        i można je w każdej chwili wstrzymać bez usuwania
                        kryteriów.
                    </p>
                </div>

                {alerts.length > 0 ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {alerts.map((alert) => (
                            <JobAlertCard
                                key={alert.uuid}
                                alert={alert}
                                options={filterOptions}
                            />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        title="Nie masz jeszcze alertów ofert pracy"
                        description="Dodaj pierwszy alert, żeby łatwiej wracać do ofert pasujących do Twojego profilu."
                        icon={BellRing}
                        variant="compact"
                    />
                )}
            </section>
        </div>
    );
}
