import type { Metadata } from 'next';

import { BellRing, PauseCircle, PlayCircle, Scale, Trash2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState } from '@/components/EmptyState';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { getLicenseCategoryShortOptions } from '@/lib/category';
import { getLicenseCategories } from '@/lib/category/api';
import { driverZoneRoutes } from '@/lib/routes';

import {
    createLegalUpdateSubscription,
    deleteLegalUpdateSubscription,
    toggleLegalUpdateSubscription,
} from '../../lib/actions';
import {
    getDriverZoneLegalUpdateSubscriptions,
    getDriverZonePostFilterOptions,
} from '../../lib/api';
import type {
    DriverZoneLegalUpdateSubscription,
    DriverZonePostFilterOptions,
} from '../../lib/schemas';

export const metadata: Metadata = {
    title: 'Powiadomienia o zmianach prawnych - Strefa kierowcy',
};

const ALL_OPTION_VALUE = '';

interface SubscriptionSelectProps {
    label: string;
    name: string;
    options: SelectOption[];
}

const SubscriptionSelect = ({
    label,
    name,
    options,
}: SubscriptionSelectProps) => (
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

const getSubscriptionCriteria = (
    subscription: DriverZoneLegalUpdateSubscription,
    options: DriverZonePostFilterOptions,
): string[] =>
    [
        subscription.city,
        subscription.licenseCategory,
        getOptionLabel(options.legalScopes, subscription.legalScope),
        getOptionLabel(
            options.legalImpactLevels,
            subscription.legalImpactLevel,
        ),
        subscription.importantOnly ? 'Tylko ważne alerty' : '',
    ].filter(Boolean);

const LegalUpdateSubscriptionCard = ({
    subscription,
    options,
}: {
    subscription: DriverZoneLegalUpdateSubscription;
    options: DriverZonePostFilterOptions;
}) => {
    const toggleAction = toggleLegalUpdateSubscription.bind(
        null,
        subscription.uuid,
        !subscription.isActive,
    );
    const deleteAction = deleteLegalUpdateSubscription.bind(
        null,
        subscription.uuid,
    );
    const criteria = getSubscriptionCriteria(subscription, options);

    return (
        <Card>
            <CardHeader className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                        <CardTitle>{subscription.name}</CardTitle>
                        <div className="flex flex-wrap gap-2">
                            {criteria.map((item) => (
                                <Badge key={item} variant="default">
                                    {item}
                                </Badge>
                            ))}
                        </div>
                    </div>
                    <Badge
                        variant={subscription.isActive ? 'success' : 'default'}
                    >
                        {subscription.isActive ? 'Aktywne' : 'Wstrzymane'}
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
                        {subscription.isActive ? (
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
                        {subscription.isActive ? 'Wstrzymaj' : 'Wznów'}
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

const LegalUpdateSubscriptionCreateForm = ({
    licenseCategoryOptions,
    options,
}: {
    licenseCategoryOptions: SelectOption[];
    options: DriverZonePostFilterOptions;
}) => (
    <Card>
        <CardHeader>
            <CardTitle>Nowe powiadomienie</CardTitle>
        </CardHeader>
        <CardContent>
            <form action={createLegalUpdateSubscription} className="space-y-6">
                <div className="grid gap-4 lg:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="name">Nazwa powiadomienia</Label>
                        <Input
                            id="name"
                            name="name"
                            placeholder="np. Ważne zmiany dla kat. B"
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
                    <SubscriptionSelect
                        label="Kategoria prawa jazdy"
                        name="licenseCategory"
                        options={licenseCategoryOptions}
                    />
                    <SubscriptionSelect
                        label="Zakres aktualności"
                        name="legalScope"
                        options={options.legalScopes}
                    />
                    <SubscriptionSelect
                        label="Kogo dotyczy zmiana"
                        name="legalImpactLevel"
                        options={options.legalImpactLevels}
                    />
                    <div className="flex items-center gap-3 rounded-md border p-4">
                        <Checkbox id="importantOnly" name="importantOnly" />
                        <Label
                            htmlFor="importantOnly"
                            className="leading-relaxed"
                        >
                            Informuj tylko o ważnych alertach prawnych
                        </Label>
                    </div>
                </div>
                <div className="flex justify-end">
                    <Button type="submit">Utwórz powiadomienie</Button>
                </div>
            </form>
        </CardContent>
    </Card>
);

export default async function DriverZoneLegalUpdateSubscriptionsPage() {
    const [subscriptions, filterOptions, categories] = await Promise.all([
        getDriverZoneLegalUpdateSubscriptions(),
        getDriverZonePostFilterOptions('LEGAL_UPDATE'),
        getLicenseCategories(),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Scale}
                title="Powiadomienia o zmianach prawnych"
                description={
                    'Zapisz kryteria, a Drivingo przypomni Ci o nowych aktualnościach ' +
                    'prawnych dotyczących wybranej kategorii, miasta albo grupy kierowców.'
                }
                iconColor="blue"
                backLinkHref={driverZoneRoutes.legalUpdates.format()}
                backLinkText="Wróć do aktualności"
            />

            <LegalUpdateSubscriptionCreateForm
                licenseCategoryOptions={getLicenseCategoryShortOptions(
                    categories,
                )}
                options={filterOptions}
            />

            <section className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">Moje powiadomienia</h2>
                    <p className="text-muted-foreground text-sm">
                        Powiadomienia działają na nowych, opublikowanych
                        aktualnościach prawnych i można je w każdej chwili
                        wstrzymać bez usuwania kryteriów.
                    </p>
                </div>

                {subscriptions.length > 0 ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {subscriptions.map((subscription) => (
                            <LegalUpdateSubscriptionCard
                                key={subscription.uuid}
                                subscription={subscription}
                                options={filterOptions}
                            />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        title="Nie masz jeszcze powiadomień o zmianach prawnych"
                        description="Dodaj pierwsze powiadomienie, żeby nie przegapić zmian ważnych dla Twojej kategorii lub miasta."
                        icon={BellRing}
                        variant="compact"
                    />
                )}
            </section>
        </div>
    );
}
